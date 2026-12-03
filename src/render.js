import { WIDTH, HEIGHT, ROUTE, SITES, TOWERS, ENEMIES, towerStats, pointOnPath } from './game.js';
import { towerArtwork } from './artwork.js';

function randomSource(seed) {
  return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
}

function polygon(ctx, points, fill, stroke) {
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
}

function ellipse(ctx, x, y, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function route(ctx) {
  ctx.beginPath();
  ctx.moveTo(...ROUTE[0]);
  for (const point of ROUTE.slice(1)) ctx.lineTo(...point);
}

function drawSprite(ctx, image, x, y, height, anchor = 0.5) {
  const width = height * image.naturalWidth / image.naturalHeight;
  ctx.drawImage(image, x - width / 2, y - height * anchor, width, height);
}

function drawTower(ctx, tower, artwork) {
  const color = TOWERS[tower.type].color;
  const height = (tower.type === 'cinder' ? 77 : 87) * (1 + (tower.level - 1) * 0.05);
  ctx.save();
  ctx.translate(tower.x, tower.y);
  ellipse(ctx, 3, 5, 28, 14, '#0b171b70');
  drawSprite(ctx, towerArtwork(artwork, tower), 0, 0, height, 0.76);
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
  constructor(canvas, artwork) {
    this.canvas = canvas;
    this.artwork = artwork;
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
    const rand = randomSource(7193);
    ctx.drawImage(this.artwork.terrain, 0, 0, WIDTH, HEIGHT);
    ctx.fillStyle = '#12251b16';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    // The road uses the simulation's exact curve, textured with the generated trail surface.
    for (const [width, color] of [[66, '#1f1a0e1c'], [58, '#2d26152e']]) {
      ctx.lineWidth = width;
      ctx.strokeStyle = color;
      route(ctx);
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
      route(road);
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
    route(road);
    road.stroke();
    road.lineWidth = 22;
    road.strokeStyle = '#f3dfae14';
    route(road);
    road.stroke();
    ctx.drawImage(layer, 0, 0, WIDTH, HEIGHT);
    // Scatter a few edge stones so the trail border feels worn into the meadow.
    for (let i = 0; i < ROUTE.length; i++) {
      if (rand() < 0.62) continue;
      const [x, y] = ROUTE[i];
      const next = ROUTE[Math.min(i + 1, ROUTE.length - 1)];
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
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    ctx.drawImage(this.background, 0, 0, WIDTH, HEIGHT);
    const selectedTower = game.towers.find(t => t.siteId === selectedSite);
    const rangeSite = selectedTower || (selectedType && SITES.find(s => s.id === (hoverSite ?? selectedSite)));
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
    }
    for (const site of SITES) {
      if (game.towers.some(t => t.siteId === site.id)) continue;
      const active = selectedType && (hoverSite === site.id || selectedSite === site.id);
      ellipse(ctx, site.x + 2, site.y + 4, 27, 16, '#17251d77');
      polygon(ctx, [
        [site.x - 25, site.y - 4], [site.x - 13, site.y - 19], [site.x + 14, site.y - 19],
        [site.x + 26, site.y - 4], [site.x + 14, site.y + 14], [site.x - 14, site.y + 14],
      ], active ? '#c8c59b80' : '#314038b3', active ? '#ffe4a3' : '#c9c7a2bb');
      ctx.beginPath();
      ctx.ellipse(site.x, site.y - 2, 17, 12, 0, 0, Math.PI * 2);
      ctx.strokeStyle = selectedType ? '#ebd6a8' : '#c0c6a9bb';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = active ? '#fff0bd' : '#e5dfc3';
      ctx.fillText(String(site.id + 1).padStart(2, '0'), site.x, site.y + 2);
      if (active) {
        ctx.globalAlpha = 0.65;
        drawTower(ctx, { ...site, type: selectedType, level: 1 }, this.artwork);
        ctx.globalAlpha = 1;
      }
    }
    for (const [x, y, angle] of [
      [55, 155, 0], [205, 305, Math.PI / 2], [365, 435, 0], [515, 270, -Math.PI / 2],
      [688, 150, 0], [805, 350, Math.PI / 2], [640, 500, Math.PI], [495, 585, Math.PI / 2],
    ]) {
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
        drawTower(ctx, entity, this.artwork);
      } else this.drawEnemy(ctx, entity, elapsed);
    }
    for (const p of game.projectiles) {
      ctx.save();
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 10;
      if (p.type === 'needle') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2;
        const angle = Math.atan2(p.target.y - p.y, p.target.x - p.x);
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - Math.cos(angle) * 13, p.y - Math.sin(angle) * 13);
        ctx.stroke();
      } else {
        ellipse(ctx, p.x, p.y, p.type === 'cinder' ? 5 : 4, p.type === 'cinder' ? 5 : 4, p.color);
        ellipse(ctx, p.x - 1, p.y - 1, 2, 2, '#fff0ca');
      }
      ctx.restore();
    }
    for (const effect of game.effects) {
      const progress = 1 - effect.life / effect.maxLife;
      ctx.globalAlpha = 1 - progress;
      if (effect.kind === 'chain') {
        const dx = effect.targetX - effect.x, dy = effect.targetY - effect.y;
        const length = Math.hypot(dx, dy) || 1, nx = -dy / length, ny = dx / length;
        ctx.strokeStyle = effect.color;
        ctx.lineWidth = 2.5;
        ctx.shadowColor = effect.color;
        ctx.shadowBlur = 9;
        ctx.beginPath();
        ctx.moveTo(effect.x, effect.y);
        for (let i = 1; i < 5; i++) {
          const offset = (i % 2 ? 1 : -1) * 5 * (1 - progress);
          ctx.lineTo(effect.x + dx * i / 5 + nx * offset, effect.y + dy * i / 5 + ny * offset);
        }
        ctx.lineTo(effect.targetX, effect.targetY);
        ctx.stroke();
        ctx.shadowBlur = 0;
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
    for (let i = 0; i < 14; i++) {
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

  drawEnemy(ctx, enemy, time) {
    const config = ENEMIES[enemy.type];
    const height = config.radius * 3.8;
    const bob = Math.sin(time * 12 + enemy.id) * 1.1;
    const ahead = pointOnPath(enemy.distance + 1);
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
