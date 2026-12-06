import { MAPS, CHALLENGES } from './maps.js';

const STORAGE_KEY = 'emberwatch-profile-v1';
export const EFFECT_STYLES = { painterly: 'Painterly elemental', tactical: 'Crisp tactical', arcane: 'Arcane spectacle' };
export const COSMETICS = {
  original: { name: 'Original models', description: 'The original generated tower artwork.' },
  gilded: { name: 'Gilded Vanguard models', description: 'Gold-forged, banner-crowned tower models.' },
  astral: { name: 'Astral Sentinel models', description: 'Starlit, violet-crystal tower models.' },
};
export const UPGRADES = {
  supplies: { name: 'Supply caches', description: '+15 starting salvage per rank.', max: 3, cost: 3 },
  masonry: { name: 'Hearth masonry', description: '+1 starting integrity per rank.', max: 3, cost: 3 },
  calibration: { name: 'Weapon calibration', description: '+3% attack damage per rank.', max: 3, cost: 4 },
};
export const ACHIEVEMENTS = [
  { id: 'builder', name: 'Foundations', description: 'Build 10 towers across your defenses.', reward: '2 research', research: 2, check: p => p.stats.built >= 10 },
  { id: 'doctrine', name: 'Field specialist', description: 'Choose 6 final tower doctrines.', reward: 'Gilded Vanguard tower models', cosmetic: 'gilded', check: p => p.stats.doctrines >= 6 },
  { id: 'victory', name: 'Keep the light', description: 'Win a defense.', reward: '+10 starting salvage', check: p => p.stats.wins >= 1 },
  { id: 'elder', name: 'Rootbreaker', description: 'Defeat the Hollow Elder.', reward: '+1 starting integrity', check: p => p.stats.bossKills >= 1 },
  { id: 'perfect', name: 'Unbroken', description: 'Win without a single creature escaping.', reward: '4 research', research: 4, check: p => p.stats.perfectWins >= 1 },
  { id: 'challenge', name: 'Against the odds', description: 'Win either challenge modifier.', reward: 'Astral Sentinel tower models', cosmetic: 'astral', check: p => p.stats.challengeWins >= 1 },
  { id: 'explorer', name: 'Frontier keeper', description: 'Win on all three maps.', reward: '6 research', research: 6, check: p => Object.keys(MAPS).every(id => p.mapsWon.includes(id)) },
];

export function newProfile() {
  return {
    version: 1, research: 0, upgrades: { supplies: 0, masonry: 0, calibration: 0 },
    achievements: [], mapsWon: [],
    stats: { built: 0, doctrines: 0, wins: 0, bossKills: 0, perfectWins: 0, challengeWins: 0 },
    settings: { music: 0.35, effects: 0.65, mute: false, musicMute: false, effectsMute: false, visual: 'painterly', reducedEffects: false, cosmetic: 'original', mapId: 'briar', challengeId: 'standard' },
  };
}

export function validateProfile(value) {
  if (!value || value.version !== 1) throw new Error('Unsupported progress save.');
  const profile = newProfile();
  const integer = (number, max = 1000000) => Number.isSafeInteger(number) && number >= 0 && number <= max;
  if (!integer(value.research)) throw new Error('Invalid research in progress save.');
  profile.research = value.research;
  for (const [id, upgrade] of Object.entries(UPGRADES)) {
    if (!integer(value.upgrades?.[id], upgrade.max)) throw new Error('Invalid workshop rank in progress save.');
    profile.upgrades[id] = value.upgrades[id];
  }
  for (const id of Object.keys(profile.stats)) {
    if (!integer(value.stats?.[id])) throw new Error('Invalid achievement progress save.');
    profile.stats[id] = value.stats[id];
  }
  if (!Array.isArray(value.achievements) || value.achievements.some(id => !ACHIEVEMENTS.some(a => a.id === id)) ||
      !Array.isArray(value.mapsWon) || value.mapsWon.some(id => !Object.hasOwn(MAPS, id))) throw new Error('Invalid unlocks in progress save.');
  profile.achievements = [...new Set(value.achievements)];
  profile.mapsWon = [...new Set(value.mapsWon)];
  const settings = value.settings;
  if (!settings || !Object.hasOwn(EFFECT_STYLES, settings.visual) || !Object.hasOwn(COSMETICS, settings.cosmetic) ||
      !Object.hasOwn(MAPS, settings.mapId) || !Object.hasOwn(CHALLENGES, settings.challengeId)) throw new Error('Invalid settings in progress save.');
  for (const key of ['music', 'effects']) {
    if (!Number.isFinite(settings[key]) || settings[key] < 0 || settings[key] > 1) throw new Error('Invalid mixer volume in progress save.');
  }
  for (const key of ['mute', 'musicMute', 'effectsMute', 'reducedEffects']) {
    if (typeof settings[key] !== 'boolean') throw new Error('Invalid mute/effects settings in progress save.');
  }
  profile.settings = { ...profile.settings, ...Object.fromEntries(Object.keys(profile.settings).map(key => [key, settings[key]])) };
  if (!unlockedCosmetics(profile).includes(profile.settings.cosmetic)) throw new Error('Selected cosmetic is locked.');
  return profile;
}

