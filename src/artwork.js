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

export function towerArtwork(artwork, tower) {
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
