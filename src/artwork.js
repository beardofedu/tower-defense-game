export const ART_FILES = {
  terrain: 'briar-hollow.webp',
  needle: 'needle.png',
  needle2: 'needle-2.png',
  needle3: 'needle-3.png',
  cinder: 'cinder.png',
  cinder2: 'cinder-2.png',
  cinder3: 'cinder-3.png',
  wisp: 'wisp.png',
  wisp2: 'wisp-2.png',
  wisp3: 'wisp-3.png',
  hearth: 'hearth.png',
  bramble: 'bramble.png',
  skitter: 'skitter.png',
  rustback: 'rustback.png',
  elder: 'elder.png',
};

export function towerArtwork(artwork, tower) {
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