export function loadProfile(storage) {
  const raw = storage.getItem(STORAGE_KEY);
  return raw === null ? newProfile() : validateProfile(JSON.parse(raw));
}

export function saveProfile(storage, profile) {
  storage.setItem(STORAGE_KEY, JSON.stringify(validateProfile(profile)));
}

export class ProfileStore {
  constructor(storage, locks, profile, enabled = true) {
    this.storage = storage;
    this.locks = locks;
    this.profile = profile;
    this.enabled = enabled;
    this.pending = [];
    this.queue = Promise.resolve();
  }

  update(change) {
    const operation = this.queue.then(() => this.apply(change));
    this.queue = operation.then(() => {}, () => {});
    return operation;
  }

  async apply(change) {
    let candidate, result, conflict = false;
    try {
      if (!this.enabled) throw new Error('The saved progress must be reset or replaced before saving.');
      if (!this.locks?.request) throw new Error('This browser cannot safely coordinate saves between tabs.');
      await this.locks.request(STORAGE_KEY, () => {
        try { candidate = loadProfile(this.storage); }
        catch (error) { this.enabled = false; throw error; }
        for (const pending of this.pending) if (pending(candidate) === false) conflict = true;
        result = change(candidate);
        saveProfile(this.storage, candidate);
      });
      this.pending = [];
      this.profile = candidate;
      return { result, conflict };
    } catch (error) {
      if (!candidate) {
        candidate = structuredClone(this.profile);
        result = change(candidate);
      }
      if (result !== false) this.pending.push(change);
      this.profile = candidate;
      return { result, error };
    }
  }

  replace() {
    const operation = this.queue.then(async () => {
      try {
        if (!this.locks?.request) throw new Error('This browser cannot safely coordinate saves between tabs.');
        let conflict = false;
        await this.locks.request(STORAGE_KEY, () => {
          const raw = this.storage.getItem(STORAGE_KEY);
          let latest;
          try { latest = raw === null ? newProfile() : validateProfile(JSON.parse(raw)); }
          catch { latest = null; }
          if (latest) {
            for (const pending of this.pending) if (pending(latest) === false) conflict = true;
          } else latest = this.profile;
          saveProfile(this.storage, latest);
          this.profile = latest;
        });
        this.pending = [];
        this.enabled = true;
        return { conflict };
      } catch (error) {
        return { error };
      }
    });
    this.queue = operation.then(() => {}, () => {});
    return operation;
  }

  reset() {
    const operation = this.queue.then(async () => {
      try {
        if (!this.locks?.request) throw new Error('This browser cannot safely coordinate saves between tabs.');
        const fresh = newProfile();
        await this.locks.request(STORAGE_KEY, () => saveProfile(this.storage, fresh));
        this.profile = fresh;
        this.pending = [];
        this.enabled = true;
        return {};
      } catch (error) {
        return { error };
      }
    });
    this.queue = operation.then(() => {}, () => {});
    return operation;
  }
}

export function unlockedCosmetics(profile) {
  return ['original', ...ACHIEVEMENTS.filter(a => a.cosmetic && profile.achievements.includes(a.id)).map(a => a.cosmetic)];
}

export function campaignBonuses(profile) {
  return {
    gold: profile.upgrades.supplies * 15 + (profile.achievements.includes('victory') ? 10 : 0),
    lives: profile.upgrades.masonry + (profile.achievements.includes('elder') ? 1 : 0),
    damage: profile.upgrades.calibration * 0.03,
  };
}

export function buyUpgrade(profile, id) {
  const upgrade = UPGRADES[id];
  if (!upgrade || profile.upgrades[id] >= upgrade.max) return false;
  const cost = upgrade.cost + profile.upgrades[id] * 2;
  if (profile.research < cost) return false;
  profile.research -= cost;
  profile.upgrades[id]++;
  return true;
}

export function recordRun(profile, game) {
  if (!['won', 'lost'].includes(game.phase) || game.progressRecorded) return [];
  game.progressRecorded = true;
  const won = game.phase === 'won';
  profile.stats.built += game.stats.built;
  profile.stats.doctrines += game.stats.doctrines;
  profile.stats.bossKills += game.stats.bossKills;
  profile.research += game.stats.wavesCleared + (won ? 4 + game.challenge.reward : 0);
  if (won) {
    profile.stats.wins++;
    if (!game.stats.leaks) profile.stats.perfectWins++;
    if (game.challengeId !== 'standard') profile.stats.challengeWins++;
    if (!profile.mapsWon.includes(game.map.id)) profile.mapsWon.push(game.map.id);
  }
  const earned = [];
  for (const achievement of ACHIEVEMENTS) {
    if (profile.achievements.includes(achievement.id) || !achievement.check(profile)) continue;
    profile.achievements.push(achievement.id);
    profile.research += achievement.research || 0;
    earned.push(achievement);
  }
  return earned;
}
