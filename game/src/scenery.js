/** Procedural coast and harbor geometry, cast shadows, pit crews and circuit landmarks. */
import { seededRandom, TAU } from './config.js';
import { atDistance, projectOnTrack } from './tracks.js';

export const WORLD_WIDTH = 3000;
export const WORLD_HEIGHT = 2220;

export function shape(ctx, points, color) {
  ctx.beginPath();
  points.forEach(([x,y], i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function coastBoundary(y) {
  return 2390 + Math.sin(y * 0.0051 + 0.3) * 114 + Math.sin(y * 0.0105) * 31 + Math.max(0,570-y) * 0.32;
}

function coastLayer(ctx, offset, color) {
  const points = [];
  for (let y = -40; y <= WORLD_HEIGHT + 40; y += 9) points.push([coastBoundary(y) + offset,y]);
  shape(ctx,[...points,[WORLD_WIDTH+20,WORLD_HEIGHT+50],[WORLD_WIDTH+20,-50]],color);
}

function drawCoast(ctx, random) {
  coastLayer(ctx,-25,'#94926d');
  coastLayer(ctx,-13,'#a68866');
  coastLayer(ctx,0,'#cfb08a');
  coastLayer(ctx,16,'#edcf9c');
  coastLayer(ctx,23,'#d5d4a4');
  const water = ctx.createLinearGradient(2240,1500,2880,1050);
  water.addColorStop(0,'#83d1b3');
  water.addColorStop(0.25,'#54c0ad');
  water.addColorStop(0.64,'#318d9d');
  water.addColorStop(1,'#23677e');
  coastLayer(ctx,28,water);
  for (let i = 0; i < 1800; i++) {
    const y = random() * WORLD_HEIGHT;
    const x = coastBoundary(y) + 27 + random() * 670;
    const close = x - coastBoundary(y) < 125;
    ctx.strokeStyle = close ? '#f5ebc6' : '#d2e6d2';
    ctx.globalAlpha = random() * (close ? 0.38 : 0.13);
    ctx.lineWidth = 0.6 + random() * 1.8;
    ctx.beginPath();
    ctx.moveTo(x,y);
    ctx.quadraticCurveTo(x + 10,y - 4,x + 12 + random()*34,y - 3);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  for (let band=0;band<4;band++) {
    ctx.beginPath();
    for (let y=0;y<=WORLD_HEIGHT;y+=6){
      const x=coastBoundary(y)+29+band*13+Math.sin(y*.023+band)*4;
      if(y===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
    }
    ctx.strokeStyle=band===0?'#fffad3a3':'#d6f8df63';
    ctx.lineWidth=band===0?3.5:2;ctx.stroke();
  }
  for (let i = 0; i < 180; i++) {
    const y = random() * WORLD_HEIGHT;
    const x = coastBoundary(y) - 10 + random() * 22;
    const r = 3 + random() * 16;
    shape(ctx,[[x-r,y-5],[x+r*0.2,y-r],[x+r,y+8],[x,y+15]],i % 3 ? '#a78663' : '#efd3a4');
  }
  for (const [x,y,a] of [[2680,1200,-0.75],[2750,800,0.32],[2670,1640,-1.4]]) {
    ctx.save(); ctx.translate(x,y); ctx.rotate(a);
    shape(ctx,[[-9,2],[-67,16],[-30,2],[-63,-8]],'#cbeddb34');
    shape(ctx,[[14,0],[6,-5],[-10,-4],[-14,0],[-10,4],[6,5]],'#f8e8c9');
    ctx.fillStyle = '#345e68'; ctx.fillRect(-4,-3,8,6);
    ctx.restore();
  }
}

function drawLighthouse(ctx) {
  const y=1510,x=coastBoundary(y)-57;
  ctx.lineJoin='round';
  for(const [offset,width,color] of [[-35,28,'#725a46'],[-36,22,'#c09160'],[-48,2,'#f5d5a3'],[-24,2,'#f5d5a3']]){
    ctx.beginPath();
    for(let row=1400;row<1720;row+=7){
      if(row===1400) ctx.moveTo(coastBoundary(row)+offset,row);
      else ctx.lineTo(coastBoundary(row)+offset,row);
    }
    ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
  }
  for(let row=1406;row<1720;row+=8){
    const edge=coastBoundary(row);
    ctx.fillStyle='#815f46';ctx.fillRect(edge-47,row,22,1.4);
  }
  shape(ctx,[[x-35,y+9],[x+17,y-16],[x+75,y+30],[x+43,y+57],[x+7,y+30]],'#32484673');
  ctx.fillStyle='#714e42';ctx.beginPath();ctx.arc(x,y,31,0,TAU);ctx.fill();
  ctx.fillStyle='#e0c4a0';ctx.beginPath();ctx.arc(x,y,27,0,TAU);ctx.fill();
  shape(ctx,[[x-19,y+11],[x-14,y-31],[x+11,y-31],[x+18,y+11]],'#f5e2bd');
  shape(ctx,[[x-18,y+2],[x-16,y-8],[x+15,y-8],[x+17,y+2]],'#b94335');
  shape(ctx,[[x-15,y-21],[x-14,y-29],[x+11,y-29],[x+12,y-21]],'#ba4e39');
  ctx.fillStyle='#244352';ctx.fillRect(x-14,y-41,27,12);
  ctx.fillStyle='#ffe9af';ctx.fillRect(x-9,y-40,17,7);
  shape(ctx,[[x-19,y-41],[x-1,y-58],[x+19,y-41]],'#bc4e36');
  ctx.fillStyle='#fbe0aa';ctx.fillRect(x-2,y-63,2,7);
}

function drawHarbor(ctx, random) {
  const dock = [[-40,-50],[3040,-50],[3040,2260],[2420,2260],[2420,1600],[2355,1600],[2355,985],[2250,985],[2250,385],[765,385],[765,270],[-40,270]];
  shape(ctx,dock,'#243c50');
  const water = ctx.createLinearGradient(2260,500,3000,1400);
  water.addColorStop(0,'#305765'); water.addColorStop(1,'#192f48');
  shape(ctx,dock,water);
  ctx.strokeStyle='#85948b'; ctx.lineWidth=8;
  ctx.beginPath(); dock.slice(3).forEach(([x,y],i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y)); ctx.stroke();
  for (let i=0;i<1550;i++) {
    const x = random()*WORLD_WIDTH, y=random()*WORLD_HEIGHT;
    if (!(x > 2426 || y < 270 || (y<378 && x>770))) continue;
    ctx.fillStyle = i % 3 ? '#7dabc01d' : '#a5c7cd37';
    ctx.fillRect(x,y,3+random()*39,1+random()*2);
  }
  for (let y=450;y<1550;y+=120) {
    const x = y<985 ? 2250 : 2355;
    const glow = ctx.createRadialGradient(x+14,y,2,x+14,y,60);
    glow.addColorStop(0,'#f1b56b50'); glow.addColorStop(1,'#f1b56b00');
    ctx.fillStyle=glow; ctx.fillRect(x-48,y-60,125,120);
    for (let i=0;i<12;i++) {
      ctx.fillStyle=i%2?'#e4ae6e4c':'#f0c4873d';
      ctx.fillRect(x+5+random()*46,y+random()*65-25,3+random()*14,2);
    }
    ctx.fillStyle='#ffdd93'; ctx.fillRect(x-5,y-2,5,4);
  }
  for (const [x,y] of [[2430,620],[2460,985],[2575,1330]]) {
    shape(ctx,[[x-22,y-81],[x+13,y-81],[x+19,y+56],[x+7,y+83],[x-25,y+75]],'#213844');
    shape(ctx,[[x-18,y-78],[x+10,y-78],[x+14,y+54],[x+5,y+77],[x-21,y+70]],'#68757b');
    ctx.fillStyle='#354853'; ctx.fillRect(x-14,y-50,24,94);
    for (let j=0;j<6;j++) {
      ctx.fillStyle=j%2?'#8f5b54':'#637d7e'; ctx.fillRect(x-12,y-45+j*15,20,10);
    }
    ctx.fillStyle='#edc784'; ctx.fillRect(x-17,y-74,5,3);
  }
  for(const [x,y] of [[2362,870],[2393,1140],[2393,1340],[2449,1670]]){
    const reach=103;
    for(let i=0;i<19;i++){
      ctx.fillStyle=i%3===0?'#df8b6285':'#efae6242';
      ctx.fillRect(x+16+random()*112,y+17+random()*45,5+random()*20,1.5);
    }
    shape(ctx,[[x-23,y-11],[x+68,y+21],[x+113,y+59],[x+43,y+48],[x-26,y+19]],'#14293d8f');
    ctx.fillStyle='#a86f60';ctx.fillRect(x-25,y-24,22,39);
    ctx.fillStyle='#db9169';ctx.fillRect(x-21,y-24,13,39);
    ctx.strokeStyle='#c57e59';ctx.lineWidth=4;
    ctx.beginPath();ctx.moveTo(x-21,y-19);ctx.lineTo(x+reach,y-8);ctx.lineTo(x-19,y+10);ctx.closePath();ctx.stroke();
    for(let i=0;i<7;i++){
      ctx.fillStyle=i%2?'#ffaa64':'#ffdf92';ctx.fillRect(x-10+i*16,y-11,4,3);
    }
  }
}

function drawPine(ctx,x,y,r,random,theme) {
  shape(ctx,[[x-6,y],[x+r*2.25,y+r*1.18],[x+r*1.55,y+r*0.31],[x+5,y-5]],theme.shadow+'4d');
  ctx.fillStyle='#67594b'; ctx.fillRect(x-2,y-1,4,11);
  for (let j=0;j<3;j++) {
    const size=r*(1-j*0.18);
    const centerY=y-j*r*0.27;
    const polygon=[];
    for(let k=0;k<14;k++) {
      const a=k/14*TAU, outside=k%2?0.78:1;
      polygon.push([x+Math.cos(a)*size*outside,centerY+Math.sin(a)*size*outside]);
    }
    shape(ctx,polygon,j===0 ? theme.shadow : j===1 ? theme.foliage : theme.shade);
  }
  ctx.strokeStyle='#d3db9c46'; ctx.lineWidth=1;
  ctx.beginPath(); ctx.moveTo(x-r*0.57,y-r*0.38);ctx.lineTo(x-2,y-r*1.14);ctx.lineTo(x+r*0.31,y-r*0.73);ctx.stroke();
}

function drawPalm(ctx,x,y,r,random) {
  const a = random()*TAU;
  ctx.save();ctx.translate(x,y);
  ctx.strokeStyle='#3d564868'; ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(r*1.65,r*1.0);ctx.stroke();
  for(let i=0;i<6;i++) {
    const angle=a+i*TAU/6;
    ctx.save();ctx.translate(r*1.65,r);ctx.rotate(angle);ctx.strokeStyle='#40584642';ctx.lineWidth=3;
    ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(r*.70,-r*.24,r*1.07,r*.04);ctx.stroke();ctx.restore();
  }
  ctx.strokeStyle='#756749';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(2,9);ctx.lineTo(0,-3);ctx.stroke();
  for(let i=0;i<7;i++) {
    ctx.save();ctx.translate(0,-3);ctx.rotate(a+i*TAU/7);
    const length=r*(0.64+random()*0.55);
    ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(length*.64,-length*.48,length,0);ctx.quadraticCurveTo(length*.60,-length*.05,0,0);
    ctx.fillStyle=i%3===0?'#9ca663':i%3===1?'#526b4d':'#6f8754';ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

export function drawTerrain(ctx,track,theme) {
  const random=seededRandom(492+track.id);
  const dirt=ctx.createLinearGradient(300,0,2600,1990);
  dirt.addColorStop(0,theme.shade); dirt.addColorStop(0.53,theme.land); dirt.addColorStop(1,theme.turf);
  ctx.fillStyle=dirt; ctx.fillRect(0,0,WORLD_WIDTH,WORLD_HEIGHT);
  for (let i=0;i<360;i++) {
    const x=random()*WORLD_WIDTH,y=random()*WORLD_HEIGHT,r=30+random()*135;
    const patch=ctx.createRadialGradient(x,y,0,x,y,r);
    patch.addColorStop(0,i%2?theme.turf+'57':theme.shade+'53'); patch.addColorStop(1,theme.land+'00');
    ctx.fillStyle=patch;ctx.fillRect(x-r,y-r,2*r,2*r);
  }
  for (let i=0;i<72000;i++) {
    const x=random()*WORLD_WIDTH,y=random()*WORLD_HEIGHT;
    ctx.fillStyle=i%3===0?'#efdea429':i%3===1?'#263e3727':'#fff4ca10';
    ctx.fillRect(x,y,0.5+random()*3.1,0.55+random()*1.3);
  }
  if(track.id===0) drawCoast(ctx,random);
  if(track.id===2) drawHarbor(ctx,random);
  if(track.id===1) {
    for (let i=0;i<19;i++) {
      ctx.beginPath();
      for(let y=50;y<2170;y+=14) {
        const x=2080+i*23+Math.sin(y*.005+i*.13)*126+Math.sin(y*.009)*40;
        if(y===50) ctx.moveTo(x,y); else ctx.lineTo(x,y);
      }
      ctx.strokeStyle=i%3?'#c0b18c45':'#d9c8a167';ctx.lineWidth=i%3?2:5;ctx.stroke();
    }
  }
  const trees=[];
  for(let i=0;i<(track.id===1?2400:1450);i++) {
    const x=190+random()*2520,y=170+random()*1820;
    if(track.id===0 && (x>coastBoundary(y)-28 || Math.sin(x*.01)+Math.sin(y*.018)<-0.53)) continue;
    if(track.id===2 && (x>2260 || y<420 || (Math.floor(x/180)+Math.floor(y/150))%5)) continue;
    if(y>1530 && y<1720 && x>850 && x<1700 && track.id!==1) continue;
    const p=projectOnTrack(track,x,y);
    if(Math.abs(p.offset)<p.wall+24) continue;
    trees.push([x,y,9+random()*(track.id===1?26:20)]);
  }
  trees.sort((a,b)=>a[1]-b[1]);
  for(const [x,y,r] of trees) {
    if(track.id===0 && (x>1790 || random()<0.33)) drawPalm(ctx,x,y,r,random);
    else drawPine(ctx,x,y,r,random,theme);
  }
  if(track.id===0) drawLighthouse(ctx);
}

export function drawGrandstand(ctx,x,y,angle,theme,seed) {
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  ctx.fillStyle=theme.shadow+'75';ctx.fillRect(-142,-12,307,68);
  ctx.fillStyle='#ada58e';ctx.fillRect(-153,-29,306,62);
  ctx.fillStyle='#e3d6b2';ctx.fillRect(-151,-29,302,8);
  for(let row=0;row<6;row++) {
    ctx.fillStyle=row%2?'#6f8182':'#536b74';ctx.fillRect(-145,-20+row*7,290,5);
  }
  const random=seededRandom(seed);
  const colors=['#eac29a','#f6e8c6','#b95b50','#363e52','#7dabaa'];
  for(let i=0;i<335;i++) {
    const x=random()*286-143,y=-19+Math.floor(random()*6)*7;
    if(Math.abs(x%54)<4) continue;
    ctx.fillStyle=colors[Math.floor(random()*colors.length)];ctx.fillRect(x,y,1.5+random()*2,3);
  }
  for(let x=-108;x<130;x+=54) {ctx.fillStyle='#b8b29e';ctx.fillRect(x-2,-22,5,48);}
  ctx.fillStyle='#344c50';ctx.fillRect(-151,24,302,8);
  ctx.fillStyle=theme.stripe;ctx.font='bold 7px Arial';ctx.textAlign='center';
  ctx.fillText('S O L S T I C E    /    M O T O R S P O R T',0,30);
  for(let x=-138;x<=145;x+=92){ctx.fillStyle='#f7e8ca';ctx.fillRect(x,-36,2,10);shape(ctx,[[x+2,-36],[x+13,-34],[x+2,-31]],theme.kerb);}
  ctx.restore();
}

export function drawServiceArea(ctx,track,theme) {
  for(const p of track.stands) drawGrandstand(ctx,...p,theme,track.id+55);
  const grid = track.grid;
  ctx.save();ctx.translate(grid.x,grid.y);ctx.rotate(grid.angle);
  ctx.fillStyle=theme.shadow+'66'; ctx.fillRect(-385,-201,785,83);
  ctx.fillStyle=track.id===2?'#53606c':'#85867b';ctx.fillRect(-392,-207,785,84);
  ctx.fillStyle='#e1d3ac84';ctx.fillRect(-388,-140,777,1);
  for(let i=0;i<15;i++){
    const x=-368+i*51;
    ctx.fillStyle=i%3===0?theme.kerb:theme.stripe;ctx.fillRect(x,-197,37,25);
    ctx.fillStyle='#23384043';ctx.fillRect(x+3,-174,37,7);
    ctx.fillStyle='#344a51';ctx.fillRect(x+4,-194,29,1);
    ctx.fillStyle='#e6dabe';ctx.fillRect(x+40,-158,1,18);
  }
  ctx.fillStyle='#e9dfc7';ctx.font='bold 11px Arial';ctx.textAlign='center';ctx.fillText('P I T   L A N E    /    6 0',0,-148);
  ctx.fillStyle='#283d43';ctx.fillRect(-86,-123,167,7);ctx.fillRect(102,-123,270,7);
  const random=seededRandom(187+track.id);
  for(let i=0;i<24;i++){
    const x=-290+i*27+random()*10,y=-134-random()*9;
    ctx.fillStyle='#20384254';ctx.fillRect(x+2,y+3,7,4);
    ctx.fillStyle=i%3===0?'#f4ba69':i%3===1?'#e2e3bd':'#be554a';
    ctx.fillRect(x-2,y,5,5);
    ctx.fillStyle='#f7d9ae';ctx.fillRect(x-1,y-2,3,3);
  }
  ctx.fillStyle='#26384079';ctx.fillRect(100,-255,46,56);
  ctx.fillStyle='#314e55';ctx.fillRect(88,-262,45,59);
  ctx.fillStyle='#e5c57c';ctx.fillRect(88,-262,45,5);
  ctx.font='900 8px Arial';ctx.fillText('TIMING',110,-247);
  for(let i=0;i<4;i++){ctx.fillStyle='#132831';ctx.fillRect(92,-243+i*8,36,6);ctx.fillStyle=i%2?'#66d8bd':'#f5bc63';ctx.fillRect(96,-241+i*8,4+i*4,2);}
  ctx.restore();
}
