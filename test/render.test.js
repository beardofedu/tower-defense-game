import test from 'node:test';
import assert from 'node:assert/strict';
import { ART_FILES } from '../src/artwork.js';
import { ENEMIES, Game, pointOnPath, SITES, TOWERS } from '../src/game.js';
import { Renderer } from '../src/render.js';

test('map rebuild uses existing background dimensions after device pixel ratio changes', () => {
  const previousWindow = globalThis.window;
  try {
    for (const [initialDpr, currentDpr] of [[1, 2], [2, 1]]) {
      globalThis.window = { devicePixelRatio: currentDpr };
      const operations = [];
      const backgroundContext = {
        clearRect(...args) { operations.push(['clear', ...args]); },
        setTransform(...args) { operations.push(['transform', ...args]); },
      };
      const canvas = { width: 1000 * initialDpr, height: 680 * initialDpr };
      const background = {
        width: 1000 * initialDpr, height: 680 * initialDpr,
        getContext() { return backgroundContext; },
      };
      const ctx = new Proxy({}, { get: () => () => {} });
      const game = new Game();
      game.sites = [];
      const renderer = Object.assign(Object.create(Renderer.prototype), {
        canvas, ctx, background, map: null,
        createTerrain(context) {
          assert.equal(context, backgroundContext);
          operations.push(['terrain']);
        },
      });

      renderer.render(game, null, null, null, 0, false);
      assert.deepEqual(operations, [
        ['clear', 0, 0, 1000, 680],
        ['transform', initialDpr, 0, 0, initialDpr, 0, 0],
        ['terrain'],
      ]);
      assert.deepEqual([canvas.width, canvas.height], [1000 * initialDpr, 680 * initialDpr]);
      assert.deepEqual([background.width, background.height], [1000 * initialDpr, 680 * initialDpr]);
    }
  } finally {
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  }
});

test('empty sites draw unnumbered foundations, hover feedback and placement previews', () => {
  const draws = [], labels = [], outlines = [];
  const context = new Proxy({
    drawImage(image, x, y, width, height) { draws.push({ image, x, y, width, height }); },
    fillText(text) { labels.push(text); },
    ellipse(x, y, rx, ry) {
      if (rx === 31 && ry === 18) outlines.push({ x, y });
    },
  }, {
    get(target, key) { return key in target ? target[key] : () => {}; },
  });
  const artwork = Object.fromEntries(Object.keys(ART_FILES).map(name => [
    name, { name, naturalWidth: 384, naturalHeight: name === 'foundation' ? 212 : 384 },
  ]));
  const renderer = Object.assign(Object.create(Renderer.prototype), { ctx: context, background: {}, artwork });
  const game = new Game();
  const render = (selectedType = null, hoverSite = null) => {
    draws.length = 0; labels.length = 0; outlines.length = 0;
    renderer.render(game, selectedType, null, hoverSite, 0, false);
    return draws.filter(draw => draw.image === artwork.foundation);
  };

  const foundations = render();
  assert.equal(foundations.length, SITES.length);
  assert.ok(foundations.every(draw => draw.width === 62 && draw.height === 62 * 212 / 384));
  assert.deepEqual(labels, []);
  assert.equal(outlines.length, 0);

  render(null, 0);
  assert.deepEqual(outlines, [{ x: SITES[0].x, y: SITES[0].y - 2 }]);
  assert.equal(draws.some(draw => draw.image === artwork.needle), false);
  render('needle', 0);
  assert.ok(draws.some(draw => draw.image === artwork.needle));

  game.build('needle', 0);
  assert.equal(render().length, SITES.length - 1, 'occupied sites no longer show an empty foundation');
  game.sell(0);
  assert.equal(render().length, SITES.length, 'reclaimed sites restore their foundation');
});

