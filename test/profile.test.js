import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/game.js';
import { MAPS } from '../src/maps.js';
import { newProfile, loadProfile, saveProfile, validateProfile, recordRun, buyUpgrade, campaignBonuses, unlockedCosmetics, ProfileStore } from '../src/profile.js';

function storage() {
  let raw = null;
  return { getItem: () => raw, setItem: (_, value) => { raw = value; } };
}

function locks() {
  let queue = Promise.resolve();
  return { request(_name, callback) {
    const operation = queue.then(callback);
    queue = operation.catch(() => {});
    return operation;
  } };
}

test('tab updates reconcile against the latest save, including simultaneous finished runs', async () => {
  const memory = storage(), sharedLocks = locks();
  const first = new ProfileStore(memory, sharedLocks, loadProfile(memory));
  const second = new ProfileStore(memory, sharedLocks, loadProfile(memory));
  const win = () => {
    const game = new Game();
    game.phase = 'won'; game.stats.wavesCleared = 6; game.stats.leaks = 1;
    return current => recordRun(current, { ...game, progressRecorded: false });
  };
  await first.update(win());
  await second.update(current => { current.settings.music = 0.1; });
  let saved = loadProfile(memory);
  assert.equal(saved.research, 10);
  assert.equal(saved.stats.wins, 1);
  assert.deepEqual(saved.achievements, ['victory']);
  assert.equal(saved.settings.music, 0.1);
  await Promise.all([first.update(win()), second.update(win())]);
  saved = loadProfile(memory);
  assert.equal(saved.research, 30);
  assert.equal(saved.stats.wins, 3);
  assert.deepEqual(saved.achievements, ['victory']);
  assert.equal(saved.settings.music, 0.1);
});

test('failed writes retain operations for reconciliation without overwriting another tab', async () => {
  const memory = storage(), sharedLocks = locks();
  const setItem = memory.setItem;
  let fail = true;
  memory.setItem = (...args) => { if (fail) throw new Error('Quota exceeded'); setItem(...args); };
  const first = new ProfileStore(memory, sharedLocks, newProfile());
  const second = new ProfileStore(memory, sharedLocks, newProfile());
  const result = await first.update(current => { current.settings.music = 0.1; });
  assert.match(result.error.message, /Quota exceeded/);
  assert.equal(first.profile.settings.music, 0.1);
  fail = false;
  await second.update(current => { current.research = 10; current.achievements.push('victory'); });
  const retry = await first.update(() => {});
  assert.equal(retry.error, undefined);
  assert.equal(loadProfile(memory).research, 10);
  assert.deepEqual(loadProfile(memory).achievements, ['victory']);
  assert.equal(loadProfile(memory).settings.music, 0.1);
});

test('reconciliation reports a pending purchase invalidated by another tab', async () => {
  const memory = storage(), sharedLocks = locks(), initial = newProfile();
  initial.research = 3; saveProfile(memory, initial);
  const setItem = memory.setItem;
  let fail = true;
  memory.setItem = (...args) => { if (fail) throw new Error('Quota exceeded'); setItem(...args); };
  const first = new ProfileStore(memory, sharedLocks, loadProfile(memory));
  const second = new ProfileStore(memory, sharedLocks, loadProfile(memory));
  const purchase = current => current.upgrades.supplies === 0 && buyUpgrade(current, 'supplies');
  assert.equal((await first.update(purchase)).result, true);
  fail = false;
  assert.equal((await second.update(purchase)).result, true);
  assert.equal((await first.update(() => {})).conflict, true);
  assert.equal(loadProfile(memory).upgrades.supplies, 1);
  assert.equal(loadProfile(memory).research, 0);
});

test('an unsuccessful purchase while offline is not applied on a later retry', async () => {
  const memory = storage(), sharedLocks = locks();
  const setItem = memory.setItem;
  let fail = true;
  memory.setItem = (...args) => { if (fail) throw new Error('Quota exceeded'); setItem(...args); };
  const store = new ProfileStore(memory, sharedLocks, newProfile());
  assert.equal((await store.update(current => buyUpgrade(current, 'supplies'))).result, false);
  fail = false;
  const updated = newProfile(); updated.research = 10; saveProfile(memory, updated);
  await store.update(() => {});
  assert.equal(loadProfile(memory).upgrades.supplies, 0);
  assert.equal(loadProfile(memory).research, 10);
});

test('missing coordination refuses writes and failed reset does not discard progress', async () => {
  const memory = storage(), profile = newProfile();
  profile.research = 10; saveProfile(memory, profile);
  const store = new ProfileStore(memory, null, loadProfile(memory));
  const changed = await store.update(current => { current.settings.music = 0; });
  assert.match(changed.error.message, /coordinate/);
  assert.equal(loadProfile(memory).settings.music, 0.35);
  const reset = await store.reset();
  assert.match(reset.error.message, /coordinate/);
  assert.equal(store.profile.research, 10);
  assert.equal(loadProfile(memory).research, 10);
});

