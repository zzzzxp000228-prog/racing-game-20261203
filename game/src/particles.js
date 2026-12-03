/** Persistent rubber, drifting smoke, short-lived sparks and celebration effects. */
import { clamp, seededRandom, TAU } from './config.js';
import { WORLD_WIDTH, WORLD_HEIGHT } from './scenery.js';

export function createParticles(seed) {
  const rubber = document.createElement('canvas');
  rubber.width = WORLD_WIDTH;
  rubber.height = WORLD_HEIGHT;
  return { rubber, ink: rubber.getContext('2d'), motes: [], trails: new Map(), random: seededRandom(seed), clock: 0 };
}

export function markRubber(fx, a, b, opacity = 0.45) {
  const { ink } = fx;
  ink.save();
  ink.lineCap = 'round';
  for (const [width, color, alpha] of [[5,'#34312d',opacity * 0.35],[2.8,'#20282b',opacity]]) {
    ink.globalAlpha = alpha;
    ink.strokeStyle = color;
    ink.lineWidth = width;
    ink.beginPath();
    ink.moveTo(a.x,a.y);
    ink.lineTo(b.x,b.y);
    ink.stroke();
  }
  ink.restore();
}

export function emitSmoke(fx,x,y,dx = 0,dy = 0,size = 11) {
  const r = fx.random;
  const life = 0.65 + r() * 0.8;
  fx.motes.push({ kind:'smoke',x,y,dx:dx+(r()-.5)*18,dy:dy+(r()-.5)*18,size,life,max:life });
}

export function emitSparks(fx,x,y,angle,amount = 10) {
  const r=fx.random;
  for(let i=0;i<amount;i++){
    const a=angle+(r()-.5)*1.35;
    const v=62+r()*170,life=.18+r()*.46;
    fx.motes.push({kind:'spark',x:x+(r()-.5)*8,y:y+(r()-.5)*8,dx:Math.cos(a)*v,dy:Math.sin(a)*v,life,max:life});
  }
}

export function celebrate(fx,car,track) {
  const r = fx.random;
  for(let i=0;i<155;i++){
    const a=r()*TAU,v=40+r()*235,life=1.5+r()*3.1;
    const along=(r()-.47)*335, side=(r()-.5)*track.width*2.2;
    fx.motes.push({kind:'confetti',x:car.x+Math.cos(car.angle)*along-Math.sin(car.angle)*side,y:car.y+Math.sin(car.angle)*along+Math.cos(car.angle)*side,dx:Math.cos(a)*v,dy:Math.sin(a)*v-24,life,max:life,size:3+r()*5,color:['#fff0b5','#ffc35f','#f56e55','#8bdbcd','#f6eadb'][i%5],turn:(r()-.5)*15});
  }
}

export function updateParticles(fx, race, dt) {
  const before = Math.floor(fx.clock * 39);
  fx.clock += dt;
  for (const m of fx.motes) {
    m.life -= dt;
    m.x += m.dx * dt;
    m.y += m.dy * dt;
    if (m.kind === 'confetti') m.dy += 24 * dt;
  }
  fx.motes = fx.motes.filter(m => m.life > 0);
  if (Math.floor(fx.clock * 39) === before || !['racing','cooldown'].includes(race.state)) return;
  for (const car of race.field) {
    const tailX = car.x - Math.cos(car.angle) * 16;
    const tailY = car.y - Math.sin(car.angle) * 16;
    const hard = car.speed > 94 && (Math.abs(car.slip) > 0.16 || car.brake > 0.85);
    if (!hard) fx.trails.delete(car.id);
    if (hard) {
      const points = [-8,8].map(side => ({x:tailX-Math.sin(car.angle)*side,y:tailY+Math.cos(car.angle)*side}));
      const past = fx.trails.get(car.id);
      if (past && Math.hypot(points[0].x-past[0].x,points[0].y-past[0].y)<34 && car.onRoad) {
        points.forEach((point,i) => markRubber(fx,past[i],point,clamp(Math.abs(car.slip)*1.7,0.28,0.79)));
      }
      fx.trails.set(car.id,points);
      const point = points[before % 2];
      emitSmoke(fx,point.x,point.y,-car.vx*.055,-car.vy*.055,car.onRoad?7:13);
    }
    if (car.scrape > 30) emitSparks(fx,tailX,tailY,car.angle+Math.PI,5);
  }
}

