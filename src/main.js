import { Game, TOWERS, ENEMIES, WAVES, upgradeCost, towerStats } from './game.js';
import { Renderer } from './render.js';
import { loadArtwork, loadSkinArtwork, towerArtwork, SKIN_TOWERS } from './artwork.js';
import { MAPS, CHALLENGES } from './maps.js';
import { AudioMixer } from './audio.js';
import { loadProfile, newProfile, ProfileStore, campaignBonuses, recordRun, buyUpgrade, unlockedCosmetics, UPGRADES, ACHIEVEMENTS, EFFECT_STYLES, COSMETICS } from './profile.js';

const $ = id => document.getElementById(id);
$('battle').setAttribute('aria-busy', 'true');
$('toast').textContent = 'Preparing the illustrated frontier…';
$('start-wave').disabled = true;
let artwork;
try {
  artwork = await loadArtwork();
} catch (error) {
  console.error(error);
  $('end-screen').hidden = false;
  $('end-kicker').textContent = 'SUPPLY DROP INTERRUPTED';
  $('end-title').textContent = 'The artwork could not load.';
  $('end-description').textContent = 'Check your connection and reload the battlefield to try again.';
  $('play-again').textContent = 'Reload artwork';
  $('play-again').addEventListener('click', () => location.reload());
  $('field-status').textContent = 'ARTWORK LOAD FAILED';
  $('toast').textContent = error.message;
  $('toast').setAttribute('role', 'alert');
  $('battle').setAttribute('aria-busy', 'false');
  throw error;
}
let profile, storageEnabled = true;
const storage = {
  getItem(key) { return window.localStorage.getItem(key); },
  setItem(key, value) { window.localStorage.setItem(key, value); },
};
function storageError(error) {
  console.error(error);
  $('save-warning').hidden = false;
  $('save-warning').textContent = `Progress could not be saved or loaded: ${error.message} Play can continue in memory. Use Settings to reset the save or retry saving.`;
  $('save-status').textContent = $('save-warning').textContent;
}
try { profile = loadProfile(storage); }
catch (error) { profile = newProfile(); storageEnabled = false; storageError(error); }
const profileStore = new ProfileStore(storage, navigator.locks, profile, storageEnabled);
async function changeProfile(change) {
  const { result, error, conflict } = await profileStore.update(change);
  profile = profileStore.profile;
  if (error) storageError(error);
  else {
    $('save-warning').hidden = true;
    $('save-status').textContent = conflict ? 'Saved, but a pending workshop purchase could not be applied because progress changed in another tab.' : 'Progress and settings are saved in this browser.';
    if (conflict) toast('A pending workshop purchase could not be applied after another tab changed progress.');
  }
  applySettings(); updateSettings();
  return result;
}
function gameOptions() {
  return { mapId: profile.settings.mapId, challengeId: profile.settings.challengeId, bonuses: campaignBonuses(profile) };
}
const game = new Game(gameOptions());
const renderer = new Renderer($('battle'), artwork, profile.settings);
const audio = new AudioMixer(profile.settings);
$('battle').setAttribute('aria-busy', 'false');
$('toast').textContent = 'Choose a defense. Claim a build site.';
let selectedType = 'needle', selectedSite = null, hoverSite = null, paused = false, speed = 1, elapsed = 0, lastTime = 0, toastUntil = 0, lastSignature = '';
const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
let reducedMotion = motionPreference.matches;
let pausedBeforeSettings = false, runResearch = 0, earnedThisRun = [], runGeneration = 0, pendingRun = Promise.resolve();
if (reducedMotion) renderer.settings = { ...profile.settings, reducedEffects: true };
motionPreference.addEventListener('change', event => {
  const matches = event.matches;
  reducedMotion = matches;
  renderer.settings = { ...profile.settings, reducedEffects: reducedMotion || profile.settings.reducedEffects };
  updateSettings();
});
let skins = {};
loadSkinArtwork().then(loaded => {
  skins = renderer.skins = loaded;
  updateSettings(); updateUI();
});
const types = Object.keys(TOWERS);
function toast(message) { $('toast').textContent = message; toastUntil = performance.now() + 4000; }
function choose(type) {
  if (['won', 'lost'].includes(game.phase)) return;
  selectedType = type; selectedSite = null;
  toast(`${TOWERS[type].name} selected. Choose an empty build site.`);
  updateUI();
}
for (const [index, [type, config]] of Object.entries(TOWERS).entries()) {
  const button = document.createElement('button');
  button.className = 'tower-card'; button.dataset.type = type;
  button.innerHTML = `<img class="tower-icon" src="${artwork[type].src}" alt=""><span><span class="tower-name">${config.name}</span><span class="tower-role">${config.role}</span></span><span class="tower-price">◆ ${config.cost}</span><span class="tower-shortcut">[ ${index + 1} ]</span>`;
  button.addEventListener('click', () => choose(type));
  $('tower-list').append(button);
}
for (const site of game.sites) {
  const button = document.createElement('button'); button.id = `site-${site.id}`;
  button.addEventListener('click', () => useSite(site.id));
  $('site-controls').append(button);
}
function useSite(id) {
  if (['won', 'lost'].includes(game.phase)) return;
  selectedSite = id;
  const tower = game.towers.find(t => t.siteId === id);
  if (tower) { selectedType = null; toast(`${TOWERS[tower.type].name} · level ${tower.level}. Upgrade or reclaim below.`); }
  else if (selectedType) {
    if (game.build(selectedType, id)) {
      toast(`${TOWERS[selectedType].name} online. Select another site to keep building.`);
      selectedSite = null;
    } else toast(`Need ${TOWERS[selectedType].cost - game.gold} more salvage for ${TOWERS[selectedType].name}.`);
  } else toast('Select a tower from outpost command first.');
  updateUI();
}
function siteAt(event) {
  const rect = $('battle').getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width * 1000, y = (event.clientY - rect.top) / rect.height * 680;
  return game.sites.find(s => Math.hypot(s.x - x, s.y - y) < 33)?.id ?? null;
}
$('battle').addEventListener('pointermove', event => { hoverSite = siteAt(event); });
$('battle').addEventListener('pointerleave', () => { hoverSite = null; });
$('battle').addEventListener('click', event => { const id = siteAt(event); if (id !== null) useSite(id); else { selectedSite = null; updateUI(); } });
$('start-wave').addEventListener('click', () => {
  if (game.startWave()) { paused = false; toast(`Wave ${game.wave} incoming: ${WAVES[game.wave - 1].name}.`); updateUI(); }
});
function togglePause() { if (game.phase === 'wave') { paused = !paused; updateUI(); } }
$('pause').addEventListener('click', togglePause);
$('speed').addEventListener('click', () => { speed = speed === 1 ? 2 : 1; updateUI(); });
function reset() {
  runGeneration++;
  game.reset(gameOptions()); selectedType = 'needle'; selectedSite = null; hoverSite = null; paused = false; speed = 1;
  runResearch = 0; earnedThisRun = []; elapsed = 0;
  lastTime = performance.now(); lastSignature = ''; toast('Fresh orders. Build your defense, then send the first wave.'); updateUI();
}
$('restart').addEventListener('click', async () => {
  if (game.wave > 0 && !['won', 'lost'].includes(game.phase) && !window.confirm('Restart this defense? Current progress will be lost.')) return;
  await pendingRun;
  reset();
});
$('play-again').addEventListener('click', async () => { await pendingRun; reset(); });
document.addEventListener('keydown', event => {
  if ($('settings-dialog').open) return;
  if (event.ctrlKey || event.metaKey || event.altKey || /INPUT|TEXTAREA|SELECT/.test(event.target.tagName)) return;
  if (types[Number(event.key) - 1]) { event.preventDefault(); choose(types[Number(event.key) - 1]); }
  else if (event.code === 'Space' && !['BUTTON', 'SUMMARY'].includes(event.target.tagName)) { event.preventDefault(); togglePause(); }
  else if (event.key === 'Escape') { selectedType = null; selectedSite = null; updateUI(); }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.phase === 'wave') {
    paused = true;
    if ($('settings-dialog').open) pausedBeforeSettings = true;
    updateUI();
  }
  audio.setHidden(document.hidden).catch(audioError);
  lastTime = performance.now();
});
function audioError(error) {
  console.error(error);
  toast(`Audio could not start: ${error.message}. Retry from Settings.`);
}
function applySettings() {
  audio.applySettings(profile.settings);
  renderer.settings = { ...profile.settings, reducedEffects: reducedMotion || profile.settings.reducedEffects };
}
function updateSettings() {
  const settings = profile.settings;
  for (const [id, key] of [['music-volume', 'music'], ['effects-volume', 'effects']]) $(id).value = Math.round(settings[key] * 100);
  $('music-value').textContent = `${Math.round(settings.music * 100)}%`;
  $('effects-value').textContent = `${Math.round(settings.effects * 100)}%`;
  for (const [id, key] of [['master-mute', 'mute'], ['music-mute', 'musicMute'], ['effects-mute', 'effectsMute'], ['reduced-effects', 'reducedEffects']]) $(id).checked = settings[key];
  $('reduced-effects').checked = reducedMotion || settings.reducedEffects;
  $('reduced-effects').disabled = reducedMotion;
  $('motion-preference').hidden = !reducedMotion;
  $('visual-style').value = settings.visual;
  $('visual-description').textContent = {
    painterly: 'Soft smoke, drifting spores and elemental trails blend into the illustrated forest.',
    tactical: 'Restrained particles, crisp trajectories and clean impact marks keep combat readable.',
    arcane: 'Bright arc cores, elaborate impact rings and orbiting particles emphasize magical spectacle.',
  }[settings.visual];
  $('tower-cosmetic').replaceChildren(...unlockedCosmetics(profile).map(id => new Option(COSMETICS[id].name, id)));
  $('tower-cosmetic').value = settings.cosmetic;
  const installed = Object.keys(skins[settings.cosmetic] || {}).length;
  $('cosmetic-description').textContent = settings.cosmetic === 'original' ? COSMETICS.original.description
    : installed === SKIN_TOWERS.length ? COSMETICS[settings.cosmetic].description
      : `${COSMETICS[settings.cosmetic].description} ${installed} of ${SKIN_TOWERS.length} models installed; the rest show the original model with an aura.`;
  $('research-balance').textContent = ` / ${profile.research} research`;
  const focusedUpgrade = $('workshop-list').contains(document.activeElement) ? document.activeElement.dataset.upgrade : null;
  $('workshop-list').innerHTML = Object.entries(UPGRADES).map(([id, upgrade]) => {
    const rank = profile.upgrades[id], cost = upgrade.cost + rank * 2;
    return `<div class="reward-row"><div><strong>${upgrade.name} / ${rank} of ${upgrade.max}</strong><p>${upgrade.description}</p></div><button class="small-button" data-upgrade="${id}" ${rank === upgrade.max || profile.research < cost ? 'disabled' : ''}>${rank === upgrade.max ? 'Max rank' : `Train / ${cost} research`}</button></div>`;
  }).join('');
  for (const button of $('workshop-list').querySelectorAll('button')) button.addEventListener('click', async () => {
    const id = button.dataset.upgrade, rank = profile.upgrades[id];
    if (await changeProfile(current => current.upgrades[id] === rank && buyUpgrade(current, id))) {
      toast('Workshop trained. Bonus applies to your next defense.');
      audio.play({ kind: 'upgrade' });
    } else toast('Workshop progress changed or research is insufficient. Review the current ranks and costs.');
  });
  if (focusedUpgrade) {
    const buttons = [...$('workshop-list').querySelectorAll('button')];
    const replacement = buttons.find(button => button.dataset.upgrade === focusedUpgrade && !button.disabled)
      || buttons.find(button => !button.disabled) || $('settings-close');
    replacement.focus({ preventScroll: true });
  }
  $('achievement-list').innerHTML = ACHIEVEMENTS.map(a => `<div class="achievement ${profile.achievements.includes(a.id) ? 'earned' : ''}"><strong>${profile.achievements.includes(a.id) ? 'Earned' : 'Locked'} / ${a.name}</strong><p>${a.description}</p><small>Reward: ${a.reward}</small></div>`).join('');
}
function intelligence() {
  if (['won', 'lost'].includes(game.phase)) {
    $('wave-intelligence').textContent = 'Defense ended. Research and achievement progress have been banked.';
    return;
  }
  const wave = game.phase === 'wave' ? WAVES[game.wave - 1] : WAVES[game.wave];
  if (!wave) { $('wave-intelligence').textContent = 'Defense complete. Bank your research in the workshop.'; return; }
  const counts = {};
  for (const type of wave.enemies) counts[type] = (counts[type] || 0) + 1;
  const advice = {
    bramble: 'Basic ground threat.', skitter: 'Fast: cover the final bends.',
    glider: 'Flying: use Needle, Cinder or Stormglass.',
    rustback: 'Armored: focus upgraded damage.',
    bulwark: 'Regenerating shield: maintain pressure.',
    mender: 'Heals allies: eliminate before packs gather.',
    husk: 'Splits into two fast creatures on defeat.',
    elder: 'Boss: summons 3 skitters at 65% HP after a 2s warning; moves 40% faster at 30% HP.',
  };
  $('wave-intelligence').innerHTML = Object.entries(counts).map(([type, count]) => `<p><strong>${count} ${ENEMIES[type].name}</strong><small>${advice[type]}</small></p>`).join('');
}
function campaignDescription() {
  $('campaign-description').textContent = `${MAPS[$('map-select').value].description} ${CHALLENGES[$('challenge-select').value].description} Selections apply when you begin a new defense.`;
}
function initSettings() {
  $('visual-style').replaceChildren(...Object.entries(EFFECT_STYLES).map(([id, name]) => new Option(name, id)));
  $('map-select').replaceChildren(...Object.entries(MAPS).map(([id, map]) => new Option(map.name, id)));
  $('challenge-select').replaceChildren(...Object.entries(CHALLENGES).map(([id, challenge]) => new Option(challenge.name, id)));
  $('map-select').value = profile.settings.mapId; $('challenge-select').value = profile.settings.challengeId;
  campaignDescription();
  for (const id of ['map-select', 'challenge-select']) $(id).addEventListener('change', campaignDescription);
  $('deploy').addEventListener('click', async () => {
    if ((game.wave > 0 || game.stats.built > 0) && !['won', 'lost'].includes(game.phase) && !window.confirm('Begin a new defense? Unfinished research and current defense will be lost.')) return;
    const mapId = $('map-select').value, challengeId = $('challenge-select').value;
    await changeProfile(current => { current.settings.mapId = mapId; current.settings.challengeId = challengeId; });
    reset();
  });
  $('settings-open').addEventListener('click', () => {
    pausedBeforeSettings = paused;
    paused = true; updateSettings(); updateUI();
    $('settings-dialog').showModal();
  });
  $('settings-close').addEventListener('click', () => $('settings-dialog').close());
  $('settings-dialog').addEventListener('close', () => {
    paused = pausedBeforeSettings || document.hidden;
    lastTime = performance.now(); updateUI();
  });
  for (const [id, key] of [['music-volume', 'music'], ['effects-volume', 'effects']]) $(id).addEventListener('input', () => {
    const value = Number($(id).value) / 100;
    changeProfile(current => { current.settings[key] = value; });
    $(key === 'music' ? 'music-value' : 'effects-value').textContent = `${$(id).value}%`;
  });
  for (const [id, key] of [['master-mute', 'mute'], ['music-mute', 'musicMute'], ['effects-mute', 'effectsMute'], ['reduced-effects', 'reducedEffects']]) $(id).addEventListener('change', () => {
    const value = $(id).checked;
    changeProfile(current => { current.settings[key] = value; });
  });
  for (const [id, key] of [['visual-style', 'visual'], ['tower-cosmetic', 'cosmetic']]) $(id).addEventListener('change', () => {
    const value = $(id).value;
    changeProfile(current => {
      if (key !== 'cosmetic' || unlockedCosmetics(current).includes(value)) current.settings[key] = value;
    });
  });
  const activate = () => audio.activate().catch(audioError);
  document.addEventListener('pointerdown', activate, { once: true });
  document.addEventListener('keydown', activate, { once: true });
  $('audio-enable').addEventListener('click', activate);
  $('retry-save').addEventListener('click', async () => {
    if (!profileStore.enabled) {
      if (!window.confirm('Replace the unreadable save with your current in-memory progress and settings?')) return;
      const { error, conflict } = await profileStore.replace();
      if (error) storageError(error);
      else {
        profile = profileStore.profile; applySettings(); updateSettings();
        $('save-warning').hidden = true;
        $('save-status').textContent = conflict ? 'Saved, but a pending workshop purchase could not be applied because progress changed in another tab.' : 'Progress and settings are saved in this browser.';
        if (conflict) toast('A pending workshop purchase could not be applied after another tab changed progress.');
      }
    } else await changeProfile(() => {});
  });
  $('reset-progress').addEventListener('click', async () => {
    if (!window.confirm('Erase all workshop ranks, achievements and settings, and restart the defense?')) return;
    const { error } = await profileStore.reset();
    if (error) { storageError(error); return; }
    profile = profileStore.profile; applySettings();
    $('save-warning').hidden = true; $('save-status').textContent = 'Progress and settings are saved in this browser.';
    $('map-select').value = 'briar'; $('challenge-select').value = 'standard';
    campaignDescription(); updateSettings(); reset();
    pausedBeforeSettings = false; paused = true;
  });
  updateSettings();
}
let selectionFocusSite = null;
function updateUI() {
  const ended = ['won', 'lost'].includes(game.phase);
  $('gold').textContent = game.gold; $('lives').textContent = game.lives; $('wave').textContent = game.wave;
  $('max-lives').textContent = game.maxLives;
  $('map-name').textContent = game.map.name.toUpperCase();
  $('battle').setAttribute('aria-label', `${game.map.name} battlefield. Select a tower, then click a build site. Use the numbered build site buttons below as a keyboard alternative.`);
  document.querySelector('.mission-tag>span').textContent = String(Object.keys(MAPS).indexOf(game.map.id) + 1).padStart(2, '0');
  document.querySelector('.mission-tag>div').innerHTML = `${game.map.name.toUpperCase()}<small>${game.challenge.name.toUpperCase()} / SIX WAVES</small>`;
  $('boss-status').hidden = !game.bossStatus;
  $('boss-status').textContent = game.bossStatus;
  intelligence();
  for (const button of document.querySelectorAll('.tower-card')) {
    button.classList.toggle('active', button.dataset.type === selectedType);
    button.setAttribute('aria-pressed', String(button.dataset.type === selectedType)); button.disabled = ended;
  }
  const tower = game.towers.find(t => t.siteId === selectedSite), config = tower ? TOWERS[tower.type] : TOWERS[selectedType];
  const focused = $('selection').contains(document.activeElement) ? document.activeElement : null;
  const focusKey = focused ? focused.id || focused.dataset.specialization : null;
  if (tower) {
    const stats = towerStats(tower);
    const specialization = config.specializations?.[tower.specialization];
    const statsMarkup = tower.type === 'lichen'
      ? `<span>${stats.damage.toFixed(1)} DPS</span><span>ZONE ${stats.zoneRadius}</span>`
      : tower.type === 'beacon'
        ? `<span>+${Math.round(stats.rateBoost * 100)}% RATE</span><span>REACH ${stats.supportRadius}</span>`
        : tower.type === 'stormglass'
          ? `<span>DMG ${Math.round(stats.damage)}</span><span>CHAIN ${stats.chain}</span><span>RATE ${(1 / stats.interval).toFixed(1)}/s</span>`
          : tower.type === 'cinder' || tower.type === 'wisp'
            ? `<span>DMG ${Math.round(stats.damage)}</span><span>AREA ${Math.round(stats.splash)}</span><span>RATE ${(1 / stats.interval).toFixed(1)}/s</span>`
          : `<span>DMG ${Math.round(stats.damage)}</span><span>RANGE ${stats.range}</span><span>RATE ${(1 / stats.interval).toFixed(1)}/s</span>`;
    const specializationMarkup = tower.level === 2
      ? `<p class="specialization-prompt">CHOOSE A FINAL DOCTRINE · ◆ ${upgradeCost(tower)}</p><div class="specialization-options">${Object.entries(config.specializations).map(([id, path]) => `<button class="specialization-option" data-specialization="${id}" ${ended || game.gold < upgradeCost(tower) ? 'disabled' : ''}><img src="${artwork[path.artwork].src}" alt=""><span><strong>${path.name}</strong><small>${path.description}</small></span></button>`).join('')}</div>`
      : specialization
        ? `<p class="specialization-selected">${specialization.name} · ${specialization.description}</p>`
        : '';
    $('selection').innerHTML = `<div class="selection-current"><img class="selection-portrait" src="${towerArtwork(artwork, tower, skins[profile.settings.cosmetic]).src}" alt=""><div><p class="selection-heading">${config.name.toUpperCase()} · SITE ${String(tower.siteId + 1).padStart(2, '0')} · LV ${tower.level}${specialization ? ` · ${specialization.name.toUpperCase()}` : ''}</p><div class="selection-stats">${statsMarkup}</div></div></div>${specializationMarkup}<div class="selection-actions">${tower.level === 1 ? `<button class="small-button" id="upgrade" ${ended || game.gold < upgradeCost(tower) ? 'disabled' : ''}>Upgrade · ◆ ${upgradeCost(tower)}</button>` : ''}<button class="small-button sell-button" id="sell" ${ended ? 'disabled' : ''}>Reclaim · ◆ ${Math.floor(tower.spent * .7)}</button></div>`;
    $('upgrade')?.addEventListener('click', () => { if (game.upgrade(tower.siteId)) toast(`${config.name} upgraded to level ${tower.level}. Choose a final doctrine.`); updateUI(); });
    $('sell').addEventListener('click', () => { game.sell(tower.siteId); selectedSite = null; toast('Tower reclaimed. Site available.'); updateUI(); });
    for (const button of document.querySelectorAll('.specialization-option')) {
      button.addEventListener('click', () => {
        const path = config.specializations[button.dataset.specialization];
        if (game.upgrade(tower.siteId, button.dataset.specialization)) toast(`${config.name} becomes ${path.name}.`);
        updateUI();
      });
    }
    // Status refreshes replace the panel markup; keep keyboard focus on the equivalent control.
    if (focusKey && tower.siteId === selectionFocusSite) {
      const controls = [...$('selection').querySelectorAll('button')];
      const replacement = controls.find(button => (button.id || button.dataset.specialization) === focusKey && !button.disabled)
        || controls.find(button => !button.disabled);
      replacement?.focus({ preventScroll: true });
    }
    selectionFocusSite = tower.siteId;
  } else {
    selectionFocusSite = null;
    $('selection').innerHTML = `<p class="selection-heading">${config ? `${config.name.toUpperCase()} / FIELD NOTES` : 'TACTICAL NOTES'}</p><p class="selection-description">${config ? config.description : 'Select an installed tower to upgrade it, or combine different defenses around the bends.'}</p>`;
  }
  const next = WAVES[game.wave];
  $('wave-label').textContent = game.phase === 'wave' ? WAVES[game.wave - 1].name.toUpperCase() : ended ? 'DEFENSE CONCLUDED' : next.name.toUpperCase();
  $('enemy-count').textContent = game.phase === 'wave' ? `${game.enemies.length + game.queue.length} REMAINING` : ended ? `${game.kills} DEFEATED` : `${next.enemies.length} HOSTILES`;
  $('start-wave').disabled = game.phase !== 'build';
  $('start-wave').innerHTML = game.phase === 'wave' ? 'Defenses engaged <span>◈</span>' : ended ? 'Defense concluded <span>⚑</span>' : `${game.wave ? `Send wave ${game.wave + 1}` : 'Send first wave'} <span>→</span>`;
  $('wave-hint').textContent = game.phase === 'wave' ? 'Build and upgrade while your defenses hold.' : ended ? 'Every frontier begins with a little fire.' : game.wave ? 'Wave cleared. Reinvest your salvage, then continue.' : 'Build first. They will wait for your signal.';
  $('pause').disabled = game.phase !== 'wave'; $('pause').textContent = paused ? '▶' : 'Ⅱ'; $('pause').setAttribute('aria-label', paused ? 'Resume game' : 'Pause game');
  $('pause').title = paused ? 'Resume (Space)' : 'Pause (Space)'; $('speed').textContent = `${speed}×`;
  $('field-status').textContent = ended ? (game.phase === 'won' ? 'THE HEARTH ENDURES' : 'OUTPOST LOST') : paused ? 'DEFENSE PAUSED' : game.phase === 'wave' ? 'HOSTILES INBOUND' : 'SCOUTING PHASE';
  for (const site of game.sites) {
    const t = game.towers.find(t => t.siteId === site.id), button = $(`site-${site.id}`);
    button.textContent = `${String(site.id + 1).padStart(2, '0')} · ${t ? `${TOWERS[t.type].name} L${t.level}` : 'Empty'}`;
    button.disabled = ended;
  }
  const endScreenAppearing = ended && $('end-screen').hidden;
  $('end-screen').hidden = !ended;
  if (ended) {
    const won = game.phase === 'won';
    $('end-kicker').textContent = won ? 'SIX WAVES. ONE UNBROKEN LIGHT.' : 'THE FRONTIER FALLS SILENT';
    $('end-symbol').textContent = won ? '✦' : '◇';
    $('end-title').textContent = won ? 'The hollow holds.' : 'The light went out.';
    $('end-description').textContent = (won ? `${game.lives} integrity remains. ${game.kills} creatures turned back.` : `You held through ${game.wave} of 6 waves.`) + ` Banked ${runResearch} research.${earnedThisRun.length ? ` Achievements: ${earnedThisRun.map(a => a.name).join(', ')}.` : ''}`;
    if (endScreenAppearing && !$('settings-dialog').open) $('play-again').focus({ preventScroll: true });
  }
}
function frame(now) {
  const dt = lastTime ? Math.max(0, Math.min((now - lastTime) / 1000, .1)) : 0; lastTime = now;
  if (!reducedMotion && !paused) elapsed += dt;
  if (!paused) {
    const steps = Math.max(1, Math.ceil(dt * speed / .025));
    for (let i = 0; i < steps; i++) game.update(dt * speed / steps);
  }
  const events = game.drainEvents();
  for (const event of events) {
    audio.play(event);
    if (event.kind === 'wave-clear') toast(`Wave ${game.wave} held. +${event.reward} salvage. Reinforce before the next wave.`);
  }
  if (['won', 'lost'].includes(game.phase) && !game.progressRecorded) {
    game.progressRecorded = true;
    const generation = runGeneration;
    const finished = { phase: game.phase, stats: { ...game.stats }, challenge: game.challenge, challengeId: game.challengeId, map: game.map };
    pendingRun = changeProfile(current => {
      const previousResearch = current.research;
      const earned = recordRun(current, { ...finished, progressRecorded: false });
      return { earned, research: current.research - previousResearch };
    }).then(({ earned, research }) => {
      if (generation !== runGeneration) return;
      earnedThisRun = earned; runResearch = research; updateUI();
      if (earned.length) audio.play({ kind: 'achievement' });
    });
  }
  audio.setState(game.phase === 'wave' && game.enemies.some(e => e.type === 'elder' && e.hp > 0) ? 'boss' : game.phase, paused);
  const signature = `${game.gold}/${game.lives}/${game.wave}/${game.phase}/${game.enemies.length}/${game.queue.length}/${game.bossStatus}`;
  if (signature !== lastSignature) { updateUI(); lastSignature = signature; }
  if (now > toastUntil && game.phase === 'wave') $('toast').textContent = paused ? 'Paused. Your next move can wait.' : 'Hold the route. Build and upgrade at any time.';
  renderer.render(game, selectedType, selectedSite, hoverSite, elapsed, paused);
  requestAnimationFrame(frame);
}
initSettings();
updateUI();
renderer.render(game, selectedType, selectedSite, hoverSite, elapsed, paused);
requestAnimationFrame(frame);