test('upgrading each tower draws its matching level sprite', () => {
  const draws = [];
  const context = new Proxy({
    drawImage(image) { draws.push(image); },
  }, {
    get(target, key) { return key in target ? target[key] : () => {}; },
  });

  const artwork = Object.fromEntries(Object.keys(ART_FILES).map(name => [
    name, { name, naturalWidth: 100, naturalHeight: 100 },
  ]));
  const renderer = Object.assign(Object.create(Renderer.prototype), {
    ctx: context, background: {}, artwork,
  });

  for (const type of Object.keys(TOWERS)) {
    assert.equal(new Set([ART_FILES[type], ART_FILES[`${type}2`], ART_FILES[`${type}3`]]).size, 3);
    const game = new Game();
    game.gold = 10000;
    assert.equal(game.build(type, 0), true);
    for (let level = 1; level <= 3; level++) {
      if (level > 1) {
        const specialization = level === 3 ? Object.keys(TOWERS[type].specializations)[0] : undefined;
        assert.equal(game.upgrade(0, specialization), true);
      }
      draws.length = 0;
      renderer.render(game, null, null, null, 0, false);
      const expected = level === 3
        ? artwork[game.towers[0].specializationArtwork]
        : artwork[`${type}${level === 1 ? '' : level}`];
      assert.ok(draws.includes(expected), `${type} level ${level}`);
    }
    assert.equal(game.sell(0), true);
    draws.length = 0;
    renderer.render(game, type, null, 0, 0, false);
    assert.ok(draws.includes(artwork[type]), `${type} placement preview`);
    assert.equal(game.build(type, 0), true);
    draws.length = 0;
    renderer.render(game, null, null, null, 0, false);
    assert.ok(draws.includes(artwork[type]), `${type} rebuilt after reclaim`);
  }
});

test('each level-3 doctrine draws its own generated tower sprite', () => {
  const draws = [];
  const context = new Proxy({
    drawImage(image) { draws.push(image); },
  }, {
    get(target, key) { return key in target ? target[key] : () => {}; },
  });
  const artwork = Object.fromEntries(Object.keys(ART_FILES).map(name => [
    name, { name, naturalWidth: 100, naturalHeight: 100 },
  ]));
  const renderer = Object.assign(Object.create(Renderer.prototype), {
    ctx: context, background: {}, artwork,
  });

  for (const [type, config] of Object.entries(TOWERS)) {
    for (const [specialization, branch] of Object.entries(config.specializations)) {
      assert.ok(ART_FILES[branch.artwork], `${type}/${specialization} artwork is registered`);
      const game = new Game();
      game.gold = 10000;
      assert.equal(game.build(type, 0), true);
      assert.equal(game.upgrade(0), true);
      assert.equal(game.upgrade(0, specialization), true);
      draws.length = 0;
      renderer.render(game, null, null, null, 0, false);
      assert.ok(draws.includes(artwork[branch.artwork]), `${type}/${specialization} uses its branch sprite`);
    }
  }
});

test('trait enemies use their generated creature sprites', () => {
  const draws = [];
  const context = new Proxy({
    drawImage(image) { draws.push(image); },
  }, {
    get(target, key) { return key in target ? target[key] : () => {}; },
  });
  const artwork = Object.fromEntries(Object.keys(ART_FILES).map(name => [
    name, { name, naturalWidth: 100, naturalHeight: 100 },
  ]));
  const renderer = Object.assign(Object.create(Renderer.prototype), { artwork });

  for (const type of ['glider', 'bulwark', 'mender', 'husk']) {
    const config = ENEMIES[type];
    assert.ok(ART_FILES[config.artwork], `${type} artwork is registered`);
    draws.length = 0;
    renderer.drawEnemy(context, {
      id: 1, type, x: 100, y: 100, distance: 100, hp: config.hp, maxHp: config.hp,
      slowTimer: 0, flash: 0, shieldHp: config.shield || 0, shieldMax: config.shield || 0,
    }, 0);
    assert.ok(draws.includes(artwork[config.artwork]), `${type} uses its unique sprite`);
  }
});