export function drawParticles(ctx, fx) {
  for (const m of fx.motes) {
    const age = 1 - m.life / m.max;
    if (m.kind === 'smoke') {
      const size = m.size * (0.78 + age*1.9);
      const puff = ctx.createRadialGradient(m.x-size*.11,m.y-size*.14,1,m.x,m.y,size);
      puff.addColorStop(0,'#fff7e0d9');
      puff.addColorStop(.43,'#f6f5e7a1');
      puff.addColorStop(1,'#d8ded600');
      ctx.globalAlpha=(1-age)*.54;
      ctx.fillStyle=puff;ctx.fillRect(m.x-size,m.y-size,size*2,size*2);
    } else if(m.kind==='spark'){
      ctx.globalAlpha=clamp(1-age*.85,0,1);
      ctx.strokeStyle='#ff8c38';ctx.lineWidth=3.3;
      ctx.beginPath();ctx.moveTo(m.x,m.y);ctx.lineTo(m.x-m.dx*.065,m.y-m.dy*.065);ctx.stroke();
      ctx.strokeStyle='#ffe4a0';ctx.lineWidth=1.2;
      ctx.beginPath();ctx.moveTo(m.x,m.y);ctx.lineTo(m.x-m.dx*.049,m.y-m.dy*.049);ctx.stroke();
    } else {
      ctx.globalAlpha=Math.min(1,m.life);
      ctx.save();ctx.translate(m.x,m.y);ctx.rotate(age*m.turn);
      ctx.fillStyle=m.color;ctx.fillRect(-m.size/2,-2,m.size,1.7+Math.abs(Math.cos(age*m.turn))*3);ctx.restore();
    }
  }
  ctx.globalAlpha=1;
}

export function drawExhaust(ctx, car, time) {
  if (!car.boosting) return;
  ctx.save();ctx.translate(car.x,car.y);ctx.rotate(car.angle);
  const length=27+Math.sin(time*88+car.id)*7;
  const flame=ctx.createLinearGradient(-22,0,-28-length,0);
  flame.addColorStop(0,'#fffae5');flame.addColorStop(.23,'#ffd066');flame.addColorStop(.63,'#ff742d');flame.addColorStop(1,'#f1362a00');
  ctx.fillStyle=flame;
  for(const y of [-5.5,5.5]){
    ctx.beginPath();ctx.moveTo(-21,y-2);ctx.quadraticCurveTo(-33,y-6,-28-length,y+Math.sin(time*60)*3);
    ctx.quadraticCurveTo(-36,y+4,-21,y+2);ctx.fill();
  }
  ctx.restore();
}

export function drawWind(ctx, car, width, height, time) {
  const speed=clamp((car.speed-170)/155,0,1);
  if(!speed) return;
  const dx=Math.cos(car.angle),dy=Math.sin(car.angle);
  const random=seededRandom(525);
  for(let i=0;i<32;i++){
    const phase=(random()+time*(.27+speed*.55))%1;
    const a=random()*TAU;
    const r=(.36+phase*.34);
    const x=width/2+Math.cos(a)*width*r,y=height/2+Math.sin(a)*height*r;
    if(x<0 || x>width || y<0 || y>height) continue;
    const length=9+random()*32*speed;
    ctx.globalAlpha=speed*(.1+random()*.41);
    ctx.strokeStyle='#fff4d6';ctx.lineWidth=i%4===0?1.8:1;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-dx*length,y-dy*length);ctx.stroke();
  }
  ctx.globalAlpha=1;
}
