import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, SITES, PATH, ROUTE, PATH_LENGTH, pointOnPath, upgradeCost, WAVES } from '../src/game.js';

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
  assert.equal(game.build('cinder', 1), false);
  assert.equal(game.gold, 170 - cost);
  const refund = Math.floor(tower.spent * .7);
  assert.equal(game.sell(0), true);
  assert.equal(game.gold, 170 - cost + refund);
  assert.equal(game.towers.length, 0);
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
    game.projectiles = [{ x: 45, y: 155, target: game.enemies[0], type, damage: 10, speed: 620, color: '#fff' }];
    game.update(.01);
    assert.ok(game.enemies.every(e => e.hp === 90));
    if (type === 'wisp') assert.ok(game.enemies.every(e => e.slowTimer === 1.8));
  }
});
test('a diversified affordable defense can complete all six waves', () => {
  const game = new Game();
  game.build('needle', 1); game.build('needle', 4); game.build('wisp', 5);
  const buildOrder = [[2, 'cinder'], [6, 'needle'], [7, 'needle'], [3, 'cinder'], [10, 'needle'], [11, 'needle']];
  let nextBuild = 0;
  while (game.phase === 'build') {
    while (nextBuild < buildOrder.length && game.build(buildOrder[nextBuild][1], buildOrder[nextBuild][0])) nextBuild++;
    for (const tower of game.towers) { if (tower.type === 'needle' && game.gold >= upgradeCost(tower)) game.upgrade(tower.siteId); }
    game.startWave(); finishWave(game);
  }
  assert.equal(game.wave, WAVES.length);
  assert.equal(game.phase, 'won');
  assert.ok(game.lives > 0);
  assert.ok(game.kills > 70);
  assert.equal(game.startWave(), false);
  assert.equal(game.upgrade(SITES[1].id), false);
});
