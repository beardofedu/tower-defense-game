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
  lichen: 'generated:lichen-1',
  lichen2: 'generated:lichen-2',
  lichen3: 'generated:lichen-3',
  stormglass: 'generated:stormglass-1',
  stormglass2: 'generated:stormglass-2',
  stormglass3: 'generated:stormglass-3',
  beacon: 'generated:beacon-1',
  beacon2: 'generated:beacon-2',
  beacon3: 'generated:beacon-3',
  hearth: 'hearth.png',
  bramble: 'bramble.png',
  skitter: 'skitter.png',
  rustback: 'rustback.png',
  elder: 'elder.png',
};

export function towerArtwork(artwork, tower) {
  return artwork[`${tower.type}${tower.level === 1 ? '' : tower.level}`];
}

function generatedTowerArtwork(type, level) {
  const palettes = {
    lichen: { dark: '#26372a', metal: '#849778', glow: '#b8e889', wood: '#66543a' },
    stormglass: { dark: '#233239', metal: '#8faeb0', glow: '#86f0f3', wood: '#5d4d3e' },
    beacon: { dark: '#34352d', metal: '#b9ae83', glow: '#ffe49b', wood: '#61523d' },
  };
  const { dark, metal, glow, wood } = palettes[type];
  const tierDetails = [
    `<path d="M37 68 23 48m68 20 14-20" stroke="${metal}" stroke-width="4"/><circle cx="23" cy="48" r="4" fill="${glow}"/><circle cx="105" cy="48" r="4" fill="${glow}"/>`,
    `<path d="M37 68 23 48m68 20 14-20M42 43 32 28m54 15 10-15" stroke="${metal}" stroke-width="4"/><circle cx="23" cy="48" r="4" fill="${glow}"/><circle cx="105" cy="48" r="4" fill="${glow}"/><circle cx="32" cy="28" r="3" fill="${glow}"/><circle cx="96" cy="28" r="3" fill="${glow}"/>`,
  ];
  const structures = {
    lichen: `<path d="M64 98V46M64 77 43 60m21 25 21-19M64 58 51 42m13 24 13-21" fill="none" stroke="${wood}" stroke-width="9" stroke-linecap="round"/><path d="M43 60 34 56m51 11 10-5M51 42l-7-8m33 11 7-8" fill="none" stroke="${glow}" stroke-width="5" stroke-linecap="round"/><circle cx="64" cy="38" r="9" fill="${glow}" stroke="${dark}" stroke-width="4"/>`,
    stormglass: `<path d="M64 101 45 82l20-13-15-16 20-20 13 19-17 16 15 15z" fill="${glow}" stroke="${dark}" stroke-width="5" stroke-linejoin="round"/><path d="M64 101V51M47 61l-11-8m44 20 13 7" fill="none" stroke="${metal}" stroke-width="4"/><circle cx="64" cy="34" r="9" fill="${glow}" stroke="${dark}" stroke-width="4"/>`,
    beacon: `<path d="M64 99 44 87l7-39 13-17 13 17 7 39z" fill="${metal}" stroke="${dark}" stroke-width="5" stroke-linejoin="round"/><path d="M64 86V43m-11 13 11 9 11-9" fill="none" stroke="${dark}" stroke-width="4"/><path d="M64 31V17m-23 27L29 37m58 7 12-7" stroke="${glow}" stroke-width="4" stroke-linecap="round"/><circle cx="64" cy="28" r="7" fill="${glow}" stroke="${dark}" stroke-width="3"/>`,
  };
  const accent = type === 'lichen'
    ? `<path d="M35 104q29-13 58 0" fill="none" stroke="${glow}" stroke-width="2" opacity=".8"/>`
    : type === 'stormglass'
      ? `<path d="M36 55q28-28 56 0" fill="none" stroke="${glow}" stroke-width="2" opacity=".8"/>`
      : `<path d="M37 41h18m36 0H73" stroke="${glow}" stroke-width="2" opacity=".8"/>`;
  const tiers = level > 1 ? tierDetails[level - 2] : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><defs><radialGradient id="core"><stop stop-color="${glow}" stop-opacity=".85"/><stop offset="1" stop-color="${glow}" stop-opacity="0"/></radialGradient></defs><ellipse cx="64" cy="107" rx="38" ry="10" fill="#101916" opacity=".7"/><path d="m31 95 18-9h30l18 9-7 11H38z" fill="${dark}" stroke="${metal}" stroke-width="3" stroke-linejoin="round"/><path d="m43 94 9-8h24l9 8-8 7H51z" fill="${wood}" stroke="${metal}" stroke-width="2"/><circle cx="64" cy="55" r="27" fill="url(#core)" opacity=".55"/>${structures[type]}${accent}${tiers}<path d="m48 108 7-5h18l7 5" fill="none" stroke="${glow}" stroke-width="2" opacity=".85"/><circle cx="64" cy="105" r="${4 + level}" fill="${glow}" stroke="${dark}" stroke-width="2"/></svg>`;
}

export async function loadArtwork() {
  const entries = await Promise.all(Object.entries(ART_FILES).map(async ([name, file]) => {
    const image = new Image();
    if (file.startsWith('generated:')) {
      const [type, level] = file.slice(10).split('-');
      image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(generatedTowerArtwork(type, Number(level)))}`;
    } else image.src = new URL(`../assets/${file}`, import.meta.url).href;
    try {
      await image.decode();
    } catch (cause) {
      throw new Error(`Could not load ${name} artwork (${file}).`, { cause });
    }
    return [name, image];
  }));
  return Object.fromEntries(entries);
}
