import { WIDTH, HEIGHT, ROUTE, SITES, TOWERS, ENEMIES, towerStats } from './game.js';

function randomSource(seed) {
  return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
}
function polygon(ctx, points, fill, stroke) {
  ctx.beginPath(); points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
}
function ellipse(ctx, x, y, rx, ry, fill) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill();
}
function distanceToRoute(x, y) {
  return Math.min(...ROUTE.slice(1).map(([bx, by], i) => {
    const [ax, ay] = ROUTE[i], dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(x - ax - t * dx, y - ay - t * dy);
  }));
}
function route(ctx) {
  ctx.beginPath(); ctx.moveTo(...ROUTE[0]);
  for (const point of ROUTE.slice(1)) ctx.lineTo(...point);
}
function rock(ctx, x, y, size, seed = 0) {
  ellipse(ctx, x + 3, y + 5, size * 1.15, size * 0.45, '#14221b66');
  polygon(ctx, [[x-size,y],[x-size*.6,y-size*.6],[x+size*.4,y-size*.8],[x+size,y-size*.1],[x+size*.6,y+size*.5],[x-size*.5,y+size*.45]], '#666b56', '#303f32');
  polygon(ctx, [[x-size*.6,y-size*.6],[x+size*.4,y-size*.8],[x+size*.1,y],[x-size,y]], seed > 0.5 ? '#91917a' : '#7b8167');
  polygon(ctx, [[x+size*.1,y],[x+size*.4,y-size*.8],[x+size,y-size*.1],[x+size*.6,y+size*.5]], '#555f4d');
  ctx.strokeStyle='#a1a18255';ctx.beginPath();ctx.moveTo(x-size*.6,y-size*.6);ctx.lineTo(x+size*.1,y);ctx.lineTo(x+size*.6,y+size*.5);ctx.stroke();
  ellipse(ctx,x-size*.5,y+size*.2,size*.4,size*.15,'#556344');
}
function tree(ctx, x, y, size, palette, rand) {
  ellipse(ctx, x+12,y+7,size*.85,size*.3,'#0c20174a');
  ctx.lineCap='round';ctx.strokeStyle='#463d2b';ctx.lineWidth=size*.14;
  ctx.beginPath();ctx.moveTo(x-3,y+3);ctx.lineTo(x,y-size*.75);ctx.stroke();
  ctx.strokeStyle='#746044';ctx.lineWidth=size*.06;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-1,y-size*.7);ctx.moveTo(x,y-12);ctx.lineTo(x-size*.3,y-size*.6);ctx.stroke();
  const [dark, mid, light] = palette;
  for (let i=0;i<8;i++) {
    const angle=i*2.4, r=size*(i===0?0:.45), cx=x+Math.cos(angle)*r, cy=y-size*.8+Math.sin(angle)*r*.65;
    const s=size*(.35+rand()*.16);
    polygon(ctx,[[cx-s,cy],[cx-s*.65,cy-s*.6],[cx,cy-s*.78],[cx+s*.8,cy-s*.35],[cx+s,cy+s*.2],[cx+s*.3,cy+s*.55],[cx-s*.6,cy+s*.4]],i%3===0?light:i%3===1?mid:dark);
    for(let j=0;j<4;j++) ellipse(ctx,cx+(rand()-.5)*s*1.6,cy+(rand()-.5)*s,s*.09,s*.045,'#e4be6840');
  }
}
export function drawTower(ctx, tower, scale = 1) {
  ctx.save();ctx.translate(tower.x,tower.y);ctx.scale(scale,scale);
  const color=TOWERS[tower.type].color;
  ellipse(ctx,5,9,28,12,'#0a161c77');
  polygon(ctx,[[-25,3],[-16,-12],[14,-14],[26,1],[17,17],[-14,18]],'#343e3b','#879185');
  polygon(ctx,[[-25,3],[-14,11],[17,10],[26,1],[17,17],[-14,18]],'#252f30');
  polygon(ctx,[[-20,-1],[-12,-11],[13,-11],[21,0],[12,10],[-12,10]],'#626c60','#a5aa88');
  for (const x of [-16,16]) { ctx.fillStyle=color;ctx.fillRect(x-2,0,4,5); }
  if(tower.type==='needle') {
    polygon(ctx,[[-13,-7],[-8,-24],[9,-24],[15,-7],[8,5],[-8,5]],'#35454a','#809b94');
    polygon(ctx,[[-8,-24],[9,-24],[5,-29],[-4,-29]],'#81918a');
    ctx.save();ctx.translate(0,-15);ctx.rotate(tower.angle||0);
    ctx.fillStyle='#202e34';ctx.fillRect(-6,-7,31-(tower.recoil||0)*4,14);
    ctx.fillStyle='#667d7b';ctx.fillRect(-3,-6,26,4);ctx.fillStyle=color;ctx.fillRect(20,-3,9,5);
    ctx.restore();ellipse(ctx,0,-15,6,6,'#55736f');ellipse(ctx,0,-16,3,3,color);
  } else if(tower.type==='cinder') {
    polygon(ctx,[[-18,-9],[-14,-25],[9,-29],[19,-15],[13,3],[-10,4]],'#454b46','#8e9481');
    polygon(ctx,[[-14,-25],[9,-29],[14,-21],[-8,-17]],'#818775');
    ctx.save();ctx.translate(0,-16);ctx.rotate(tower.angle||0);
    ctx.fillStyle='#222d2d';ctx.fillRect(-7,-10,28,20);ctx.fillStyle='#788075';ctx.fillRect(-5,-10,22,5);
    ellipse(ctx,22,0,5,10,'#202623');ellipse(ctx,23,0,3,7,color);ctx.restore();
    ctx.fillStyle='#f0b76b';ctx.fillRect(-14,-7,4,6);
  } else {
    polygon(ctx,[[-9,0],[-13,-26],[0,-40],[13,-26],[9,0]],'#3c4f52','#849d9a');
    polygon(ctx,[[-13,-26],[0,-40],[0,-10]],'#789a9c');polygon(ctx,[[0,-40],[13,-26],[0,-10]],'#4e747c');
    ellipse(ctx,0,-23,6,12,color);ellipse(ctx,-1,-25,2,7,'#e3f7fa');
    ctx.strokeStyle='#819e99';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,-23,18,.1,Math.PI*.9);ctx.stroke();
  }
  for(let i=0;i<(tower.level||1);i++) {ctx.fillStyle='#efd396';ctx.fillRect(-6+i*6,11,3,3);}
  ctx.restore();
}
export function towerIcon(type) {
  const canvas=document.createElement('canvas');canvas.width=112;canvas.height=112;
  drawTower(canvas.getContext('2d'),{type,x:54,y:72,angle:-.7,level:1},1.7);
  return canvas.toDataURL();
}
export class Renderer {
  constructor(canvas) {
    this.canvas=canvas;this.ctx=canvas.getContext('2d');this.background=document.createElement('canvas');
    this.background.width=WIDTH;this.background.height=HEIGHT;this.createTerrain();
    const dpr=Math.min(window.devicePixelRatio||1,2);
    canvas.width=WIDTH*dpr;canvas.height=HEIGHT*dpr;this.ctx.scale(dpr,dpr);
  }
  createTerrain() {
    const ctx=this.background.getContext('2d'), rand=randomSource(7193);
    ctx.fillStyle='#586047';ctx.fillRect(0,0,WIDTH,HEIGHT);
    for(let i=0;i<1900;i++) {
      const x=rand()*WIDTH,y=rand()*HEIGHT,r=3+rand()*65;
      ellipse(ctx,x,y,r,r*.65,['#83915b0b','#212f2320','#b4a2650d','#233d2d14'][i%4]);
    }
    // A small woodland pool, away from the defense route.
    ellipse(ctx,75,520,75,100,'#374f43');ellipse(ctx,75,520,60,90,'#3f6358');ellipse(ctx,73,520,50,78,'#477467');
    for(let i=0;i<40;i++){const x=35+rand()*70,y=455+rand()*130;ctx.fillStyle='#b8cf9b20';ctx.fillRect(x,y,rand()*17+3,1);}
    ctx.lineJoin='round';ctx.lineCap='round';
    for(const [width,color] of [[66,'#26362555'],[56,'#424d36'],[46,'#b3a789'],[36,'#c7bb9c']]) {ctx.lineWidth=width;ctx.strokeStyle=color;route(ctx);ctx.stroke();}
    ctx.lineWidth=1;ctx.strokeStyle='#e7d6ac40';route(ctx);ctx.stroke();
    for(let i=0;i<1700;i++){
      const x=rand()*WIDTH,y=rand()*HEIGHT,d=distanceToRoute(x,y);
      if(d<20){ellipse(ctx,x,y,rand()*2+.3,rand()+.3,i%2?'#766e4f33':'#f7e4b333');}
      else if(d>32){ctx.strokeStyle=i%2?'#aab17944':'#263e2b66';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+rand()*5-2,y-rand()*6-2);ctx.stroke();}
    }
    // Broken ring of an older watch post.
    ctx.save();ctx.translate(344,110);ctx.rotate(-.16);
    for(let i=0;i<9;i++){const a=i*.48;rock(ctx,Math.cos(a)*43,Math.sin(a)*26,9,rand());}
    ctx.fillStyle='#697259';ctx.fillRect(-8,-27,14,39);ctx.fillStyle='#93957b';ctx.fillRect(-10,-32,18,8);
    ctx.strokeStyle='#46593a';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-8,18);ctx.bezierCurveTo(8,0,-13,-5,2,-27);ctx.stroke();ctx.restore();
    for(let i=0;i<72;i++){
      const x=rand()*WIDTH,y=rand()*HEIGHT;
      if(distanceToRoute(x,y)>43 && !SITES.some(s=>Math.hypot(s.x-x,s.y-y)<48)) rock(ctx,x,y,4+rand()*11,rand());
    }
    const palettes=[['#855339','#a96b3d','#c38e49'],['#9b6b3b','#ba8647','#d6ac5d'],['#715a34','#997a3d','#bea052'],['#3c5139','#52633f','#738251'],['#805a3b','#a57749','#c49658']];
    const trees=[];
    for(let i=0;i<360;i++){
      const x=rand()*1080-40,y=rand()*760-30,size=20+rand()*24;
      const nearSite=SITES.some(s=>Math.hypot(s.x-x,s.y-y)<57);
      if(distanceToRoute(x,y)>65&&!nearSite&&Math.hypot((x-75)*1.3,y-520)>115&&Math.hypot(x-495,y-640)>95) trees.push({x,y,size,palette:palettes[Math.floor(rand()*palettes.length)]});
    }
    trees.sort((a,b)=>a.y-b.y).forEach(t=>tree(ctx,t.x,t.y,t.size,t.palette,rand));
    for(let i=0;i<380;i++){
      const x=rand()*WIDTH,y=rand()*HEIGHT;
      ellipse(ctx,x,y,1+rand()*2.5,.7+rand(),['#c8a05d88','#deb97766','#ad753d66'][i%3]);
    }
    // Original angular gatehouse, with roots reclaiming its stone foundations.
    ctx.save();ctx.translate(495,638);
    ellipse(ctx,4,15,68,31,'#1b2b2277');
    polygon(ctx,[[-65,-9],[-44,-38],[44,-38],[65,-9],[56,25],[-54,25]],'#59604f','#a6a286');
    polygon(ctx,[[-48,-9],[-41,-62],[40,-62],[48,-9]],'#414e48','#a3ac94');
    polygon(ctx,[[-41,-62],[0,-83],[40,-62],[0,-45]],'#63736c','#9eaa95');
    polygon(ctx,[[-48,-9],[-41,-62],[0,-45],[0,18]],'#384945');
    polygon(ctx,[[0,-45],[40,-62],[48,-9],[0,18]],'#2b3c3b');
    polygon(ctx,[[-23,13],[-23,-24],[0,-37],[23,-24],[23,13]],'#182c2c','#879b83');
    polygon(ctx,[[-12,11],[-12,-19],[0,-26],[12,-19],[12,11]],'#a96d37');
    ctx.shadowColor='#f5b760';ctx.shadowBlur=22;ellipse(ctx,0,-10,7,13,'#edc879');ctx.shadowBlur=0;
    for(const x of [-55,55]){
      polygon(ctx,[[x-12,7],[x-11,-38],[x+9,-38],[x+13,7]],'#52625a','#9aa48a');
      polygon(ctx,[[x-14,-38],[x,-45],[x+13,-38],[x,-31]],'#7c8975');
      ctx.fillStyle='#8cd8cd';ctx.fillRect(x-4,-28,7,12);
    }
    ctx.strokeStyle='#7d7150';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-58,17);ctx.bezierCurveTo(-25,10,-55,-12,-39,-32);ctx.moveTo(62,23);ctx.bezierCurveTo(35,0,48,-10,39,-24);ctx.stroke();
    ctx.restore();
    ctx.font='600 8px sans-serif';ctx.textAlign='center';ctx.letterSpacing='2px';ctx.fillStyle='#e5d7ab';ctx.fillText('THE HEARTH',495,674);ctx.letterSpacing='0px';
    // Edge vignette keeps the play space in focus.
    const vignette=ctx.createRadialGradient(500,340,220,500,340,610);vignette.addColorStop(0,'#0c1c1300');vignette.addColorStop(1,'#0b1c176b');ctx.fillStyle=vignette;ctx.fillRect(0,0,WIDTH,HEIGHT);
  }
  render(game, selectedType, selectedSite, hoverSite, elapsed, paused) {
    const ctx=this.ctx;ctx.clearRect(0,0,WIDTH,HEIGHT);ctx.drawImage(this.background,0,0);
    const selectedTower=game.towers.find(t=>t.siteId===selectedSite);
    const rangeSite=selectedTower || (selectedType&&SITES.find(s=>s.id===(hoverSite??selectedSite)));
    if(rangeSite){
      const range=selectedTower?towerStats(selectedTower).range:TOWERS[selectedType].range;
      ctx.beginPath();ctx.arc(rangeSite.x,rangeSite.y,range,0,Math.PI*2);ctx.fillStyle='#a8e3cc0c';ctx.fill();ctx.strokeStyle='#b8dfc766';ctx.lineWidth=1;ctx.setLineDash([5,6]);ctx.stroke();ctx.setLineDash([]);
    }
    for(const site of SITES){
      if(game.towers.some(t=>t.siteId===site.id))continue;
      const active=selectedType&&(hoverSite===site.id||selectedSite===site.id);
      ellipse(ctx,site.x+3,site.y+5,27,15,'#1b2a1e44');
      polygon(ctx,[[site.x-25,site.y-4],[site.x-13,site.y-19],[site.x+14,site.y-19],[site.x+26,site.y-4],[site.x+14,site.y+14],[site.x-14,site.y+14]],active?'#b9bd894a':'#5f6b4c66',active?'#ead295':'#acb28a99');
      ctx.beginPath();ctx.ellipse(site.x,site.y-2,17,12,0,0,Math.PI*2);ctx.strokeStyle=selectedType?'#dbcb96':'#b0b69288';ctx.lineWidth=1;ctx.setLineDash([3,4]);ctx.stroke();ctx.setLineDash([]);
      ctx.font='11px sans-serif';ctx.textAlign='center';ctx.fillStyle=active?'#fff0bd':'#d0cfaa';ctx.fillText(String(site.id+1).padStart(2,'0'),site.x,site.y+2);
      if(active){ctx.globalAlpha=.6;drawTower(ctx,{...site,type:selectedType,angle:-Math.PI/2});ctx.globalAlpha=1;}
    }
    // Faint cyan route markers communicate the direction without painting over the path.
    for(const [x,y,a] of [[55,155,0],[205,305,Math.PI/2],[365,435,0],[515,270,-Math.PI/2],[688,150,0],[805,350,Math.PI/2],[640,500,Math.PI],[495,585,Math.PI/2]]){
      ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.strokeStyle='#725e3655';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-4,-4);ctx.lineTo(1,0);ctx.lineTo(-4,4);ctx.stroke();ctx.restore();
    }
    const entities=[...game.towers.map(t=>({...t,kind:'tower'})),...game.enemies.map(e=>({...e,kind:'enemy'}))].sort((a,b)=>a.y-b.y);
    for(const entity of entities) {
      if(entity.kind==='tower'){
        if(entity.siteId===selectedSite){ctx.strokeStyle='#efcf8b';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(entity.x,entity.y+3,31,22,0,0,Math.PI*2);ctx.stroke();}
        drawTower(ctx,entity);
      }else this.drawEnemy(ctx,entity,elapsed);
    }
    for(const p of game.projectiles){
      ctx.save();ctx.shadowColor=p.color;ctx.shadowBlur=10;
      if(p.type==='needle'){ctx.strokeStyle=p.color;ctx.lineWidth=2;const a=Math.atan2(p.target.y-p.y,p.target.x-p.x);ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x-Math.cos(a)*13,p.y-Math.sin(a)*13);ctx.stroke();}
      else {ellipse(ctx,p.x,p.y,p.type==='cinder'?5:4,p.type==='cinder'?5:4,p.color);ellipse(ctx,p.x-1,p.y-1,2,2,'#fff0ca');}
      ctx.restore();
    }
    for(const effect of game.effects){
      const progress=1-effect.life/effect.maxLife;ctx.globalAlpha=1-progress;ctx.strokeStyle=effect.color;ctx.lineWidth=effect.kind==='burst'?2:3;
      ctx.beginPath();ctx.arc(effect.x,effect.y,Math.max(1,effect.radius*progress),0,Math.PI*2);ctx.stroke();
      if(effect.kind==='burst'){for(let i=0;i<6;i++){const a=i*Math.PI/3;ellipse(ctx,effect.x+Math.cos(a)*progress*24,effect.y+Math.sin(a)*progress*24,2,2,effect.color);}}
      ctx.globalAlpha=1;
    }
    for(let i=0;i<14;i++){const x=(i*173+elapsed*5)%WIDTH,y=(i*97+Math.sin(elapsed*.3+i)*20)%HEIGHT;ellipse(ctx,x,y,1.3,.7,'#f2cd7a77');}
    if(paused){ctx.fillStyle='#11221b77';ctx.fillRect(0,0,WIDTH,HEIGHT);ctx.fillStyle='#eee1b9';ctx.font='500 33px sans-serif';ctx.textAlign='center';ctx.fillText('DEFENSE PAUSED',500,330);ctx.font='13px sans-serif';ctx.fillText('Press Space or the pause button to resume',500,360);}
  }
  drawEnemy(ctx,e,time) {
    const config=ENEMIES[e.type],r=config.radius,bob=Math.sin(time*12+e.id)*1.7;
    ctx.save();ctx.translate(e.x,e.y+bob);
    ellipse(ctx,3,7,r*1.1,r*.48,'#18261c66');
    ctx.strokeStyle='#4b3b2b';ctx.lineWidth=e.type==='elder'?4:2;
    for(const side of [-1,1])for(let i=0;i<3;i++){const wiggle=Math.sin(time*13+i+e.id)*3;ctx.beginPath();ctx.moveTo(side*r*.5,-4+i*5);ctx.lineTo(side*(r+5),-9+i*7+wiggle);ctx.stroke();}
    const fill=e.flash>0?'#eadbb5':config.color;
    polygon(ctx,[[-r,0],[-r*.7,-r*.8],[0,-r*1.1],[r*.75,-r*.7],[r,r*.25],[0,r*.7]],fill,'#4e4934');
    polygon(ctx,[[-r*.7,-r*.8],[0,-r*1.1],[r*.75,-r*.7],[0,0]],e.flash>0?'#fff0c9':e.type==='skitter'?'#ebd79a':'#b79b65');
    ctx.strokeStyle='#66553a';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,-r);ctx.lineTo(0,r*.6);ctx.stroke();
    if(e.type==='rustback'||e.type==='elder'){
      for(let i=0;i<3;i++)polygon(ctx,[[-r*.7,-r*.5+i*r*.45],[0,-r*.9+i*r*.45],[r*.7,-r*.5+i*r*.45],[0,-r*.2+i*r*.45]],i%2?'#77785c':'#8c8968','#4d583d');
      ctx.strokeStyle='#728850';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-r*.8,-r*.4);ctx.lineTo(-r*1.2,-r);ctx.lineTo(-r*.8,-r*1.3);ctx.moveTo(r*.8,-r*.4);ctx.lineTo(r*1.2,-r);ctx.lineTo(r*.8,-r*1.3);ctx.stroke();
    }
    ellipse(ctx,-r*.35,r*.25,2,2,'#f0d07a');ellipse(ctx,r*.35,r*.25,2,2,'#f0d07a');
    if(e.slowTimer>0){ctx.strokeStyle='#c2dfefaa';ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(0,2,r+4,r*.75,0,0,Math.PI*2);ctx.stroke();}
    const width=Math.max(22,r*2.2);ctx.fillStyle='#1d2b20';ctx.fillRect(-width/2,-r-12,width,4);
    ctx.fillStyle=e.hp/e.maxHp>.4?'#b8c386':'#e7a26e';ctx.fillRect(-width/2,-r-12,width*Math.max(0,e.hp/e.maxHp),4);
    ctx.restore();
  }
}
