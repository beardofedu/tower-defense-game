import { MAPS, CHALLENGES, pointOnMap } from './maps.js';
export { WIDTH, HEIGHT } from './maps.js';
export const PATH = MAPS.briar.path;
export const ROUTE = MAPS.briar.route;
export const SITES = MAPS.briar.sites;
export const TOWERS = {
  needle: { name: 'Needle', role: 'PRECISION · SINGLE TARGET', cost: 70, range: 160, damage: 19, interval: 0.65, targetsAir: true, color: '#91d6d1', description: 'A quick-firing rail sentry. Reliable damage with generous reach.', specializations: {
    deadeye: { name: 'Deadeye', description: 'Long range and heavy hits, at a slower firing pace.', artwork: 'needleDeadeye', damageMultiplier: 1.55, rangeMultiplier: 1.25, intervalMultiplier: 1.28 },
    hailfire: { name: 'Hailfire', description: 'Rapid shots with a modest damage tradeoff.', artwork: 'needleHailfire', damageMultiplier: 0.82, intervalMultiplier: 0.64 },
  } },
  cinder: { name: 'Cinder', role: 'ARTILLERY · AREA DAMAGE', cost: 115, range: 180, damage: 36, interval: 1.8, splash: 65, targetsAir: true, color: '#f0b76b', description: 'Lobs ember shells. Blasts clustered creatures in a wide radius.', specializations: {
    siege: { name: 'Siegeheart', description: 'Larger, harder blasts with a slower reload.', artwork: 'cinderSiege', damageMultiplier: 1.45, splashMultiplier: 1.25, intervalMultiplier: 1.22 },
    wildfire: { name: 'Wildfire', description: 'A quicker barrage with slightly smaller blasts.', artwork: 'cinderWildfire', damageMultiplier: 0.82, splashMultiplier: 0.9, intervalMultiplier: 0.68 },
  } },
  wisp: { name: 'Wisp', role: 'CONTROL · SLOW FIELD', cost: 90, range: 145, damage: 8, interval: 0.85, slow: 0.48, slowDuration: 1.8, splash: 32, color: '#bdc9ed', description: 'Chills a small area, slowing creatures by 52% for 1.8 seconds.', specializations: {
    rime: { name: 'Rimekeeper', description: 'A deeper chill lingers longer and bites harder.', artwork: 'wispRime', damageMultiplier: 1.2, slow: 0.32, slowDuration: 2.5, splash: 40, intervalMultiplier: 1.14 },
    veil: { name: 'Mistveil', description: 'A wider frost field slows more creatures at once.', artwork: 'wispVeil', damageMultiplier: 0.9, slow: 0.38, slowDuration: 2.35, splash: 49, intervalMultiplier: 1.08 },
  } },
  lichen: { name: 'Lichen', role: 'ZONE · STEADY DAMAGE', cost: 105, range: 145, zoneRadius: 100, damage: 5.5, interval: 0, color: '#a8d27d', description: 'Saturates a small area with a living spore field that steadily wears down anything inside.', specializations: {
    eldergrove: { name: 'Eldergrove', description: 'Spreads a broad, persistent field.', artwork: 'lichenEldergrove', damageMultiplier: 1.3, zoneRadiusMultiplier: 1.3 },
    bloom: { name: 'Virulent Bloom', description: 'Concentrates the spores into a smaller, more damaging zone.', artwork: 'lichenBloom', damageMultiplier: 1.8, zoneRadiusMultiplier: 0.86 },
  } },
  stormglass: { name: 'Stormglass', role: 'CHAIN · ARC STRIKE', cost: 120, range: 155, damage: 19, interval: 1.05, chain: 2, chainRange: 82, targetsAir: true, color: '#83d8e6', description: 'Fires a bright arc that jumps from its target to two nearby creatures.', specializations: {
    tempest: { name: 'Tempest', description: 'Adds another jump to each storm arc.', artwork: 'stormglassTempest', damageMultiplier: 1.12, chainBonus: 1, intervalMultiplier: 1.12 },
    conduit: { name: 'Conduit', description: 'Focuses the arc into a powerful long-range strike.', artwork: 'stormglassConduit', damageMultiplier: 1.5, chainBonus: -1, chainRangeMultiplier: 1.45, rangeMultiplier: 1.12, intervalMultiplier: 0.92 },
  } },
  beacon: { name: 'Beacon', role: 'SUPPORT · FIRE RATE', cost: 125, range: 190, supportRadius: 190, rateBoost: 0.2, damage: 0, interval: 0, color: '#e6d39a', description: 'Resonates with nearby attack towers, boosting their fire rate by 20%.', specializations: {
    horizon: { name: 'Far Horizon', description: 'A broader signal reaches more towers and improves their firing tempo.', artwork: 'beaconHorizon', supportRadiusMultiplier: 1.35, rateBoostBonus: 0.12 },
    warhorn: { name: 'Warhorn', description: 'A focused signal improves both firing tempo and weapon force.', artwork: 'beaconWarhorn', supportRadiusMultiplier: 0.88, rateBoostBonus: 0.05, supportDamageBoost: 0.16 },
  } },
};
export const ENEMIES = {
  bramble: { name: 'Brambling', hp: 58, speed: 59, reward: 11, radius: 11, color: '#c88c58' },
  skitter: { name: 'Skitter', hp: 40, speed: 104, reward: 10, radius: 8, color: '#d9bb78' },
  rustback: { name: 'Rustback', hp: 210, speed: 40, reward: 24, radius: 16, armor: 0.22, color: '#9e7856' },
  elder: { name: 'Hollow Elder', hp: 900, speed: 32, reward: 100, radius: 23, armor: 0.15, color: '#bd9470' },
  glider: { name: 'Canopy Glider', hp: 52, speed: 84, reward: 13, radius: 9, flying: true, artwork: 'glider', color: '#b7d9c6' },
  bulwark: { name: 'Aegis Bulwark', hp: 115, speed: 46, reward: 20, radius: 14, armor: 0.08, shield: 62, shieldRegen: 9, shieldDelay: 2.4, artwork: 'bulwark', color: '#9acbd1' },
  mender: { name: 'Moss Mender', hp: 86, speed: 46, reward: 18, radius: 12, healer: { interval: 2, radius: 78, amount: 10 }, artwork: 'mender', color: '#a8d27d' },
  husk: { name: 'Splitting Husk', hp: 96, speed: 54, reward: 12, radius: 12, splitsInto: 'splinter', splitCount: 2, artwork: 'husk', color: '#d7a564' },
  splinter: { name: 'Husk Splinter', hp: 28, speed: 96, reward: 4, radius: 7, artwork: 'skitter', color: '#e4c47d' },
};
const pack = (type, count) => Array(count).fill(type);
export const WAVES = [
  { name: 'First contact', enemies: pack('bramble', 8), gap: 1.15 },
  { name: 'Through the leaves', enemies: [...pack('skitter', 7), ...pack('glider', 3), ...pack('bramble', 4)], gap: 0.75 },
  { name: 'Iron in the roots', enemies: ['bulwark', ...pack('bramble', 5), 'rustback', ...pack('skitter', 5), 'bulwark'], gap: 0.85 },
  { name: 'The gathering', enemies: [...pack('skitter', 7), 'mender', ...pack('rustback', 2), ...pack('glider', 4), ...pack('bramble', 6)], gap: 0.58 },
  { name: 'A restless forest', enemies: [...pack('rustback', 3), ...pack('husk', 3), ...pack('skitter', 10), 'mender', ...pack('glider', 3)], gap: 0.6 },
  { name: 'The hollow awakens', enemies: [...pack('bulwark', 2), ...pack('skitter', 6), 'mender', 'elder', ...pack('husk', 3), ...pack('glider', 4), ...pack('bramble', 6), 'bulwark'], gap: 0.65 },
];
export const PATH_LENGTH = MAPS.briar.length;
export function pointOnPath(distance) {
  return pointOnMap(MAPS.briar, distance);
}
export const upgradeCost = tower => Math.round(TOWERS[tower.type].cost * (0.7 + tower.level * 0.35));
export const towerStats = tower => {
  const base = TOWERS[tower.type];
  const tier = tower.level - 1;
  const specialization = base.specializations?.[tower.specialization] || {};
  return {
    ...base,
    ...specialization,
    damage: base.damage * (1 + tier * 0.65) * (specialization.damageMultiplier || 1) * (1 + (tower.supportDamageBoost || 0)) * (1 + (tower.permanentDamage || 0)),
    range: (base.range + tier * 15) * (specialization.rangeMultiplier || 1),
    interval: base.interval ? base.interval / (1 + tier * 0.12) / (1 + (tower.supportBoost || 0)) * (specialization.intervalMultiplier || 1) : 0,
    splash: specialization.splash ?? (base.splash || 0) * (specialization.splashMultiplier || 1),
    slow: specialization.slow ?? base.slow ?? 0,
    slowDuration: specialization.slowDuration ?? base.slowDuration ?? 0,
    zoneRadius: base.zoneRadius ? (base.zoneRadius + tier * 8) * (specialization.zoneRadiusMultiplier || 1) : 0,
    supportRadius: base.supportRadius ? (base.supportRadius + tier * 12) * (specialization.supportRadiusMultiplier || 1) : 0,
    rateBoost: base.rateBoost ? base.rateBoost + tier * 0.08 + (specialization.rateBoostBonus || 0) : 0,
    supportDamageBoost: specialization.supportDamageBoost || 0,
    chain: base.chain ? Math.max(1, base.chain + (specialization.chainBonus || 0)) : 0,
    chainRange: base.chainRange ? (base.chainRange + tier * 8) * (specialization.chainRangeMultiplier || 1) : 0,
  };
};
export class Game {
  constructor(options = {}) { this.reset(options); }
  reset(options = this.options || {}) {
    if (options.mapId && !Object.hasOwn(MAPS, options.mapId)) throw new Error('Unknown battlefield.');
    if (options.challengeId && !Object.hasOwn(CHALLENGES, options.challengeId)) throw new Error('Unknown challenge.');
    this.options = { ...options };
    this.map = MAPS[options.mapId || 'briar'];
    this.sites = this.map.sites;
    this.challengeId = options.challengeId || 'standard';
    this.challenge = CHALLENGES[this.challengeId];
    this.bonuses = {
      gold: Math.min(55, Math.max(0, options.bonuses?.gold || 0)),
      lives: Math.min(5, Math.max(0, options.bonuses?.lives || 0)),
      damage: Math.min(0.09, Math.max(0, options.bonuses?.damage || 0)),
    };
    this.gold = Math.floor((240 + this.bonuses.gold) * this.challenge.goldMultiplier);
    this.maxLives = 20 + this.bonuses.lives;
    this.lives = this.maxLives; this.wave = 0; this.phase = 'build';
    this.towers = []; this.enemies = []; this.projectiles = []; this.effects = [];
    this.queue = []; this.spawnTimer = 0; this.time = 0; this.kills = 0; this.nextId = 0;
    this.events = []; this.bossStatus = '';
    this.stats = { built: 0, upgrades: 0, doctrines: 0, bossKills: 0, wavesCleared: 0, leaks: 0, towerTypes: [] };
    this.progressRecorded = false;
  }
  emit(kind, detail = {}) {
    if (this.events.length >= 256) this.events.shift();
    this.events.push({ kind, ...detail });
  }
  drainEvents() { return this.events.splice(0); }
  addEffect(effect) {
    if (this.effects.length >= 256) this.effects.shift();
    this.effects.push(effect);
  }
  pointOnPath(distance) {
    return pointOnMap(this.map, distance);
  }
  build(type, siteId) {
    const config = TOWERS[type], site = this.sites.find(s => s.id === siteId);
    if (!config || !site || this.towers.some(t => t.siteId === siteId) || this.phase === 'won' || this.phase === 'lost') return false;
    if (this.gold < config.cost) return false;
    this.gold -= config.cost;
    this.towers.push({ type, siteId, x: site.x, y: site.y, level: 1, cooldown: 0, spent: config.cost, flash: 0, supportBoost: 0, supportDamageBoost: 0, permanentDamage: this.bonuses.damage });
    this.stats.built++;
    if (!this.stats.towerTypes.includes(type)) this.stats.towerTypes.push(type);
    this.emit('build', { type });
    return true;
  }
  upgrade(siteId, specialization) {
    const tower = this.towers.find(t => t.siteId === siteId);
    if (!tower || tower.level >= 3 || ['won', 'lost'].includes(this.phase)) return false;
    const cost = upgradeCost(tower);
    if (this.gold < cost) return false;
    if (tower.level === 2) {
      const branch = TOWERS[tower.type].specializations?.[specialization];
      if (!branch) return false;
      tower.specialization = specialization;
      tower.specializationArtwork = branch.artwork;
      this.stats.doctrines++;
    } else if (specialization) return false;
    this.gold -= cost; tower.spent += cost; tower.level++;
    this.stats.upgrades++;
    this.emit('upgrade', { type: tower.type });
    return true;
  }
  sell(siteId) {
    const tower = this.towers.find(t => t.siteId === siteId);
    if (!tower || ['won', 'lost'].includes(this.phase)) return false;
    this.gold += Math.floor(tower.spent * 0.7);
    this.towers = this.towers.filter(t => t !== tower);
    this.emit('sell');
    return true;
  }
  startWave() {
    if (this.phase !== 'build' || this.wave >= WAVES.length) return false;
    this.queue = [...WAVES[this.wave].enemies]; this.wave++; this.spawnTimer = 0; this.phase = 'wave';
    this.emit('wave-start');
    return true;
  }
  spawnEnemy(type, distance = 0) {
    const config = ENEMIES[type], waveScale = 1 + (this.wave - 1) * 0.12;
    const enemy = {
      id: this.nextId++, type, hp: config.hp * waveScale, maxHp: config.hp * waveScale,
      distance, ...this.pointOnPath(distance), slowTimer: 0, flash: 0, waveScale,
      flying: Boolean(config.flying), shieldHp: config.shield || 0, shieldMax: config.shield || 0,
      shieldRegenTimer: 0, healTimer: 0,
      bossPhase: 0, bossTimer: 0, bossSummoned: false,
    };
    this.enemies.push(enemy);
    if (type === 'elder') {
      this.bossStatus = 'Hollow Elder: at 65% health, summons skitters after a 2-second warning. At 30%, moves 40% faster.';
      this.emit('boss-warning');
    }
    return enemy;
  }
  hit(enemy, damage, color, showFlash = true) {
    if (enemy.hp <= 0 || enemy.killed) return;
    const config = ENEMIES[enemy.type];
    let remaining = damage;
    if (config.shield) enemy.shieldRegenTimer = config.shieldDelay;
    if (enemy.shieldHp > 0) {
      const absorbed = Math.min(enemy.shieldHp, remaining);
      enemy.shieldHp -= absorbed;
      remaining -= absorbed;
      if (enemy.shieldHp === 0) this.emit('shield-break');
    }
    if (remaining > 0) enemy.hp -= remaining * (1 - (config.armor || 0));
    if (showFlash) enemy.flash = 0.1;
    if (enemy.hp <= 0) {
      enemy.killed = true;
      this.gold += Math.floor(config.reward * this.challenge.goldMultiplier); this.kills++;
      this.emit('kill', { type: enemy.type });
      if (enemy.type === 'elder') {
        this.stats.bossKills++;
        this.bossStatus = 'The Hollow Elder has fallen.';
        this.emit('boss-defeated');
      }
      this.addEffect({ x: enemy.x, y: enemy.y, life: 0.5, maxLife: 0.5, radius: 23, color, kind: 'burst' });
      if (config.splitsInto) {
        const offsets = config.splitCount === 2 ? [-5, 5] : Array.from({ length: config.splitCount }, (_, index) => (index - (config.splitCount - 1) / 2) * 6);
        for (const offset of offsets) {
          const child = this.spawnEnemy(config.splitsInto, enemy.distance + offset);
          child.waveScale = enemy.waveScale;
          child.hp = child.maxHp = ENEMIES[config.splitsInto].hp * enemy.waveScale;
        }
      }
    }
  }
  update(dt) {
    for (const tower of this.towers) { tower.supportBoost = 0; tower.supportDamageBoost = 0; }
    for (const beacon of this.towers) {
      if (beacon.type !== 'beacon') continue;
      const stats = towerStats(beacon);
      for (const tower of this.towers) {
        if (tower === beacon || ['beacon', 'lichen'].includes(tower.type)) continue;
        if (Math.hypot(tower.x - beacon.x, tower.y - beacon.y) <= stats.supportRadius) {
          tower.supportBoost = Math.max(tower.supportBoost, stats.rateBoost);
          tower.supportDamageBoost = Math.max(tower.supportDamageBoost, stats.supportDamageBoost);
        }
      }
    }
    if (this.phase !== 'wave') return;
    dt = Math.min(Math.max(dt, 0), 0.05);
    this.time += dt;
    this.spawnTimer -= dt;
    if (this.queue.length && this.spawnTimer <= 0) {
      const type = this.queue.shift();
      this.spawnEnemy(type);
      this.spawnTimer += WAVES[this.wave - 1].gap;
    }
    for (const enemy of this.enemies) {
      if (enemy.hp <= 0) continue;
      if (enemy.type === 'elder') this.updateBoss(enemy, dt);
      enemy.distance += ENEMIES[enemy.type].speed * this.challenge.speedMultiplier * (enemy.bossPhase === 2 ? 1.4 : 1) * (enemy.slowTimer > 0 ? (enemy.slowFactor || TOWERS.wisp.slow) : 1) * dt;
      enemy.slowTimer = Math.max(0, enemy.slowTimer - dt); enemy.flash = Math.max(0, enemy.flash - dt);
      if (enemy.shieldHp < enemy.shieldMax) {
        if (enemy.shieldRegenTimer > 0) enemy.shieldRegenTimer = Math.max(0, enemy.shieldRegenTimer - dt);
        else enemy.shieldHp = Math.min(enemy.shieldMax, enemy.shieldHp + ENEMIES[enemy.type].shieldRegen * dt);
      }
      Object.assign(enemy, this.pointOnPath(enemy.distance));
      if (enemy.distance >= this.map.length) {
        enemy.escaped = true; enemy.hp = 0; this.lives--; this.stats.leaks++;
        this.emit('leak');
        if (enemy.type === 'elder') this.bossStatus = 'The Hollow Elder breached the hearth.';
      }
      const healer = ENEMIES[enemy.type].healer;
      if (healer && enemy.hp > 0) {
        enemy.healTimer -= dt;
        if (enemy.healTimer <= 0) {
          const target = this.enemies
            .filter(other => other !== enemy && other.hp > 0 && other.hp < other.maxHp && Math.hypot(other.x - enemy.x, other.y - enemy.y) <= healer.radius)
            .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
          if (target) {
            target.hp = Math.min(target.maxHp, target.hp + healer.amount);
            enemy.healTimer = healer.interval;
            this.addEffect({ x: target.x, y: target.y, life: 0.35, maxLife: 0.35, radius: 18, color: '#a8d27d', kind: 'heal' });
          } else enemy.healTimer = 0.3;
        }
      }
    }
    if (this.lives <= 0) {
      this.lives = 0; this.phase = 'lost';
      for (const tower of this.towers) tower.flash = 0;
      this.emit('defeat');
      return;
    }
    for (const tower of this.towers) {
      tower.cooldown -= dt; tower.flash = Math.max(0, tower.flash - dt * 5);
      const stats = towerStats(tower);
      if (tower.type === 'beacon') {
        if (tower.cooldown <= 0 && this.towers.some(other => other !== tower && other.supportBoost > 0 && Math.hypot(other.x - tower.x, other.y - tower.y) <= stats.supportRadius)) {
          this.emit('attack', { type: tower.type }); tower.cooldown = 2;
        }
        continue;
      }
      if (tower.type === 'lichen') {
        let active = false;
        for (const enemy of this.enemies) {
          if (enemy.hp > 0 && !enemy.flying && Math.hypot(enemy.x - tower.x, enemy.y - tower.y) <= stats.zoneRadius) {
            this.hit(enemy, stats.damage * dt, stats.color, false);
            active = true;
          }
        }
        if (active && tower.cooldown <= 0) {
          this.emit('attack', { type: tower.type }); tower.cooldown = 1.5;
        }
        continue;
      }
      const target = this.enemies.filter(e => e.hp > 0 && (!e.flying || stats.targetsAir) && Math.hypot(e.x - tower.x, e.y - tower.y) <= stats.range).sort((a, b) => b.distance - a.distance)[0];
      if (!target) continue;
      if (tower.cooldown > 0) continue;
      tower.cooldown = stats.interval; tower.flash = 1;
      this.emit('attack', { type: tower.type });
      const height = (tower.type === 'cinder' ? 77 : 87) * (1 + (tower.level - 1) * 0.05);
      const muzzleY = tower.y - height * (tower.type === 'needle' ? 0.72 : tower.type === 'cinder' ? 0.55 : 0.4);
      this.projectiles.push({
        x: tower.x, y: muzzleY, target, type: tower.type, damage: stats.damage,
        originX: tower.x, originY: muzzleY, age: 0, specialization: tower.specialization,
        travelDistance: Math.hypot(target.x - tower.x, target.y - muzzleY),
        color: stats.color, speed: tower.type === 'cinder' ? 280 : 620, splash: stats.splash,
        slowDuration: stats.slowDuration, slow: stats.slow, chain: stats.chain, chainRange: stats.chainRange,
        targetsAir: stats.targetsAir,
      });
    }
    for (const p of this.projectiles) {
      p.age = (p.age || 0) + dt;
      const dx = p.target.x - p.x, dy = p.target.y - p.y, distance = Math.hypot(dx, dy);
      if (distance <= p.speed * dt) {
        p.done = true;
        const radius = p.type === 'cinder' || p.type === 'wisp' ? p.splash : 0;
        if (p.type === 'stormglass') {
          let previous = p.target;
          this.addEffect({ x: p.originX ?? p.x, y: p.originY ?? p.y, targetX: previous.x, targetY: previous.y, life: 0.18, maxLife: 0.18, radius: 0, color: p.color, kind: 'strike', towerType: p.type });
          const chained = new Set([previous]);
          if (!previous.escaped) this.hit(previous, p.damage, p.color);
          for (let jump = 0; jump < p.chain; jump++) {
            const next = this.enemies
              .filter(enemy => enemy.hp > 0 && !enemy.escaped && !chained.has(enemy) && Math.hypot(enemy.x - previous.x, enemy.y - previous.y) <= p.chainRange)
              .sort((a, b) => Math.hypot(a.x - previous.x, a.y - previous.y) - Math.hypot(b.x - previous.x, b.y - previous.y))[0];
            if (!next) break;
            this.hit(next, p.damage * 0.62, p.color);
            this.addEffect({ x: previous.x, y: previous.y, targetX: next.x, targetY: next.y, life: 0.18, maxLife: 0.18, radius: 0, color: p.color, kind: 'chain', towerType: p.type, specialization: p.specialization });
            chained.add(next);
            previous = next;
          }
        } else if (radius) {
          for (const enemy of this.enemies) {
            if (enemy.hp > 0 && (!enemy.flying || p.targetsAir) && Math.hypot(enemy.x - p.target.x, enemy.y - p.target.y) <= radius) {
              this.hit(enemy, p.damage, p.color);
              if (p.type === 'wisp') { enemy.slowTimer = p.slowDuration; enemy.slowFactor = p.slow; }
            }
          }
        } else if (!p.target.escaped) this.hit(p.target, p.damage, p.color);
        this.emit('impact', { type: p.type });
        this.addEffect({ x: p.target.x, y: p.target.y, life: 0.55, maxLife: 0.55, radius: radius || 13, color: p.color, kind: 'ring', towerType: p.type, specialization: p.specialization });
      } else { p.x += dx / distance * p.speed * dt; p.y += dy / distance * p.speed * dt; }
    }
    this.enemies = this.enemies.filter(e => e.hp > 0);
    this.projectiles = this.projectiles.filter(p => !p.done);
    this.effects = this.effects.filter(e => (e.life -= dt) > 0);
    if (!this.queue.length && !this.enemies.length) {
      const reward = Math.floor((45 + this.wave * 10) * this.challenge.goldMultiplier);
      this.gold += reward; this.projectiles = []; this.effects = [];
      this.stats.wavesCleared++;
      for (const tower of this.towers) tower.flash = 0;
      this.phase = this.wave === WAVES.length ? 'won' : 'build';
      this.emit(this.phase === 'won' ? 'victory' : 'wave-clear', { reward });
    }
  }
  updateBoss(enemy, dt) {
    const ratio = enemy.hp / enemy.maxHp;
    if (enemy.bossPhase === 0 && ratio <= 0.65) {
      enemy.bossPhase = 1; enemy.bossTimer = 2;
      this.bossStatus = 'ROOTCALL: reinforcements in 2 seconds. Focus the Elder!';
      this.emit('boss-warning');
      this.addEffect({ x: enemy.x, y: enemy.y, life: 2, maxLife: 2, radius: 85, color: '#e6b878', kind: 'warning' });
    }
    if (enemy.bossPhase >= 1 && !enemy.bossSummoned) {
      enemy.bossTimer = Math.max(0, enemy.bossTimer - dt);
      if (enemy.bossTimer === 0) {
        enemy.bossSummoned = true;
        for (const offset of [-18, -9, 0]) this.spawnEnemy('skitter', Math.max(0, enemy.distance + offset));
        this.bossStatus = `ROOTCALL: three skitters join the attack.${enemy.bossPhase === 2 ? ' LAST MARCH: the Elder still moves 40% faster.' : ''}`;
        this.emit('boss-summon');
      }
    }
    if (enemy.bossPhase < 2 && ratio <= 0.3) {
      enemy.bossPhase = 2;
      this.bossStatus = 'LAST MARCH: the Elder moves 40% faster. Stop it before the hearth!';
      this.emit('boss-warning');
    }
  }
}