test('tower sprites stay fixed while automatically targeting moving enemies', () => {
  let transform = { x: 0, y: 0, angle: 0 };
  const stack = [], draws = [], flashes = [];
  const context = new Proxy({
    globalAlpha: 1,
    save() { stack.push({ ...transform }); },
    restore() { transform = stack.pop(); },
    translate(x, y) { transform.x += x; transform.y += y; },
    rotate(angle) { transform.angle += angle; },
    drawImage(image) { draws.push({ image, transform: { ...transform } }); },
    ellipse(x, y, rx, ry) {
      if (this.shadowBlur === 12 && rx === 4 && ry === 4) flashes.push({ x, y, transform: { ...transform } });
    },
  }, {
    get(target, key) { return key in target ? target[key] : () => {}; },
  });

  const artwork = Object.fromEntries(Object.keys(ART_FILES).map(name => [
    name, { name, naturalWidth: 100, naturalHeight: 100 },
  ]));
  const renderer = Object.assign(Object.create(Renderer.prototype), {
    ctx: context, background: {}, artwork,
  });

  for (const type of ['needle', 'cinder', 'wisp', 'stormglass']) {
    const game = new Game();
    assert.equal(game.build(type, 1), true);
    game.startWave();
    game.queue = ['bramble'];
    game.spawnTimer = 100;
    const enemy = { id: 1, type: 'bramble', hp: 1000, maxHp: 1000, distance: 220, ...pointOnPath(220), slowTimer: 0, flash: 0 };
    game.enemies = [enemy];
    game.update(0.01);
    assert.equal(game.projectiles[0].target, enemy, `${type} fires at the enemy`);
    draws.length = 0; flashes.length = 0;
    renderer.render(game, null, null, null, 0, false);
    const first = draws.find(draw => draw.image === artwork[type]).transform;
    const firstFlash = flashes[0];
    assert.ok(firstFlash, `${type} shows firing feedback`);

    enemy.distance = 420;
    Object.assign(enemy, pointOnPath(enemy.distance));
    game.update(0.01);
    draws.length = 0; flashes.length = 0;
    renderer.render(game, null, null, null, 0, false);
    const second = draws.find(draw => draw.image === artwork[type]).transform;
    assert.deepEqual(first, { x: 295, y: 270, angle: 0 }, `${type} sprite starts fixed`);
    assert.deepEqual(second, first, `${type} sprite does not follow the enemy or recoil`);
    assert.deepEqual(flashes[0], firstFlash, `${type} firing feedback stays fixed`);
    for (let i = 0; i < 40 && enemy.hp === enemy.maxHp; i++) game.update(0.05);
    assert.ok(enemy.hp < enemy.maxHp, `${type} projectile still damages the enemy`);
  }
});

test('effect styles render distinct attack shapes and reduced effects suppress decorative work', () => {
  const counts = {};
  const p = { x: 250, y: 250, target: { x: 300, y: 300 }, type: 'cinder', age: 0.2, speed: 280, travelDistance: 150, color: '#f0b76b' };
  const effect = { x: 300, y: 300, radius: 65, towerType: 'cinder', kind: 'ring', color: '#f0b76b' };
  for (const visual of ['painterly', 'tactical', 'arcane']) {
    let ellipses = 0, arcs = 0;
    const ctx = new Proxy({ ellipse() { ellipses++; }, arc() { arcs++; } }, { get: (target, key) => key in target ? target[key] : () => {} });
    const renderer = Object.assign(Object.create(Renderer.prototype), { settings: { visual } });
    renderer.drawProjectile(ctx, p); renderer.drawImpact(ctx, effect, 0.4);
    counts[visual] = { ellipses, arcs };
    ellipses = 0; arcs = 0;
    renderer.settings.reducedEffects = true;
    renderer.drawProjectile(ctx, p); renderer.drawImpact(ctx, effect, 0.4);
    assert.equal(ellipses, 2, 'only projectile core remains');
    assert.equal(arcs, 1, 'only readable impact outline remains');
  }
  assert.notDeepEqual(counts.painterly, counts.tactical);
  assert.notDeepEqual(counts.arcane, counts.painterly);
});
