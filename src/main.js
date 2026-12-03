import { Game, SITES, TOWERS, WAVES, upgradeCost, towerStats } from './game.js';
import { Renderer } from './render.js';
import { loadArtwork, towerArtwork } from './artwork.js';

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
const game = new Game();
const renderer = new Renderer($('battle'), artwork);
$('battle').setAttribute('aria-busy', 'false');
$('toast').textContent = 'Choose a defense. Claim a build site.';
let selectedType = 'needle', selectedSite = null, hoverSite = null, paused = false, speed = 1, elapsed = 0, lastTime = 0, toastUntil = 0, lastSignature = '';
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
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
for (const site of SITES) {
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
  return SITES.find(s => Math.hypot(s.x - x, s.y - y) < 33)?.id ?? null;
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
  game.reset(); selectedType = 'needle'; selectedSite = null; hoverSite = null; paused = false; speed = 1;
  lastTime = performance.now(); lastSignature = ''; toast('Fresh orders. Build your defense, then send the first wave.'); updateUI();
}
$('restart').addEventListener('click', () => {
  if (game.wave > 0 && !['won', 'lost'].includes(game.phase) && !window.confirm('Restart this defense? Current progress will be lost.')) return;
  reset();
});
$('play-again').addEventListener('click', reset);
document.addEventListener('keydown', event => {
  if (event.ctrlKey || event.metaKey || event.altKey || /INPUT|TEXTAREA|SELECT/.test(event.target.tagName)) return;
  if (types[Number(event.key) - 1]) { event.preventDefault(); choose(types[Number(event.key) - 1]); }
  else if (event.code === 'Space' && !['BUTTON', 'SUMMARY'].includes(event.target.tagName)) { event.preventDefault(); togglePause(); }
  else if (event.key === 'Escape') { selectedType = null; selectedSite = null; updateUI(); }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.phase === 'wave') { paused = true; updateUI(); }
  lastTime = performance.now();
});
function updateUI() {
  const ended = ['won', 'lost'].includes(game.phase);
  $('gold').textContent = game.gold; $('lives').textContent = game.lives; $('wave').textContent = game.wave;
  for (const button of document.querySelectorAll('.tower-card')) {
    button.classList.toggle('active', button.dataset.type === selectedType);
    button.setAttribute('aria-pressed', String(button.dataset.type === selectedType)); button.disabled = ended;
  }
  const tower = game.towers.find(t => t.siteId === selectedSite), config = tower ? TOWERS[tower.type] : TOWERS[selectedType];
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
    $('selection').innerHTML = `<div class="selection-current"><img class="selection-portrait" src="${towerArtwork(artwork, tower).src}" alt=""><div><p class="selection-heading">${config.name.toUpperCase()} · SITE ${String(tower.siteId + 1).padStart(2, '0')} · LV ${tower.level}${specialization ? ` · ${specialization.name.toUpperCase()}` : ''}</p><div class="selection-stats">${statsMarkup}</div></div></div>${specializationMarkup}<div class="selection-actions">${tower.level === 1 ? `<button class="small-button" id="upgrade" ${ended || game.gold < upgradeCost(tower) ? 'disabled' : ''}>Upgrade · ◆ ${upgradeCost(tower)}</button>` : ''}<button class="small-button sell-button" id="sell" ${ended ? 'disabled' : ''}>Reclaim · ◆ ${Math.floor(tower.spent * .7)}</button></div>`;
    $('upgrade')?.addEventListener('click', () => { if (game.upgrade(tower.siteId)) toast(`${config.name} upgraded to level ${tower.level}. Choose a final doctrine.`); updateUI(); });
    $('sell').addEventListener('click', () => { game.sell(tower.siteId); selectedSite = null; toast('Tower reclaimed. Site available.'); updateUI(); });
    for (const button of document.querySelectorAll('.specialization-option')) {
      button.addEventListener('click', () => {
        const path = config.specializations[button.dataset.specialization];
        if (game.upgrade(tower.siteId, button.dataset.specialization)) toast(`${config.name} becomes ${path.name}.`);
        updateUI();
      });
    }
  } else {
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
  for (const site of SITES) {
    const t = game.towers.find(t => t.siteId === site.id), button = $(`site-${site.id}`);
    button.textContent = `${String(site.id + 1).padStart(2, '0')} · ${t ? `${TOWERS[t.type].name} L${t.level}` : 'Empty'}`;
    button.disabled = ended;
  }
  $('end-screen').hidden = !ended;
  if (ended) {
    const won = game.phase === 'won';
    $('end-kicker').textContent = won ? 'SIX WAVES. ONE UNBROKEN LIGHT.' : 'THE FRONTIER FALLS SILENT';
    $('end-symbol').textContent = won ? '✦' : '◇';
    $('end-title').textContent = won ? 'The hollow holds.' : 'The light went out.';
    $('end-description').textContent = won ? `${game.lives} integrity remains. ${game.kills} creatures turned back. Tonight, the hearth still burns.` : `You held through ${game.wave} of 6 waves. Rebuild, cover the bends, and let the forest try again.`;
    if (document.activeElement !== $('play-again')) $('play-again').focus({ preventScroll: true });
  }
}
function frame(now) {
  const dt = lastTime ? Math.max(0, Math.min((now - lastTime) / 1000, .1)) : 0; lastTime = now;
  if (!reducedMotion && !paused) elapsed += dt;
  const previousPhase = game.phase;
  if (!paused) {
    const steps = Math.max(1, Math.ceil(dt * speed / .025));
    for (let i = 0; i < steps; i++) game.update(dt * speed / steps);
  }
  if (previousPhase === 'wave' && game.phase === 'build') toast(`Wave ${game.wave} held. +${45 + game.wave * 10} salvage. Reinforce before the next wave.`);
  const signature = `${game.gold}/${game.lives}/${game.wave}/${game.phase}/${game.enemies.length}/${game.queue.length}`;
  if (signature !== lastSignature) { updateUI(); lastSignature = signature; }
  if (now > toastUntil && game.phase === 'wave') $('toast').textContent = paused ? 'Paused. Your next move can wait.' : 'Hold the route. Build and upgrade at any time.';
  renderer.render(game, selectedType, selectedSite, hoverSite, elapsed, paused);
  requestAnimationFrame(frame);
}
updateUI();
renderer.render(game, selectedType, selectedSite, hoverSite, elapsed, paused);
requestAnimationFrame(frame);
