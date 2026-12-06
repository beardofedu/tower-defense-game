import { WIDTH, HEIGHT, ROUTE, TOWERS, ENEMIES, towerStats, pointOnPath } from './game.js';
import { towerArtwork } from './artwork.js';
import { MAPS, pointOnMap } from './maps.js';

function randomSource(seed) {
  return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
}

function ellipse(ctx, x, y, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function route(ctx, points = ROUTE) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
}

function drawSprite(ctx, image, x, y, height, anchor = 0.5) {
  const width = height * image.naturalWidth / image.naturalHeight;
  ctx.drawImage(image, x - width / 2, y - height * anchor, width, height);
}

function drawTower(ctx, tower, artwork, skinModels) {
  const color = TOWERS[tower.type].color;
  const height = (tower.type === 'cinder' ? 77 : 87) * (1 + (tower.level - 1) * 0.05);
  ctx.save();
  ctx.translate(tower.x, tower.y);
  ellipse(ctx, 3, 5, 28, 14, '#0b171b70');
  drawSprite(ctx, towerArtwork(artwork, tower, skinModels), 0, 0, height, 0.76);
  if (tower.specialization) {
    const branchIndex = Object.keys(TOWERS[tower.type].specializations).indexOf(tower.specialization);
    ctx.fillStyle = '#17231ee8';
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(20, -height * 0.58, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f2e7c2';
    ctx.font = '600 8px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(branchIndex === 0 ? 'A' : 'B', 20, -height * 0.58);
    ctx.textBaseline = 'alphabetic';
  }

  if (tower.flash > 0) {
    const flashHeight = tower.type === 'needle' ? 0.72 : tower.type === 'cinder' ? 0.55 : 0.4;
    ctx.globalAlpha *= tower.flash;
    ctx.shadowColor = color;
    ctx.shadowBlur = 12;
    ellipse(ctx, 0, -height * flashHeight, 4, 4, color);
    ctx.shadowBlur = 0;
  }
  ctx.restore();
  for (let i = 0; i < tower.level; i++) {
    ellipse(ctx, tower.x + (i - (tower.level - 1) / 2) * 7, tower.y + 22, 2, 2, '#f4d296');
  }
}

export class Renderer {
  constructor(canvas, artwork, settings = {}) {
    this.canvas = canvas;
    this.artwork = artwork;
    this.settings = settings;
    this.map = MAPS.briar;
    this.ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = WIDTH * dpr;
    canvas.height = HEIGHT * dpr;
    this.ctx.scale(dpr, dpr);
    this.ctx.imageSmoothingQuality = 'high';
    this.background = document.createElement('canvas');
    this.background.width = WIDTH * dpr;
    this.background.height = HEIGHT * dpr;
    const ctx = this.background.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.imageSmoothingQuality = 'high';
    this.createTerrain(ctx);
  }

  createTerrain(ctx) {
    const points = this.map.route;
    const rand = randomSource(7193);
    ctx.drawImage(this.artwork.terrain, 0, 0, WIDTH, HEIGHT);
    ctx.fillStyle = this.map.tint;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    // The road uses the simulation's exact curve, textured with the generated trail surface.
    for (const [width, color] of [[66, '#1f1a0e1c'], [58, '#2d26152e']]) {
      ctx.lineWidth = width;
      ctx.strokeStyle = color;
      route(ctx, points);
      ctx.stroke();
    }
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    const layer = document.createElement('canvas');
    layer.width = WIDTH * scale;
    layer.height = HEIGHT * scale;
    const road = layer.getContext('2d');
    road.scale(scale, scale);
    road.lineJoin = road.lineCap = 'round';
    road.strokeStyle = '#fff';
    // Feather the trail edge so it settles into the grass instead of reading as a flat stroke.
    for (const [width, alpha] of [[52, 0.25], [49, 0.5], [46, 0.8], [43, 1]]) {
      road.globalAlpha = alpha;
      road.lineWidth = width;
      route(road, points);
      road.stroke();
    }
    road.globalAlpha = 1;
    road.globalCompositeOperation = 'source-in';
    road.fillStyle = road.createPattern(this.artwork.trail, 'repeat');
    road.save();
    road.scale(0.42, 0.42);
    road.fillRect(0, 0, WIDTH / 0.42, HEIGHT / 0.42);
    road.restore();
    road.globalCompositeOperation = 'source-atop';
    road.lineWidth = 50;
    road.strokeStyle = '#3a2f1a38';
    route(road, points);
    road.stroke();
    road.lineWidth = 22;
    road.strokeStyle = '#f3dfae14';
    route(road, points);
    road.stroke();
    ctx.drawImage(layer, 0, 0, WIDTH, HEIGHT);
    // Scatter a few edge stones so the trail border feels worn into the meadow.
    for (let i = 0; i < points.length; i++) {
      if (rand() < 0.62) continue;
      const [x, y] = points[i];
      const next = points[Math.min(i + 1, points.length - 1)];
      const angle = Math.atan2(next[1] - y, next[0] - x) + Math.PI / 2;
      const offset = (rand() < 0.5 ? -1 : 1) * (19 + rand() * 7);
      const sx = x + Math.cos(angle) * offset + (rand() - 0.5) * 6, sy = y + Math.sin(angle) * offset + (rand() - 0.5) * 6;
      const r = 1.3 + rand() * 2.8, tilt = rand() * Math.PI;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(tilt);
      ellipse(ctx, 0.9, 1.1, r, r * 0.65, '#1b1a1150');
      ellipse(ctx, 0, 0, r, r * 0.65, ['#7d7864', '#938b72', '#6e6a58'][Math.floor(rand() * 3)]);
      ellipse(ctx, -r * 0.25, -r * 0.2, r * 0.45, r * 0.25, '#c9c1a440');
      ctx.restore();
    }

    // Grounding shadows and UI overlays remain vector-sharp at every resolution.
    ellipse(ctx, 499, 638, 67, 22, '#11201675');
    drawSprite(ctx, this.artwork.hearth, 495, 657, 126, 1);
    ctx.font = '600 8px sans-serif';
    ctx.textAlign = 'center';
    ctx.letterSpacing = '2px';
    ctx.fillStyle = '#f2deaa';
    ctx.shadowColor = '#10251c';
    ctx.shadowBlur = 5;
    ctx.fillText('THE HEARTH', 495, 674);
    ctx.shadowBlur = 0;
    ctx.letterSpacing = '0px';
    const vignette = ctx.createRadialGradient(500, 340, 250, 500, 340, 630);
    vignette.addColorStop(0, '#0c1c1300');
    vignette.addColorStop(1, '#0b1c1755');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }

  render(game, selectedType, selectedSite, hoverSite, elapsed, paused) {
    const ctx = this.ctx;
    if (this.map !== game.map) {
      this.map = game.map;
      if (this.canvas) {
        const background = this.background.getContext('2d');
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        background.clearRect(0, 0, WIDTH, HEIGHT);
        background.setTransform(dpr, 0, 0, dpr, 0, 0);
        this.createTerrain(background);
      }
    }
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    ctx.drawImage(this.background, 0, 0, WIDTH, HEIGHT);
    const selectedTower = game.towers.find(t => t.siteId === selectedSite);
    const rangeSite = selectedTower || (selectedType && game.sites.find(s => s.id === (hoverSite ?? selectedSite)));
    if (rangeSite) {
      const stats = selectedTower ? towerStats(selectedTower) : TOWERS[selectedType];
      const range = stats.zoneRadius || stats.supportRadius || stats.range;
      ctx.beginPath();
      ctx.arc(rangeSite.x, rangeSite.y, range, 0, Math.PI * 2);
      ctx.fillStyle = '#a8e3cc10';
      ctx.fill();
      ctx.strokeStyle = '#d7efcd99';
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 6]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    for (const tower of game.towers) {
      if (!['lichen', 'beacon'].includes(tower.type)) continue;
      const stats = towerStats(tower);
      const radius = tower.type === 'lichen' ? stats.zoneRadius : stats.supportRadius;
      ctx.beginPath();
      ctx.arc(tower.x, tower.y, radius, 0, Math.PI * 2);
      ctx.globalAlpha = tower.type === 'lichen' ? 0.12 : 0.045;
      ctx.fillStyle = TOWERS[tower.type].color;
      ctx.fill();
      ctx.globalAlpha = tower.type === 'lichen' ? 0.55 : 0.35;
      ctx.strokeStyle = TOWERS[tower.type].color;
      ctx.lineWidth = tower.type === 'lichen' ? 1.5 : 1;
      if (tower.type === 'beacon') ctx.setLineDash([4, 7]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
      this.drawField(ctx, tower, stats, game, elapsed);
    }
    for (const site of game.sites) {
      if (game.towers.some(t => t.siteId === site.id)) continue;
      const active = hoverSite === site.id || selectedSite === site.id;
      ctx.save();
      ellipse(ctx, site.x + 2, site.y + 5, 29, 15, '#17251d66');
      if (active) {
        ctx.shadowColor = '#f2ce89';
        ctx.shadowBlur = 10;
      }
      const foundationHeight = 62 * this.artwork.foundation.naturalHeight / this.artwork.foundation.naturalWidth;
      drawSprite(ctx, this.artwork.foundation, site.x, site.y - 2, foundationHeight);
      ctx.shadowBlur = 0;
      if (active) {
        ctx.beginPath();
        ctx.ellipse(site.x, site.y - 2, 31, 18, 0, 0, Math.PI * 2);
        ctx.strokeStyle = '#f2ce89cc';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      if (active && selectedType) {
        ctx.globalAlpha = 0.65;
        drawTower(ctx, { ...site, type: selectedType, level: 1 }, this.artwork, this.skinModels());
      }
      ctx.restore();
    }
    for (let i = 1; i <= 8; i++) {
      const distance = game.map.length * i / 9;
      const { x, y } = game.pointOnPath(distance), ahead = game.pointOnPath(distance + 1);
      const angle = Math.atan2(ahead.y - y, ahead.x - x);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.strokeStyle = '#725e3677';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-4, -4); ctx.lineTo(1, 0); ctx.lineTo(-4, 4);
      ctx.stroke();
      ctx.restore();
    }
    const entities = [
      ...game.towers.map(t => ({ ...t, kind: 'tower' })),
      ...game.enemies.map(e => ({ ...e, kind: 'enemy' })),
    ].sort((a, b) => a.y - b.y);
    for (const entity of entities) {
      if (entity.kind === 'tower') {
        if (entity.siteId === selectedSite) {
          ctx.strokeStyle = '#ffdda0';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(entity.x, entity.y + 3, 33, 25, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        drawTower(ctx, entity, this.artwork, this.skinModels());
        this.drawCosmetic(ctx, entity, elapsed);
      } else this.drawEnemy(ctx, entity, elapsed);
    }
    for (const p of game.projectiles) this.drawProjectile(ctx, p);
    for (const effect of game.effects) {
      const progress = 1 - effect.life / effect.maxLife;
      ctx.globalAlpha = 1 - progress;
      if (effect.kind === 'chain' || effect.kind === 'strike') {
        const dx = effect.targetX - effect.x, dy = effect.targetY - effect.y;
        const length = Math.hypot(dx, dy) || 1, nx = -dy / length, ny = dx / length;
        ctx.strokeStyle = effect.color;
        ctx.lineWidth = this.settings?.visual === 'arcane' ? 4 : 2;
        ctx.shadowColor = effect.color;
        ctx.shadowBlur = this.settings?.reducedEffects || this.settings?.visual === 'tactical' ? 0 : 9;
        ctx.beginPath();
        ctx.moveTo(effect.x, effect.y);
        const segments = this.settings?.visual === 'tactical' ? 2 : 7;
        for (let i = 1; i < segments; i++) {
          const offset = (i % 2 ? 1 : -1) * 7 * (1 - progress);
          ctx.lineTo(effect.x + dx * i / segments + nx * offset, effect.y + dy * i / segments + ny * offset);
        }
        ctx.lineTo(effect.targetX, effect.targetY);
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.globalAlpha = 1;
        continue;
      }
      if (effect.towerType || effect.kind === 'warning') {
        this.drawImpact(ctx, effect, progress);
        ctx.globalAlpha = 1;
        continue;
      }
      ctx.strokeStyle = effect.color;
      ctx.lineWidth = effect.kind === 'burst' ? 2 : 3;
      ctx.beginPath();
      ctx.arc(effect.x, effect.y, Math.max(1, effect.radius * progress), 0, Math.PI * 2);
      ctx.stroke();
      if (effect.kind === 'burst') {
        for (let i = 0; i < 6; i++) {
          const angle = i * Math.PI / 3;
          ellipse(ctx, effect.x + Math.cos(angle) * progress * 24, effect.y + Math.sin(angle) * progress * 24, 2, 2, effect.color);
        }
      }
      ctx.globalAlpha = 1;
    }
    for (let i = 0; i < (this.settings?.reducedEffects ? 0 : 14); i++) {
      const x = (i * 173 + elapsed * 5) % WIDTH;
      const y = (i * 97 + Math.sin(elapsed * 0.3 + i) * 20) % HEIGHT;
      ellipse(ctx, x, y, 1.3, 0.7, '#f2cd7a77');
    }
    if (paused) {
      ctx.fillStyle = '#11221b99';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      ctx.fillStyle = '#eee1b9';
      ctx.font = '500 33px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('DEFENSE PAUSED', 500, 330);
      ctx.font = '13px sans-serif';
      ctx.fillText('Press Space or the pause button to resume', 500, 360);
    }
  }

  drawProjectile(ctx, p) {
    const style = this.settings?.visual || 'painterly';
    const reduced = this.settings?.reducedEffects;
    const angle = Math.atan2(p.target.y - p.y, p.target.x - p.x);
    const progress = Math.min(1, (p.age || 0) * p.speed / (p.travelDistance || 1));
    const lift = p.type === 'cinder' ? Math.sin(progress * Math.PI) * 45 : 0;
    const x = p.x, y = p.y - lift;
    ctx.save();
    ctx.shadowColor = p.color;
    ctx.shadowBlur = style === 'tactical' || reduced ? 0 : style === 'arcane' ? 16 : 8;
    ctx.strokeStyle = p.color;
    ctx.fillStyle = p.color;
    if (p.type === 'needle') {
      const length = p.specialization === 'deadeye' ? 27 : 17;
      ctx.lineWidth = p.specialization === 'deadeye' ? 3 : 2;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - Math.cos(angle) * length, y - Math.sin(angle) * length); ctx.stroke();
    } else if (p.type === 'stormglass') {
      ctx.lineWidth = style === 'arcane' ? 3 : 1.8;
      ctx.beginPath(); ctx.moveTo(x - 15 * Math.cos(angle), y - 15 * Math.sin(angle));
      ctx.lineTo(x - 7 * Math.cos(angle) + 4, y - 7 * Math.sin(angle) - 4); ctx.lineTo(x, y); ctx.stroke();
    } else {
      ellipse(ctx, x, y, p.type === 'cinder' ? 6 : 4, p.type === 'cinder' ? 6 : 4, p.color);
    }
    ellipse(ctx, x, y, 1.8, 1.8, '#fff5dc');
    if (!reduced && style !== 'tactical') {
      const count = style === 'arcane' ? 9 : 5;
      for (let i = 1; i <= count; i++) {
        ctx.globalAlpha = (1 - i / (count + 1)) * 0.45;
        const drift = p.type === 'wisp' ? Math.sin((p.age || 0) * 9 + i) * 7 : 0;
        const radius = p.type === 'cinder' ? 2 + i * 0.55 : 1.7;
        ellipse(ctx, x - Math.cos(angle) * i * 4 + drift, y - Math.sin(angle) * i * 4 + i * (p.type === 'cinder' ? 1.5 : 0), radius, radius, p.type === 'cinder' && i > 3 ? '#716a5c' : p.color);
      }
      if (style === 'arcane') {
        ctx.globalAlpha = 0.65;
        ctx.beginPath(); ctx.arc(x, y, p.type === 'cinder' ? 11 : 8, 0, Math.PI * 2); ctx.stroke();
      }
    }
    ctx.restore();
  }

  drawImpact(ctx, effect, progress) {
    const style = this.settings?.visual || 'painterly', reduced = this.settings?.reducedEffects;
    const radius = Math.max(1, effect.radius * progress);
    ctx.save();
    ctx.strokeStyle = effect.color; ctx.fillStyle = effect.color;
    ctx.lineWidth = style === 'tactical' ? 1.5 : 2;
    ctx.beginPath(); ctx.arc(effect.x, effect.y, radius, 0, Math.PI * 2); ctx.stroke();
    if (effect.kind === 'warning') {
      ctx.globalAlpha = 0.1;
      ctx.beginPath(); ctx.arc(effect.x, effect.y, effect.radius, 0, Math.PI * 2); ctx.fill();
    } else if (!reduced) {
      const count = style === 'tactical' ? 4 : style === 'arcane' ? 20 : 12;
      for (let i = 0; i < count; i++) {
        const angle = i * Math.PI * 2 / count + Math.sin(i * 7) * 0.25;
        const reach = radius * (0.55 + (i % 4) * 0.12);
        const x = effect.x + Math.cos(angle) * reach, y = effect.y + Math.sin(angle) * reach;
        if (style === 'tactical' || effect.towerType === 'needle' || effect.towerType === 'stormglass') {
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(angle) * 5, y + Math.sin(angle) * 5); ctx.stroke();
        } else {
          ctx.globalAlpha = (1 - progress) * 0.24;
          const size = effect.towerType === 'cinder' ? 6 + progress * 8 : 3 + progress * 5;
          ellipse(ctx, x, y - (effect.towerType === 'cinder' ? progress * 12 : 0), size, size, effect.color);
        }
      }
      if (style === 'arcane') {
        ctx.globalAlpha = (1 - progress) * 0.55;
        ctx.beginPath(); ctx.arc(effect.x, effect.y, radius * 0.7, 0, Math.PI * 2); ctx.stroke();
        for (let i = 0; i < 6; i++) {
          const angle = i * Math.PI / 3;
          ctx.beginPath();
          ctx.moveTo(effect.x + Math.cos(angle) * radius * 0.8, effect.y + Math.sin(angle) * radius * 0.8);
          ctx.lineTo(effect.x + Math.cos(angle) * radius, effect.y + Math.sin(angle) * radius);
          ctx.stroke();
        }
      }
      if (effect.towerType === 'cinder' && style === 'painterly') {
        ctx.globalAlpha = (1 - progress) * 0.16;
        ellipse(ctx, effect.x, effect.y, radius * 0.8, radius * 0.45, '#392a21');
      }
    }
    ctx.restore();
  }

  drawField(ctx, tower, stats, game, time) {
    if (this.settings?.reducedEffects) return;
    const style = this.settings?.visual || 'painterly';
    ctx.save();
    ctx.strokeStyle = TOWERS[tower.type].color; ctx.lineWidth = 1;
    if (tower.type === 'lichen') {
      const count = style === 'tactical' ? 5 : style === 'arcane' ? 24 : 14;
      for (let i = 0; i < count; i++) {
        const angle = i * 2.4 + time * 0.15, reach = stats.zoneRadius * Math.sqrt((i + 0.5) / count);
        ctx.globalAlpha = 0.25;
        ellipse(ctx, tower.x + Math.cos(angle) * reach, tower.y + Math.sin(angle) * reach, style === 'painterly' ? 3 : 1.5, style === 'painterly' ? 2 : 1.5, TOWERS.lichen.color);
      }
    } else {
      ctx.globalAlpha = 0.18;
      for (const ally of game.towers) {
        if (!ally.supportBoost || ally.type === 'beacon' || Math.hypot(ally.x - tower.x, ally.y - tower.y) > stats.supportRadius) continue;
        ctx.beginPath(); ctx.moveTo(tower.x, tower.y - 25); ctx.lineTo(ally.x, ally.y - 15); ctx.stroke();
        ellipse(ctx, ally.x, ally.y - 15, 5, 5, TOWERS.beacon.color);
      }
      if (style !== 'tactical') {
        ctx.beginPath(); ctx.arc(tower.x, tower.y, stats.supportRadius * ((time * 0.25) % 1), 0, Math.PI * 2); ctx.stroke();
      }
    }
    ctx.restore();
  }

  skinModels() {
    return this.skins?.[this.settings?.cosmetic];
  }

  drawCosmetic(ctx, tower, time) {
    const cosmetic = this.settings?.cosmetic;
    if (!cosmetic || cosmetic === 'original' || this.skinModels()?.[tower.type]) return;
    ctx.save();
    ctx.strokeStyle = cosmetic === 'gilded' ? '#eac676' : '#b8a5ef';
    ctx.globalAlpha = 0.65;
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(tower.x, tower.y + 4, 27, 13, 0, 0, Math.PI * 2); ctx.stroke();
    const count = cosmetic === 'gilded' ? 3 : 5;
    for (let i = 0; i < count; i++) {
      const angle = i * Math.PI * 2 / count + (this.settings?.reducedEffects ? 0 : time * 0.3);
      const x = tower.x + Math.cos(angle) * 24, y = tower.y - 43 + Math.sin(angle) * 9;
      ctx.beginPath(); ctx.moveTo(x - 3, y); ctx.lineTo(x + 3, y); ctx.moveTo(x, y - 3); ctx.lineTo(x, y + 3); ctx.stroke();
    }
    ctx.restore();
  }

  drawEnemy(ctx, enemy, time) {
    const config = ENEMIES[enemy.type];
    const height = config.radius * 3.8;
    const bob = Math.sin(time * 12 + enemy.id) * 1.1;
    const ahead = this.map ? pointOnMap(this.map, enemy.distance + 1) : pointOnPath(enemy.distance + 1);
    const facing = Math.atan2(ahead.y - enemy.y, ahead.x - enemy.x) - Math.PI / 2;
    ctx.save();
    const lift = enemy.flying ? 12 : 0;
    ctx.translate(enemy.x, enemy.y - lift);
    ellipse(ctx, enemy.flying ? 5 : 2, 5 + lift, config.radius * (enemy.flying ? 0.8 : 1.1), config.radius * 0.45, '#18261c77');
    if (enemy.slowTimer > 0) {
      ctx.strokeStyle = '#c2efffe6';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(0, 2, config.radius + 6, config.radius * 0.8, 0, 0, Math.PI * 2);
      ctx.stroke();
      if (!this.settings?.reducedEffects && this.settings?.visual !== 'tactical') {
        ctx.globalAlpha = 0.18;
        ellipse(ctx, 0, 0, config.radius + 5, config.radius + 5, '#c2efff');
        ctx.globalAlpha = 1;
      }
    }
    if (enemy.type === 'elder' && enemy.bossPhase) {
      ctx.strokeStyle = enemy.bossPhase === 2 ? '#ef9776' : '#e6c478';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, 4, config.radius + 10, config.radius * 0.65, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.save();
    ctx.rotate(facing);
    if (enemy.flash > 0) ctx.filter = 'brightness(1.8)';
    else if (enemy.flying) ctx.filter = 'hue-rotate(20deg) saturate(.8)';
    drawSprite(ctx, this.artwork[config.artwork || enemy.type], 0, bob, height);
    if (config.healer) {
      ctx.fillStyle = '#d7ed9f';
      ctx.font = '700 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('+', 0, -height * 0.52);
      ctx.beginPath();
      ctx.arc(0, 0, config.radius + 5, 0, Math.PI * 2);
      ctx.strokeStyle = '#a8d27d66';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    if (config.splitsInto) {
      ctx.strokeStyle = '#e9b86cbb';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, config.radius + 4, -0.65, 0.65);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, config.radius + 4, Math.PI - 0.65, Math.PI + 0.65);
      ctx.stroke();
    }
    ctx.restore();
    const width = Math.max(25, config.radius * 2.2), y = -height / 2 - 8;
    if (enemy.shieldMax > 0) {
      ctx.fillStyle = '#162b32';
      ctx.fillRect(-width / 2 - 1, y - 4, width + 2, 3);
      ctx.fillStyle = '#7ce0ed';
      ctx.fillRect(-width / 2, y - 3, width * Math.max(0, enemy.shieldHp / enemy.shieldMax), 1.5);
    }
    ctx.fillStyle = '#1d2b20';
    ctx.fillRect(-width / 2 - 1, y - 1, width + 2, 6);
    ctx.fillStyle = enemy.hp / enemy.maxHp > 0.4 ? '#cfdd9a' : '#f0a26e';
    ctx.fillRect(-width / 2, y, width * Math.max(0, enemy.hp / enemy.maxHp), 4);
    ctx.restore();
  }
}
