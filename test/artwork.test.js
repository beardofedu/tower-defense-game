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

test('unlockable tower models load only manifest-listed files and fall back when files fail', async () => {
  const { loadSkinArtwork, towerArtwork } = await import('../src/artwork.js');
  const original = globalThis.Image, warn = console.warn;
  globalThis.Image = class {
    async decode() { if (this.src.endsWith('/skins/astral/wisp.png')) throw new Error('missing'); }
  };
  const warnings = [];
  console.warn = message => warnings.push(message);
  try {
    const requested = [];
    const skins = await loadSkinArtwork(async url => {
      requested.push(url);
      return { ok: true, json: async () => ({ gilded: ['needle', 'needle', 'trebuchet'], astral: ['wisp'] }) };
    });
    assert.ok(requested[0].endsWith('/assets/skins/manifest.json'));
    assert.deepEqual(Object.keys(skins.gilded), ['needle']);
    assert.ok(skins.gilded.needle.src.endsWith('/assets/skins/gilded/needle.png'));
    assert.deepEqual(skins.astral, {});
    assert.equal(warnings.length, 2);

    const artwork = { needle3: { id: 'n3' }, needleDeadeye: { id: 'deadeye' }, cinder: { id: 'c' } };
    assert.equal(towerArtwork(artwork, { type: 'needle', level: 3, specializationArtwork: 'needleDeadeye' }, skins.gilded), skins.gilded.needle);
    assert.equal(towerArtwork(artwork, { type: 'cinder', level: 1 }, skins.gilded), artwork.cinder);
    assert.equal(towerArtwork(artwork, { type: 'needle', level: 3, specializationArtwork: 'needleDeadeye' }), artwork.needleDeadeye);
  } finally {
    console.warn = warn;
    if (original === undefined) delete globalThis.Image;
    else globalThis.Image = original;
  }
});

test('a missing or unreadable model manifest leaves every tower on its original model', async () => {
  const { loadSkinArtwork } = await import('../src/artwork.js');
  const warn = console.warn;
  console.warn = () => {};
  try {
    assert.deepEqual(await loadSkinArtwork(async () => ({ ok: false })), { gilded: {}, astral: {} });
    assert.deepEqual(await loadSkinArtwork(async () => { throw new Error('offline'); }), { gilded: {}, astral: {} });
  } finally { console.warn = warn; }
});
