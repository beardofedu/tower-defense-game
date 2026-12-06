export const WIDTH = 1000;
export const HEIGHT = 680;

function createMap(id, name, description, path, sites, tint) {
  const route = [path[0]];
  let start = path[0];
  for (let i = 1; i < path.length - 1; i++) {
    const control = path[i], next = path[i + 1];
    const end = [(control[0] + next[0]) / 2, (control[1] + next[1]) / 2];
    for (let step = 1; step <= 20; step++) {
      const t = step / 20, u = 1 - t;
      route.push([u * u * start[0] + 2 * u * t * control[0] + t * t * end[0], u * u * start[1] + 2 * u * t * control[1] + t * t * end[1]]);
    }
    start = end;
  }
  route.push(path.at(-1));
  const segments = route.slice(1).map((point, i) => Math.hypot(point[0] - route[i][0], point[1] - route[i][1]));
  return {
    id, name, description, path, route, segments, tint,
    sites: sites.map(([x, y], siteId) => ({ id: siteId, x, y })),
    length: segments.reduce((sum, length) => sum + length, 0),
  };
}

export const MAPS = {
  briar: createMap('briar', 'Briar Hollow', 'Long winding bends favor overlapping defenses.',
    [[-35, 155], [125, 155], [205, 215], [205, 365], [300, 435], [440, 435], [515, 360], [515, 210], [605, 150], [735, 150], [805, 220], [805, 415], [715, 500], [560, 500], [495, 570], [495, 625]],
    [[130, 270], [295, 270], [320, 355], [405, 520], [425, 325], [610, 265], [690, 350], [700, 235], [890, 320], [870, 485], [650, 580], [405, 610]], '#12251b16'),
  switchback: createMap('switchback', 'Copper Switchback', 'Shared firing lanes reward careful placement across tight turns.',
    [[-35, 135], [810, 135], [875, 220], [800, 300], [210, 300], [130, 395], [220, 495], [700, 495], [740, 570], [495, 625]],
    [[180, 215], [340, 215], [510, 215], [680, 215], [870, 335], [765, 395], [595, 395], [425, 395], [260, 395], [130, 520], [570, 565], [400, 590]], '#85461b24'),
  moon: createMap('moon', 'Moonfen Crossing', 'A shorter road leaves less time to stop fast creatures.',
    [[-35, 200], [170, 200], [280, 115], [450, 175], [470, 320], [680, 320], [840, 205], [885, 380], [750, 510], [565, 490], [495, 625]],
    [[150, 120], [220, 290], [360, 235], [530, 145], [570, 245], [650, 405], [785, 300], [900, 480], [800, 590], [590, 565], [415, 475], [390, 600]], '#24377638'),
};

export const CHALLENGES = {
  standard: { name: 'Standard defense', description: 'The original economy and enemy pace.', goldMultiplier: 1, speedMultiplier: 1, reward: 0 },
  scarce: { name: 'Lean supplies', description: 'Start with 180 salvage; earn 25% less salvage. +3 research on victory.', goldMultiplier: 0.75, speedMultiplier: 1, reward: 3 },
  rush: { name: 'Forest rush', description: 'Enemies move 25% faster. +3 research on victory.', goldMultiplier: 1, speedMultiplier: 1.25, reward: 3 },
};

export function pointOnMap(map, distance) {
  let remaining = Math.max(0, distance);
  for (let i = 0; i < map.segments.length; i++) {
    if (remaining <= map.segments[i]) {
      const ratio = remaining / map.segments[i];
      return { x: map.route[i][0] + (map.route[i + 1][0] - map.route[i][0]) * ratio, y: map.route[i][1] + (map.route[i + 1][1] - map.route[i][1]) * ratio };
    }
    remaining -= map.segments[i];
  }
  return { x: map.path.at(-1)[0], y: map.path.at(-1)[1] };
}