test('retrying an unreadable save reconciles if another tab repaired it', async () => {
  const memory = storage(), sharedLocks = locks();
  memory.setItem('', '{bad json');
  const store = new ProfileStore(memory, sharedLocks, newProfile(), false);
  await store.update(current => { current.settings.effects = 0.2; });
  const repaired = newProfile();
  repaired.research = 10; repaired.achievements.push('victory');
  saveProfile(memory, repaired);
  assert.equal((await store.replace()).error, undefined);
  assert.equal(loadProfile(memory).research, 10);
  assert.equal(loadProfile(memory).settings.effects, 0.2);
});

test('mixer, effect selection and permanent unlocks survive a save/load round trip', () => {
  const memory = storage(), profile = newProfile();
  profile.settings = { ...profile.settings, music: 0, effects: 0.42, mute: true, effectsMute: true, visual: 'arcane', reducedEffects: true, mapId: 'moon', challengeId: 'rush', cosmetic: 'astral' };
  profile.achievements.push('challenge');
  profile.upgrades.masonry = 2;
  saveProfile(memory, profile);
  assert.deepEqual(loadProfile(memory), profile);
});

test('corrupt saves and storage failures surface errors rather than silently replacing progress', () => {
  const profile = newProfile();
  for (const change of [
    p => { p.settings.music = 2; },
    p => { p.settings.visual = 'unknown'; },
    p => { p.upgrades.supplies = 4; },
    p => { p.research = -1; },
    p => { p.settings.cosmetic = 'astral'; },
    p => { p.mapsWon = ['toString']; },
  ]) {
    const invalid = structuredClone(profile); change(invalid);
    assert.throws(() => validateProfile(invalid));
  }
  assert.throws(() => loadProfile({ getItem: () => '{bad json' }));
  assert.throws(() => saveProfile({ setItem() { throw new Error('Quota exceeded'); } }, profile), /Quota exceeded/);
});

test('workshop purchases spend increasing costs, cap ranks and only affect the next defense', () => {
  const profile = newProfile(), game = new Game({ bonuses: campaignBonuses(profile) });
  profile.research = 50;
  for (const [cost, rank] of [[3, 1], [5, 2], [7, 3]]) {
    const previous = profile.research;
    assert.equal(buyUpgrade(profile, 'supplies'), true);
    assert.equal(profile.research, previous - cost);
    assert.equal(profile.upgrades.supplies, rank);
  }
  assert.equal(buyUpgrade(profile, 'supplies'), false);
  assert.equal(game.gold, 240, 'active defense does not change');
  game.reset({ bonuses: campaignBonuses(profile) });
  assert.equal(game.gold, 285);
  const poor = newProfile();
  assert.equal(buyUpgrade(poor, 'calibration'), false);
  assert.equal(poor.research, 0);
});

test('finished runs bank research once, with challenge and perfect-defense rewards', () => {
  const profile = newProfile(), game = new Game({ mapId: 'moon', challengeId: 'rush' });
  game.phase = 'won';
  game.stats = { ...game.stats, wavesCleared: 6, built: 10, doctrines: 6, bossKills: 1, leaks: 0 };
  const earned = recordRun(profile, game).map(a => a.id);
  assert.deepEqual(earned, ['builder', 'doctrine', 'victory', 'elder', 'perfect', 'challenge']);
  assert.equal(profile.research, 6 + 4 + 3 + 2 + 4);
  assert.deepEqual(unlockedCosmetics(profile), ['original', 'gilded', 'astral']);
  assert.deepEqual(campaignBonuses(profile), { gold: 10, lives: 1, damage: 0 });
  assert.deepEqual(profile.mapsWon, ['moon']);
  const previous = structuredClone(profile);
  assert.deepEqual(recordRun(profile, game), []);
  assert.deepEqual(profile, previous, 'repeated frame cannot award twice');
  game.reset();
  game.phase = 'lost'; game.stats.wavesCleared = 2; game.stats.leaks = 20;
  recordRun(profile, game);
  assert.equal(profile.research, previous.research + 2, 'reset allows a distinct completed run to bank rewards');
});

test('restarts and unfinished runs do not bank research or achievements', () => {
  const profile = newProfile(), game = new Game();
  game.stats.built = 20; game.stats.wavesCleared = 3;
  assert.deepEqual(recordRun(profile, game), []);
  assert.deepEqual(profile, newProfile());
  game.reset(); game.phase = 'lost';
  recordRun(profile, game);
  assert.deepEqual(profile, newProfile());
});

test('map achievement and cosmetic rewards are earned once across multiple defenses', () => {
  const profile = newProfile();
  for (const mapId of Object.keys(MAPS)) {
    const game = new Game({ mapId });
    game.phase = 'won'; game.stats.wavesCleared = 6; game.stats.leaks = 1;
    recordRun(profile, game);
  }
  assert.ok(profile.achievements.includes('explorer'));
  assert.equal(profile.research, 36, 'three wins plus one 6-research explorer reward');
  const game = new Game();
  game.phase = 'won'; game.stats.wavesCleared = 6; game.stats.leaks = 1;
  recordRun(profile, game);
  assert.equal(profile.research, 46, 'repeat wins earn run research but not duplicate achievement rewards');
});
