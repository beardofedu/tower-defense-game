import test from 'node:test';
import assert from 'node:assert/strict';
import { loadArtwork } from '../src/artwork.js';

test('artwork is not available until every image has decoded', async () => {
  const original = globalThis.Image;
  const pending = [];
  globalThis.Image = class {
    decode() { return new Promise(resolve => pending.push(() => { this.ready = true; resolve(); })); }
  };
  try {
    let loaded = false;
    const loading = loadArtwork().then(artwork => { loaded = true; return artwork; });
    const last = pending.pop();
    pending.forEach(resolve => resolve());
    await Promise.resolve();
    assert.equal(loaded, false);
    last();
    const artwork = await loading;
    assert.ok(Object.values(artwork).every(image => image.ready));
    assert.ok(artwork.terrain.src.endsWith('/assets/briar-hollow.webp'));
    assert.ok(artwork.needle.src.endsWith('/assets/needle.png'));
    assert.ok(artwork.lichen.src.endsWith('/assets/lichen.png'));
    assert.ok(artwork.stormglass3.src.endsWith('/assets/stormglass-3.png'));
    assert.ok(artwork.beacon2.src.endsWith('/assets/beacon-2.png'));
  } finally {
    if (original === undefined) delete globalThis.Image;
    else globalThis.Image = original;
  }
});

test('a failed asset rejects loading with the failing filename, rather than a partial success', async () => {
  const original = globalThis.Image;
  const failure = new Error('Image decode failed');
  globalThis.Image = class {
    async decode() {
      if (this.src.endsWith('/wisp-3.png')) throw failure;
    }
  };
  try {
    await assert.rejects(loadArtwork(), {
      message: 'Could not load wisp3 artwork (wisp-3.png).',
      cause: failure,
    });
  } finally {
    if (original === undefined) delete globalThis.Image;
    else globalThis.Image = original;
  }
});
