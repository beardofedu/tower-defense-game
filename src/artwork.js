export const ART_FILES = {
  terrain: 'briar-hollow.webp',
  needle: 'needle.png',
  cinder: 'cinder.png',
  wisp: 'wisp.png',
  hearth: 'hearth.png',
  bramble: 'bramble.png',
  skitter: 'skitter.png',
  rustback: 'rustback.png',
  elder: 'elder.png',
};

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
