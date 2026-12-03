import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, SITES, PATH, ROUTE, PATH_LENGTH, pointOnPath, upgradeCost, towerStats, TOWERS, ENEMIES, WAVES } from '../src/game.js';

function finishWave(game) {
  for (let i = 0; i < 30000 && game.phase === 'wave'; i++) game.update(1 / 30);
  assert.notEqual(game.phase, 'wave', 'wave must resolve');
}
test('build, upgrade, refund and invalid actions preserve the economy', () => {
  const game = new Game();
  assert.equal(game.build('unknown', 0), false);
  assert.equal(game.build('needle', -1), false);
  assert.equal(game.build('needle', 0), true);
  assert.equal(game.gold, 170);
  assert.equal(game.build('cinder', 0), false);
  const tower = game.towers[0], cost = upgradeCost(tower);
  assert.equal(game.upgrade(0), true);
  assert.equal(game.gold, 170 - cost);
  assert.equal(game.upgrade(0), false, 'level 3 requires a doctrine choice');
  assert.equal(game.build('cinder', 1), false);
  assert.equal(game.gold, 170 - cost);
  const refund = Math.floor(tower.spent * .7);
  assert.equal(game.sell(0), true);
  assert.equal(game.gold, 170 - cost + refund);
  assert.equal(game.towers.length, 0);
});
test('every tower offers two distinct level-3 doctrines and commits the selected one', () => {
  for (const [type, config] of Object.entries(TOWERS)) {
    const [first, second] = Object.keys(config.specializations);
    const branches = [];
    for (const specialization of [first, second]) {
      const game = new Game();
      game.gold = 10000;
      assert.equal(game.build(type, 0), true);
      assert.equal(game.upgrade(0), true);
      const gold = game.gold, spent = game.towers[0].spent;
      assert.equal(game.upgrade(0, 'not-a-doctrine'), false);
      assert.equal(game.gold, gold);
      assert.equal(game.towers[0].spent, spent);
      assert.equal(game.upgrade(0, specialization), true);
      assert.equal(game.towers[0].specialization, specialization);
      branches.push(towerStats(game.towers[0]));
    }
    const combatFields = ['damage', 'range', 'interval', 'splash', 'slow', 'slowDuration', 'zoneRadius', 'supportRadius', 'rateBoost', 'supportDamageBoost', 'chain', 'chainRange'];
    assert.notDeepEqual(
      combatFields.map(field => branches[0][field]),
      combatFields.map(field => branches[1][field]),
      `${type} doctrines have different combat stats`,
    );
  }
});
test('path interpolation covers the whole route and clamps endpoints', () => {
  assert.deepEqual(pointOnPath(-5), { x: PATH[0][0], y: PATH[0][1] });
  assert.deepEqual(pointOnPath(PATH_LENGTH + 1), { x: PATH.at(-1)[0], y: PATH.at(-1)[1] });
  let distance = 0;
  for (let i = 1; i < ROUTE.length; i++) {
    distance += Math.hypot(ROUTE[i][0] - ROUTE[i-1][0], ROUTE[i][1] - ROUTE[i-1][1]);
    const point = pointOnPath(distance);
    assert.ok(Math.hypot(point.x - ROUTE[i][0], point.y - ROUTE[i][1]) < 0.001);
  }
});
test('undefended waves remove integrity and eventually lose; reset is complete', () => {
  const game = new Game();
  assert.equal(game.startWave(), true);
  assert.equal(game.startWave(), false);
  finishWave(game);
  assert.equal(game.lives, 12);
  assert.equal(game.phase, 'build');
  assert.equal(game.gold, 295);
  while (game.phase === 'build') { game.startWave(); finishWave(game); }
  assert.equal(game.phase, 'lost');
  assert.equal(game.lives, 0);
  assert.equal(game.startWave(), false);
  assert.equal(game.build('needle', 0), false);
  game.reset();
  assert.equal(game.phase, 'build'); assert.equal(game.gold, 240); assert.equal(game.lives, 20); assert.equal(game.wave, 0);
  for (const key of ['towers', 'enemies', 'projectiles', 'effects', 'queue']) assert.equal(game[key].length, 0);
});
test('targeting prioritizes the enemy closest to the gate and awards a kill once', () => {
  const game = new Game(); game.build('needle', 0); game.startWave(); game.queue = [];
  game.enemies = [100, 200].map((distance, id) => ({ id, type: 'bramble', hp: 1, maxHp: 58, distance, x: 150, y: 155, flash: 0, slowTimer: 0 }));
  game.update(.01);
  assert.equal(game.projectiles[0].target.id, 1);
  const enemy = game.enemies[0], gold = game.gold;
  game.hit(enemy, 100, '#fff'); game.hit(enemy, 100, '#fff');
  assert.equal(game.gold, gold + 11);
});
test('cinder splashes and wisp applies a temporary slow to nearby targets', () => {
  for (const type of ['cinder', 'wisp']) {
    const game = new Game(); game.phase = 'wave'; game.wave = 1;
    game.enemies = [0, 1].map(id => ({ id, type: 'bramble', hp: 100, maxHp: 100, distance: 80 + id * 8, ...pointOnPath(80 + id * 8), slowTimer: 0, flash: 0 }));
    game.projectiles = [{ x: 45, y: 155, target: game.enemies[0], type, damage: 10, speed: 620, color: '#fff', splash: type === 'cinder' ? 65 : 32, slowDuration: 1.8, slow: 0.48 }];
    game.update(.01);
    assert.ok(game.enemies.every(e => e.hp === 90));
    if (type === 'wisp') assert.ok(game.enemies.every(e => e.slowTimer === 1.8));
  }
});
test('lichen steadily damages enemies only inside its zone without projectiles', () => {
  const game = new Game();
  assert.equal(game.build('lichen', 1), true);
  const tower = game.towers[0], nearDistance = 220;
  const near = { id: 1, type: 'bramble', hp: 100, maxHp: 100, distance: nearDistance, ...pointOnPath(nearDistance), slowTimer: 0, flash: 0 };
  const farDistance = 500;
  const far = { id: 2, type: 'bramble', hp: 100, maxHp: 100, distance: farDistance, ...pointOnPath(farDistance), slowTimer: 0, flash: 0 };
  tower.x = near.x; tower.y = near.y;
  game.phase = 'wave'; game.wave = 1; game.enemies = [near, far];
  game.update(0.05);
  assert.ok(near.hp < 100 && near.hp > 99, 'zone damage is continuous and low');
  assert.equal(far.hp, 100, 'enemies outside the zone are unaffected');
  assert.equal(game.projectiles.length, 0, 'zone damage does not create projectiles');
});
test('stormglass chains damage to nearby enemies but stops at its jump limit', () => {
  const game = new Game();
  assert.equal(game.build('stormglass', 1), true);
  const distances = [220, 230, 240, 450];
  game.enemies = distances.map((distance, id) => ({ id, type: 'bramble', hp: 100, maxHp: 100, distance, ...pointOnPath(distance), slowTimer: 0, flash: 0 }));
  const [target] = game.enemies, tower = game.towers[0];
  tower.x = target.x; tower.y = target.y; tower.cooldown = 100;
  game.phase = 'wave'; game.wave = 1;
  game.projectiles.push({ x: target.x, y: target.y, target, type: 'stormglass', damage: 19, speed: 620, color: TOWERS.stormglass.color, chain: 2, chainRange: TOWERS.stormglass.chainRange });
  game.update(0.01);
  assert.ok(game.enemies[0].hp < 100, 'primary target takes full damage');
  assert.ok(game.enemies[1].hp < 100 && game.enemies[2].hp < 100, 'two nearby enemies take chain damage');
  assert.equal(game.enemies[3].hp, 100, 'enemies beyond the chain remain unharmed');
  assert.equal(game.effects.filter(effect => effect.kind === 'chain').length, 2);
});
test('beacon boosts nearby attack towers and improves with upgrades', () => {
  const game = new Game();
  game.gold = 1000;
  assert.equal(game.build('beacon', 1), true);
  assert.equal(game.build('needle', 2), true);
  assert.equal(game.build('needle', 11), true);
  const beacon = game.towers.find(tower => tower.type === 'beacon');
  const [near, far] = game.towers.filter(tower => tower.type === 'needle');
  game.update(0);
  assert.equal(near.supportBoost, 0.2);
  assert.equal(far.supportBoost, 0);
  assert.ok(towerStats(near).interval < TOWERS.needle.interval);
  assert.equal(game.upgrade(beacon.siteId), true);
  assert.equal(game.upgrade(beacon.siteId, 'warhorn'), true);
  game.update(0);
  assert.ok(near.supportBoost > 0.2);
  assert.ok(near.supportDamageBoost > 0);
  assert.ok(towerStats(near).damage > TOWERS.needle.damage);
});
test('gliders evade ground-only towers while anti-air towers can target them', () => {
  const game = new Game();
  game.gold = 1000;
  game.build('lichen', 1);
  game.build('wisp', 2);
  game.build('needle', 3);
  const enemy = game.spawnEnemy('glider', 220);
  for (const tower of game.towers) { tower.x = enemy.x; tower.y = enemy.y; }
  game.phase = 'wave'; game.wave = 1; game.queue = [];
  game.update(0.01);
  assert.equal(game.projectiles.length, 1);
  assert.equal(game.projectiles[0].type, 'needle');
  assert.equal(enemy.hp, enemy.maxHp, 'ground zone damage does not hit a glider');
});
test('bulwark shields absorb hits and begin regenerating after the delay', () => {
  const game = new Game();
  game.wave = 1;
  const enemy = game.spawnEnemy('bulwark', 200);
  game.hit(enemy, 30, '#fff');
  assert.equal(enemy.shieldHp, 32);
  assert.equal(enemy.hp, enemy.maxHp);
  game.phase = 'wave'; game.queue = [];
  game.update(0.05);
  assert.equal(enemy.shieldHp, 32);
  game.hit(enemy, 40, '#fff');
  assert.equal(enemy.shieldHp, 0);
  const hpAfterShieldBreak = enemy.hp;
  assert.ok(hpAfterShieldBreak < enemy.maxHp);
  game.update(0.05);
  game.hit(enemy, 1, '#fff');
  assert.equal(enemy.shieldRegenTimer, ENEMIES.bulwark.shieldDelay, 'health damage also delays shield recovery');
  for (let i = 0; i < 50; i++) game.update(0.05);
  assert.ok(enemy.shieldHp > 0, 'the shield recovers after its delay');
});
test('menders heal nearby wounded enemies and husks split into two rewarded splinters', () => {
  const game = new Game();
  game.wave = 1;
  const healer = game.spawnEnemy('mender', 220);
  const ally = game.spawnEnemy('bramble', 220);
  ally.hp = 20;
  game.phase = 'wave'; game.queue = [];
  game.update(0.05);
  assert.equal(ally.hp, 30);
  assert.ok(game.effects.some(effect => effect.kind === 'heal'));

  const husk = game.spawnEnemy('husk', 300);
  const gold = game.gold;
  game.hit(husk, 1000, '#fff');
  assert.equal(game.gold, gold + 12);
  assert.equal(game.kills, 1);
  assert.equal(game.enemies.filter(enemy => enemy.type === 'splinter').length, 2);
  assert.ok(healer.hp > 0);
});
test('a diversified affordable defense can complete all six waves', () => {
  const game = new Game();
  game.build('needle', 1); game.build('needle', 4); game.build('wisp', 5);
  const buildOrder = [[2, 'cinder'], [6, 'needle'], [7, 'needle'], [3, 'cinder'], [10, 'needle'], [11, 'needle']];
  let nextBuild = 0;
  while (game.phase === 'build') {
    while (nextBuild < buildOrder.length && game.build(buildOrder[nextBuild][1], buildOrder[nextBuild][0])) nextBuild++;
    for (const tower of game.towers) {
      if (tower.type !== 'needle' || game.gold < upgradeCost(tower)) continue;
      game.upgrade(tower.siteId, tower.level === 2 ? 'deadeye' : undefined);
    }
    game.startWave(); finishWave(game);
  }
  assert.equal(game.wave, WAVES.length);
  assert.equal(game.phase, 'won');
  assert.ok(game.lives > 0);
  assert.ok(game.kills > 70);
  assert.equal(game.startWave(), false);
  assert.equal(game.upgrade(SITES[1].id), false);
});
