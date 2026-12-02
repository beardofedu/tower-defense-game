export const WIDTH = 1000;
export const HEIGHT = 680;
export const PATH = [
  [-35, 155], [125, 155], [205, 215], [205, 365], [300, 435],
  [440, 435], [515, 360], [515, 210], [605, 150], [735, 150],
  [805, 220], [805, 415], [715, 500], [560, 500], [495, 570], [495, 625],
];
// Share the sampled curve with the renderer so creatures stay on the visible road.
export const ROUTE = [PATH[0]];
let curveStart = PATH[0];
for (let i = 1; i < PATH.length - 1; i++) {
  const control = PATH[i], next = PATH[i + 1], end = [(control[0] + next[0]) / 2, (control[1] + next[1]) / 2];
  for (let step = 1; step <= 20; step++) {
    const t = step / 20, u = 1 - t;
    ROUTE.push([u * u * curveStart[0] + 2 * u * t * control[0] + t * t * end[0], u * u * curveStart[1] + 2 * u * t * control[1] + t * t * end[1]]);
  }
  curveStart = end;
}
ROUTE.push(PATH.at(-1));
export const SITES = [
  [130, 270], [295, 270], [320, 355], [405, 520], [425, 325],
  [610, 265], [690, 350], [700, 235], [890, 320], [870, 485],
  [650, 580], [405, 610],
].map(([x, y], id) => ({ id, x, y }));
export const TOWERS = {
  needle: { name: 'Needle', role: 'PRECISION · SINGLE TARGET', cost: 70, range: 160, damage: 19, interval: 0.65, color: '#91d6d1', description: 'A quick-firing rail sentry. Reliable damage with generous reach.' },
  cinder: { name: 'Cinder', role: 'ARTILLERY · AREA DAMAGE', cost: 115, range: 180, damage: 36, interval: 1.8, splash: 65, color: '#f0b76b', description: 'Lobs ember shells. Blasts clustered creatures in a wide radius.' },
  wisp: { name: 'Wisp', role: 'CONTROL · SLOW FIELD', cost: 90, range: 145, damage: 8, interval: 0.85, slow: 0.48, color: '#bdc9ed', description: 'Chills a small area, slowing creatures by 52% for 1.8 seconds.' },
  lichen: { name: 'Lichen', role: 'ZONE · STEADY DAMAGE', cost: 105, range: 145, zoneRadius: 70, damage: 5.5, interval: 0, color: '#a8d27d', description: 'Saturates a small area with a living spore field that steadily wears down anything inside.' },
  stormglass: { name: 'Stormglass', role: 'CHAIN · ARC STRIKE', cost: 120, range: 155, damage: 19, interval: 1.05, chain: 2, chainRange: 82, color: '#83d8e6', description: 'Fires a bright arc that jumps from its target to two nearby creatures.' },
  beacon: { name: 'Beacon', role: 'SUPPORT · FIRE RATE', cost: 125, range: 190, supportRadius: 190, rateBoost: 0.2, damage: 0, interval: 0, color: '#e6d39a', description: 'Resonates with nearby attack towers, boosting their fire rate by 20%.' },
};
export const ENEMIES = {
  bramble: { name: 'Brambling', hp: 58, speed: 59, reward: 11, radius: 11, color: '#c88c58' },
  skitter: { name: 'Skitter', hp: 40, speed: 104, reward: 10, radius: 8, color: '#d9bb78' },
  rustback: { name: 'Rustback', hp: 210, speed: 40, reward: 24, radius: 16, armor: 0.22, color: '#9e7856' },
  elder: { name: 'Hollow Elder', hp: 900, speed: 32, reward: 100, radius: 23, armor: 0.15, color: '#bd9470' },
};
const pack = (type, count) => Array(count).fill(type);
export const WAVES = [
  { name: 'First contact', enemies: pack('bramble', 8), gap: 1.15 },
  { name: 'Through the leaves', enemies: [...pack('skitter', 8), ...pack('bramble', 5)], gap: 0.75 },
  { name: 'Iron in the roots', enemies: ['rustback', ...pack('bramble', 6), 'rustback', ...pack('skitter', 6)], gap: 0.85 },
  { name: 'The gathering', enemies: [...pack('skitter', 10), ...pack('rustback', 3), ...pack('bramble', 8)], gap: 0.58 },
  { name: 'A restless forest', enemies: [...pack('rustback', 5), ...pack('skitter', 14)], gap: 0.6 },
  { name: 'The hollow awakens', enemies: [...pack('rustback', 3), ...pack('skitter', 8), 'elder', ...pack('bramble', 8), ...pack('rustback', 3)], gap: 0.65 },
];
const segments = ROUTE.slice(1).map((point, i) => Math.hypot(point[0] - ROUTE[i][0], point[1] - ROUTE[i][1]));
export const PATH_LENGTH = segments.reduce((a, b) => a + b, 0);
export function pointOnPath(distance) {
  let remaining = Math.max(0, distance);
  for (let i = 0; i < segments.length; i++) {
    if (remaining <= segments[i]) {
      const ratio = remaining / segments[i];
      return { x: ROUTE[i][0] + (ROUTE[i + 1][0] - ROUTE[i][0]) * ratio, y: ROUTE[i][1] + (ROUTE[i + 1][1] - ROUTE[i][1]) * ratio };
    }
    remaining -= segments[i];
  }
  return { x: PATH.at(-1)[0], y: PATH.at(-1)[1] };
}
export const upgradeCost = tower => Math.round(TOWERS[tower.type].cost * (0.7 + tower.level * 0.35));
export const towerStats = tower => {
  const base = TOWERS[tower.type];
  const tier = tower.level - 1;
  return {
    ...base,
    damage: base.damage * (1 + tier * 0.65),
    range: base.range + tier * 15,
    interval: base.interval ? base.interval / (1 + tier * 0.12) / (1 + (tower.supportBoost || 0)) : 0,
    zoneRadius: base.zoneRadius ? base.zoneRadius + tier * 8 : 0,
    supportRadius: base.supportRadius ? base.supportRadius + tier * 12 : 0,
    rateBoost: base.rateBoost ? base.rateBoost + tier * 0.08 : 0,
    chainRange: base.chainRange ? base.chainRange + tier * 8 : 0,
  };
};
export class Game {
  constructor() { this.reset(); }
  reset() {
    this.gold = 240; this.lives = 20; this.wave = 0; this.phase = 'build';
    this.towers = []; this.enemies = []; this.projectiles = []; this.effects = [];
    this.queue = []; this.spawnTimer = 0; this.time = 0; this.kills = 0; this.nextId = 0;
  }
  build(type, siteId) {
    const config = TOWERS[type], site = SITES.find(s => s.id === siteId);
    if (!config || !site || this.towers.some(t => t.siteId === siteId) || this.phase === 'won' || this.phase === 'lost') return false;
    if (this.gold < config.cost) return false;
    this.gold -= config.cost;
    this.towers.push({ type, siteId, x: site.x, y: site.y, level: 1, cooldown: 0, spent: config.cost, flash: 0, supportBoost: 0 });
    return true;
  }
  upgrade(siteId) {
    const tower = this.towers.find(t => t.siteId === siteId);
    if (!tower || tower.level >= 3 || ['won', 'lost'].includes(this.phase)) return false;
    const cost = upgradeCost(tower);
    if (this.gold < cost) return false;
    this.gold -= cost; tower.spent += cost; tower.level++;
    return true;
  }
  sell(siteId) {
    const tower = this.towers.find(t => t.siteId === siteId);
    if (!tower || ['won', 'lost'].includes(this.phase)) return false;
    this.gold += Math.floor(tower.spent * 0.7);
    this.towers = this.towers.filter(t => t !== tower);
    return true;
  }
  startWave() {
    if (this.phase !== 'build' || this.wave >= WAVES.length) return false;
    this.queue = [...WAVES[this.wave].enemies]; this.wave++; this.spawnTimer = 0; this.phase = 'wave';
    return true;
  }
  hit(enemy, damage, color, showFlash = true) {
    if (enemy.hp <= 0) return;
    enemy.hp -= damage * (1 - (ENEMIES[enemy.type].armor || 0));
    if (showFlash) enemy.flash = 0.1;
    if (enemy.hp <= 0) {
      this.gold += ENEMIES[enemy.type].reward; this.kills++;
      this.effects.push({ x: enemy.x, y: enemy.y, life: 0.5, maxLife: 0.5, radius: 23, color, kind: 'burst' });
    }
  }
  update(dt) {
    for (const tower of this.towers) tower.supportBoost = 0;
    for (const beacon of this.towers) {
      if (beacon.type !== 'beacon') continue;
      const stats = towerStats(beacon);
      for (const tower of this.towers) {
        if (tower === beacon || ['beacon', 'lichen'].includes(tower.type)) continue;
        if (Math.hypot(tower.x - beacon.x, tower.y - beacon.y) <= stats.supportRadius) {
          tower.supportBoost = Math.max(tower.supportBoost, stats.rateBoost);
        }
      }
    }
    if (this.phase !== 'wave') return;
    dt = Math.min(Math.max(dt, 0), 0.05);
    this.time += dt;
    this.spawnTimer -= dt;
    if (this.queue.length && this.spawnTimer <= 0) {
      const type = this.queue.shift(), config = ENEMIES[type];
      const hp = config.hp * (1 + (this.wave - 1) * 0.12);
      this.enemies.push({ id: this.nextId++, type, hp, maxHp: hp, distance: 0, ...pointOnPath(0), slowTimer: 0, flash: 0 });
      this.spawnTimer += WAVES[this.wave - 1].gap;
    }
    for (const enemy of this.enemies) {
      if (enemy.hp <= 0) continue;
      enemy.distance += ENEMIES[enemy.type].speed * (enemy.slowTimer > 0 ? TOWERS.wisp.slow : 1) * dt;
      enemy.slowTimer = Math.max(0, enemy.slowTimer - dt); enemy.flash = Math.max(0, enemy.flash - dt);
      Object.assign(enemy, pointOnPath(enemy.distance));
      if (enemy.distance >= PATH_LENGTH) { enemy.escaped = true; enemy.hp = 0; this.lives--; }
    }
    if (this.lives <= 0) {
      this.lives = 0; this.phase = 'lost';
      for (const tower of this.towers) tower.flash = 0;
      return;
    }
    for (const tower of this.towers) {
      tower.cooldown -= dt; tower.flash = Math.max(0, tower.flash - dt * 5);
      const stats = towerStats(tower);
      if (tower.type === 'beacon') continue;
      if (tower.type === 'lichen') {
        for (const enemy of this.enemies) {
          if (enemy.hp > 0 && Math.hypot(enemy.x - tower.x, enemy.y - tower.y) <= stats.zoneRadius) {
            this.hit(enemy, stats.damage * dt, stats.color, false);
          }
        }
        continue;
      }
      const target = this.enemies.filter(e => e.hp > 0 && Math.hypot(e.x - tower.x, e.y - tower.y) <= stats.range).sort((a, b) => b.distance - a.distance)[0];
      if (!target) continue;
      if (tower.cooldown > 0) continue;
      tower.cooldown = stats.interval; tower.flash = 1;
      this.projectiles.push({ x: tower.x, y: tower.y - 12, target, type: tower.type, damage: stats.damage, color: stats.color, speed: tower.type === 'cinder' ? 280 : 620 });
    }
    for (const p of this.projectiles) {
      const dx = p.target.x - p.x, dy = p.target.y - p.y, distance = Math.hypot(dx, dy);
      if (distance <= p.speed * dt) {
        p.done = true;
        const radius = p.type === 'cinder' ? TOWERS.cinder.splash : p.type === 'wisp' ? 32 : 0;
        if (p.type === 'stormglass') {
          let previous = p.target;
          const chained = new Set([previous]);
          if (!previous.escaped) this.hit(previous, p.damage, p.color);
          for (let jump = 0; jump < TOWERS.stormglass.chain; jump++) {
            const next = this.enemies
              .filter(enemy => enemy.hp > 0 && !enemy.escaped && !chained.has(enemy) && Math.hypot(enemy.x - previous.x, enemy.y - previous.y) <= TOWERS.stormglass.chainRange)
              .sort((a, b) => Math.hypot(a.x - previous.x, a.y - previous.y) - Math.hypot(b.x - previous.x, b.y - previous.y))[0];
            if (!next) break;
            this.hit(next, p.damage * 0.62, p.color);
            this.effects.push({ x: previous.x, y: previous.y, targetX: next.x, targetY: next.y, life: 0.18, maxLife: 0.18, radius: 0, color: p.color, kind: 'chain' });
            chained.add(next);
            previous = next;
          }
        } else if (radius) {
          for (const enemy of this.enemies) {
            if (enemy.hp > 0 && Math.hypot(enemy.x - p.target.x, enemy.y - p.target.y) <= radius) {
              this.hit(enemy, p.damage, p.color);
              if (p.type === 'wisp') enemy.slowTimer = 1.8;
            }
          }
        } else if (!p.target.escaped) this.hit(p.target, p.damage, p.color);
        this.effects.push({ x: p.target.x, y: p.target.y, life: 0.35, maxLife: 0.35, radius: radius || 13, color: p.color, kind: 'ring' });
      } else { p.x += dx / distance * p.speed * dt; p.y += dy / distance * p.speed * dt; }
    }
    this.enemies = this.enemies.filter(e => e.hp > 0);
    this.projectiles = this.projectiles.filter(p => !p.done);
    this.effects = this.effects.filter(e => (e.life -= dt) > 0);
    if (!this.queue.length && !this.enemies.length) {
      this.gold += 45 + this.wave * 10; this.projectiles = []; this.effects = [];
      for (const tower of this.towers) tower.flash = 0;
      this.phase = this.wave === WAVES.length ? 'won' : 'build';
    }
  }
}
