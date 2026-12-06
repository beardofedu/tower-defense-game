export const ART_FILES = {
  terrain: 'briar-hollow.webp',
  trail: 'trail.webp',
  foundation: 'foundation.png',
  needle: 'needle.png',
  needle2: 'needle-2.png',
  needle3: 'needle-3.png',
  needleDeadeye: 'needle-deadeye.png',
  needleHailfire: 'needle-hailfire.png',
  cinder: 'cinder.png',
  cinder2: 'cinder-2.png',
  cinder3: 'cinder-3.png',
  cinderSiege: 'cinder-siege.png',
  cinderWildfire: 'cinder-wildfire.png',
  wisp: 'wisp.png',
  wisp2: 'wisp-2.png',
  wisp3: 'wisp-3.png',
  wispRime: 'wisp-rime.png',
  wispVeil: 'wisp-veil.png',
  lichen: 'lichen.png',
  lichen2: 'lichen-2.png',
  lichen3: 'lichen-3.png',
  lichenEldergrove: 'lichen-eldergrove.png',
  lichenBloom: 'lichen-bloom.png',
  stormglass: 'stormglass.png',
  stormglass2: 'stormglass-2.png',
  stormglass3: 'stormglass-3.png',
  stormglassTempest: 'stormglass-tempest.png',
  stormglassConduit: 'stormglass-conduit.png',
  beacon: 'beacon.png',
  beacon2: 'beacon-2.png',
  beacon3: 'beacon-3.png',
  beaconHorizon: 'beacon-horizon.png',
  beaconWarhorn: 'beacon-warhorn.png',
  hearth: 'hearth.png',
  bramble: 'bramble.png',
  skitter: 'skitter.png',
  rustback: 'rustback.png',
  elder: 'elder.png',
  glider: 'glider.png',
  bulwark: 'bulwark.png',
  mender: 'mender.png',
  husk: 'husk.png',
};

export const SKIN_IDS = ['gilded', 'astral'];
export const SKIN_TOWERS = ['needle', 'cinder', 'wisp', 'lichen', 'stormglass', 'beacon'];
export const skinFile = (skin, type) => `skins/${skin}/${type}.png`;

// Unlockable models are optional: only manifest-listed files load, and any failure falls back to the original art.
export async function loadSkinArtwork(fetchManifest = url => fetch(url)) {
  const skins = Object.fromEntries(SKIN_IDS.map(id => [id, {}]));
  let manifest;
  try {
    const response = await fetchManifest(new URL('../assets/skins/manifest.json', import.meta.url).href);
    if (!response.ok) return skins;
    manifest = await response.json();
  } catch (error) {
    console.warn('Tower model manifest could not load; using original models.', error);
    return skins;
  }
  const jobs = [];
  for (const skin of SKIN_IDS) {
    const listed = Array.isArray(manifest?.[skin]) ? manifest[skin] : [];
    for (const type of new Set(listed)) {
      if (!SKIN_TOWERS.includes(type)) { console.warn(`Ignoring unknown tower "${type}" in ${skin} model manifest.`); continue; }
      jobs.push((async () => {
        const image = new Image();
        image.src = new URL(`../assets/${skinFile(skin, type)}`, import.meta.url).href;
        try {
          await image.decode();
          skins[skin][type] = image;
        } catch (error) {
          console.warn(`Could not load ${skinFile(skin, type)}; using the original model.`, error);
        }
      })());
    }
  }
  await Promise.all(jobs);
  return skins;
}

export function towerArtwork(artwork, tower, skinModels) {
  if (skinModels?.[tower.type]) return skinModels[tower.type];
  if (tower.level === 3 && tower.specializationArtwork) return artwork[tower.specializationArtwork];
  return artwork[`${tower.type}${tower.level === 1 ? '' : tower.level}`];
}

export async function loadArtwork() {
  const entries = await Promise.all(Object.entries(ART_FILES).map(async ([name, file]) => {
    const image = new Image();
    image.src = new URL(`../assets/${file}`, import.meta.url).href;
    try {
      await image.decode();
    } catch (cause) {
      throw new Error(`Could not load ${name} artwork (${file}).`, { cause });
    }
    return [name, image];
  }));
  return Object.fromEntries(entries);
}
