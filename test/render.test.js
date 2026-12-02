import test from 'node:test';
import assert from 'node:assert/strict';
import { ART_FILES } from '../src/artwork.js';
import { Game } from '../src/game.js';
import { Renderer } from '../src/render.js';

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

  for (const type of ['needle', 'cinder', 'wisp']) {
    assert.equal(new Set([ART_FILES[type], ART_FILES[`${type}2`], ART_FILES[`${type}3`]]).size, 3);
    const game = new Game();
    game.gold = 10000;
    assert.equal(game.build(type, 0), true);
    for (let level = 1; level <= 3; level++) {
      if (level > 1) assert.equal(game.upgrade(0), true);
      draws.length = 0;
      renderer.render(game, null, null, null, 0, false);
      const expected = artwork[`${type}${level === 1 ? '' : level}`];
      assert.equal(draws[1], expected, `${type} level ${level}`);
    }
    assert.equal(game.sell(0), true);
    draws.length = 0;
    renderer.render(game, type, null, 0, 0, false);
    assert.equal(draws[1], artwork[type], `${type} placement preview`);
    assert.equal(game.build(type, 0), true);
    draws.length = 0;
    renderer.render(game, null, null, null, 0, false);
    assert.equal(draws[1], artwork[type], `${type} rebuilt after reclaim`);
  }
});
