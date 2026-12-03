/** Speed-adaptive race camera, apex kerbs, five-light gantry and night-beam compositing. */
import { clamp, mix, seededRandom, THEMES, TAU } from './config.js';
import { apexBrakingBoards, atDistance } from './tracks.js';
import { drawCar } from './cars.js';
import { drawExhaust, drawParticles, drawSlipstreamRibbons, drawWind } from './particles.js';
import { drawServiceArea, drawTerrain, shape, WORLD_WIDTH, WORLD_HEIGHT } from './scenery.js';

function traceCircuit(ctx,track,offset=0){
  ctx.beginPath();
  for(const [i,p] of track.samples.entries()){
    const x=p.x+p.nx*offset,y=p.y+p.ny*offset;
    if(i===0) ctx.moveTo(x,y);else ctx.lineTo(x,y);
  }
  ctx.closePath();
}

function strokeCircuit(ctx, track, width, color, offset=0) {
  traceCircuit(ctx,track,offset);
  ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
}

function drawGravel(ctx,track,theme){
  for(const segment of track.runoff){
    const section=track.samples.filter(p=>p.segment===segment);
    if(!section.length) continue;
    const sign=-Math.sign(section.reduce((sum,p)=>sum+p.curve,0))||1;
    const edge=track.width/2;
    const near=section.map(p=>[p.x+p.nx*sign*(edge+5),p.y+p.ny*sign*(edge+5)]);
    const far=section.map((p,i)=>{
      const offset=edge+10+Math.sin(Math.PI*i/(section.length-1))*(track.id===2?30:61);
      return [p.x+p.nx*sign*offset,p.y+p.ny*sign*offset];
    });
    shape(ctx,[...near,...far.reverse()],theme.gravel);
    const random=seededRandom(14+segment);
    for(let i=0;i<1450;i++){
      const j=Math.floor(random()*section.length);
      const p=section[j], limit=Math.sin(Math.PI*j/(section.length-1))*(track.id===2?26:56);
      const offset=edge+8+random()*limit;
      ctx.fillStyle=i%2?'#f7e8b14b':'#594d3d4b';
      ctx.fillRect(p.x+p.nx*sign*offset,p.y+p.ny*sign*offset,1+random()*2,1+random());
    }
  }
}

function drawAsphalt(ctx,track,theme){
  const {width}=track;
  ctx.lineJoin='round';
  strokeCircuit(ctx,track,width+34,theme.shadow+'46');
  strokeCircuit(ctx,track,width+21,theme.edge);
  strokeCircuit(ctx,track,width+8,theme.stripe+'90');
  strokeCircuit(ctx,track,width,theme.road);
  strokeCircuit(ctx,track,width*.56,'#17273210');
  strokeCircuit(ctx,track,width*.39,'#17273212',-5);
  strokeCircuit(ctx,track,width*.23,'#1821290b',8);
  const random=seededRandom(899+track.id);
  for(let i=0;i<65000;i++){
    const p=track.samples[Math.floor(random()*track.samples.length)];
    const side=(random()-.5)*width*.986, advance=(random()-.5)*track.step;
    ctx.fillStyle=i%3===0?'#c6bca628':i%3===1?'#282e30'+'30':'#c3c6b821';
    ctx.fillRect(p.x+p.nx*side+p.ny*advance,p.y+p.ny*side-p.nx*advance,.5+random()*2,.55+random()*1.15);
  }
  for(const sign of [-1,1]) {
    strokeCircuit(ctx,track,2,theme.stripe+'d2',sign*(width/2-2.6));
    const edge=width/2;
    for(let i=0;i<track.samples.length;i++){
      const a=track.samples[i],b=track.samples[(i+1)%track.samples.length];
      const radius=Math.abs(a.curve);
      if(sign*a.curve<.00155 && !(track.runoff.includes(a.segment)&&radius>.00125)) continue;
      const inset=edge-2, outside=edge+8;
      shape(ctx,[[a.x+a.nx*sign*inset,a.y+a.ny*sign*inset],[b.x+b.nx*sign*inset,b.y+b.ny*sign*inset],[b.x+b.nx*sign*outside,b.y+b.ny*sign*outside],[a.x+a.nx*sign*outside,a.y+a.ny*sign*outside]],Math.floor(i/2)%2?theme.kerb:theme.stripe);
    }
  }
}

function drawBarriers(ctx,track,theme){
  for (let i=0;i<track.samples.length;i++){
    const p=track.samples[i];
    if(!track.barriers.includes(p.segment)) continue;
    const sign=track.id===2 && p.segment===4 ? -1 : -Math.sign(p.curve||.0001);
    const x=p.x+p.nx*sign*p.wall,y=p.y+p.ny*sign*p.wall;
    ctx.save();ctx.translate(x,y);ctx.rotate(p.angle);
    ctx.fillStyle=theme.shadow+'85';ctx.fillRect(-4,1,10,8);
    if(track.id===2){
      ctx.fillStyle=i%12<6?'#566471':'#757d82';ctx.fillRect(-4,-3,8.3,7);
      ctx.fillStyle=i%6===0?'#fedaa1':'#a0a2a0';ctx.fillRect(-4,-2,i%6===0?4:8,1.4);
    } else {
      ctx.fillStyle=i%24<16?'#303839':'#864d43';ctx.beginPath();ctx.arc(0,0,4.65,0,TAU);ctx.fill();
      ctx.strokeStyle='#a4a09680';ctx.lineWidth=.9;ctx.beginPath();ctx.arc(0,0,2.5,0,TAU);ctx.stroke();
    }
    ctx.restore();
  }
}

function drawGrid(ctx,track,theme){
  const start=track.grid;
  ctx.save();ctx.translate(start.x,start.y);ctx.rotate(start.angle);
  const size=track.width/14;
  for(let y=0;y<14;y++) for(let x=0;x<3;x++){
    ctx.fillStyle=(x+y)%2===0?'#eee6d5':'#2d393e';
    ctx.fillRect((x-1.5)*size,y*size-track.width/2,size+.25,size+.25);
  }
  ctx.fillStyle='#f0e0c5';
  ctx.fillRect(-size*1.7,-track.width/2,2,track.width);
  ctx.fillRect(size*1.5,-track.width/2,2,track.width);
  ctx.font='bold 10px Arial';ctx.textAlign='center';ctx.fillStyle=theme.stripe;
  ctx.fillText('S T A R T   /   F I N I S H',-31,track.width/2+15);
  ctx.restore();
  for(let i=0;i<6;i++){
    const p=atDistance(track,-79-Math.floor(i/2)*74-(i%2)*19,i%2?37:-37);
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.angle);
    ctx.strokeStyle=theme.stripe+'ac';ctx.lineWidth=1.5;
    ctx.beginPath();ctx.moveTo(13,-15);ctx.lineTo(-27,-15);ctx.lineTo(-27,15);ctx.lineTo(13,15);ctx.stroke();
    ctx.fillStyle=theme.stripe+'c5';ctx.font='800 13px Arial';ctx.fillText('P'+(i+1),-24,i%2?28:-19);
    ctx.restore();
  }
}

function drawBrakingBoards(ctx, track, theme) {
  for(const {label,pose:p} of apexBrakingBoards(track)){
    ctx.save();ctx.translate(p.x,p.y);
    ctx.fillStyle=theme.shadow+'8f';ctx.fillRect(-9,1,31,14);
    ctx.fillStyle='#423e36';ctx.fillRect(-17,-10,34,20);
    ctx.fillStyle='#fff4d8';ctx.fillRect(-16,-10,32,17);
    ctx.fillStyle='#d65741';ctx.fillRect(-16,-10,32,3);
    ctx.fillStyle='#26383b';ctx.font='900 12px Arial';ctx.textAlign='center';
    ctx.fillText(String(label),0,4);
    ctx.restore();
  }
}

function makeBackdrop(track){
  const art=document.createElement('canvas');
  art.width=WORLD_WIDTH;art.height=WORLD_HEIGHT;
  const ctx=art.getContext('2d',{alpha:false});
  const theme=THEMES[track.theme];
  drawTerrain(ctx,track,theme);
  drawGravel(ctx,track,theme);
  drawServiceArea(ctx,track,theme);
  drawAsphalt(ctx,track,theme);
  drawBarriers(ctx,track,theme);
  drawGrid(ctx,track,theme);
  drawBrakingBoards(ctx,track,theme);
  return art;
}

function drawGantry(ctx,race){
  const {track}=race,p=atDistance(track,63);
  ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.angle+Math.PI/2);
  const half=track.width/2+13;
  ctx.fillStyle='#263b3d55';ctx.fillRect(-half-9,-29,half*2+24,19);
  ctx.fillStyle='#24353d';ctx.fillRect(-half-8,-11,half*2+16,22);
  ctx.fillStyle='#f7d084';ctx.fillRect(-half-8,-11,half*2+16,3);
  ctx.fillStyle='#456067';ctx.fillRect(-half,5,half*2,2);
  for(const sign of [-1,1]){
    ctx.fillStyle='#d5c09c';ctx.fillRect(sign*half-6,-.5,12,13);
    ctx.fillStyle='#394d4d';ctx.fillRect(sign*half-3,2,6,7);
  }
  ctx.fillStyle='#fff1d1';ctx.font='900 8px Arial';ctx.textAlign='center';
  ctx.fillText('S O L S T I C E',-58,3);
  ctx.fillText('A P E X   /   GP',57,3);
  for(let i=0;i<5;i++){
    const x=(i-2)*12;
    ctx.fillStyle='#131d25';ctx.fillRect(x-5,-7,10,14);
    const red=race.state==='countdown'&&i<race.lights;
    ctx.fillStyle=red?'#ff4e37':'#70504b';
    if(red){ctx.shadowColor='#ff3f29';ctx.shadowBlur=13;}
    ctx.beginPath();ctx.arc(x,0,4.3,0,TAU);ctx.fill();ctx.shadowBlur=0;
  }
  if(race.green>0){
    ctx.fillStyle='#9cf5b7';ctx.shadowColor='#5def95';ctx.shadowBlur=15;
    ctx.fillRect(-85,-4,10,8);ctx.fillRect(75,-4,10,8);ctx.shadowBlur=0;
  }
  ctx.restore();
}

function drawCheckeredFlag(ctx,track,time){
  const p=atDistance(track,3,-track.width/2-30);
  ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.angle+.23);
  ctx.fillStyle='#f8d986';ctx.beginPath();ctx.arc(-10,5,7,0,TAU);ctx.fill();
  ctx.strokeStyle='#182c33';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-11,5);ctx.lineTo(17,-19);ctx.stroke();
  for(let x=0;x<6;x++) for(let y=0;y<4;y++){
    const left=7+x*7,right=left+7;
    const a=Math.sin(x*.69+time*6)*4-20,b=Math.sin((x+1)*.69+time*6)*4-20;
    shape(ctx,[[left,a+y*6],[right,b+y*6],[right,b+(y+1)*6],[left,a+(y+1)*6]],(x+y)%2?'#202933':'#fff7df');
  }
  ctx.restore();
}

function drawFloodlights(ctx,race){
  const {track}=race;
  for(let s=35;s<track.length;s+=156){
    const p=atDistance(track,s,s%3?track.width/2+19:-track.width/2-19);
    const road=atDistance(track,s);
    const glow=ctx.createRadialGradient(p.x,p.y,2,p.x,p.y,88);
    glow.addColorStop(0,'#ffe2a35b');glow.addColorStop(.29,'#fdd59923');glow.addColorStop(1,'#ffc87800');
    ctx.fillStyle=glow;ctx.fillRect(p.x-88,p.y-88,176,176);
    ctx.strokeStyle='#2a3645';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(mix(p.x,road.x,.12),mix(p.y,road.y,.12));ctx.stroke();
    ctx.fillStyle='#fff1bf';ctx.fillRect(p.x-2.5,p.y-2.5,5,5);
  }
}

function drawHeadlights(ctx,car){
  ctx.save();ctx.translate(car.x,car.y);ctx.rotate(car.angle);
  const cone=ctx.createLinearGradient(18,0,173,0);
  cone.addColorStop(0,'#fff5d7b5');cone.addColorStop(.39,'#ffe8b651');cone.addColorStop(1,'#ffe6b300');
  for(const side of [-1,1]){
    shape(ctx,[[15,side*8-3],[15,side*8+3],[172,side*18+24],[178,side*18-24]],cone);
    if(car.brake>.16){
      const glow=ctx.createLinearGradient(-19,0,-65,0);
      glow.addColorStop(0,'#ff5036c5');glow.addColorStop(1,'#ff413100');
      shape(ctx,[[-24,side*9-4],[-24,side*9+4],[-89,side*12+8],[-89,side*12-8]],glow);
    }
  }
  ctx.restore();
}

function drawPlayerMarker(ctx,car){
  const y=car.y-32;
  ctx.fillStyle='#14292ce0';ctx.fillRect(car.x-19,y-11,38,16);
  ctx.fillStyle='#f9edcf';ctx.fillRect(car.x-19,y-11,38,1);
  ctx.font='bold 9px Arial';ctx.textAlign='center';ctx.fillText('YOU',car.x,y);
  shape(ctx,[[car.x-4,y+5],[car.x+4,y+5],[car.x,y+10]],'#f9edcf');
}

export function createRenderer(canvas){
  const ctx=canvas.getContext('2d',{alpha:false});
  let backdrop, trackId=-1, width=0, height=0, dpr=1;
  const camera={x:0,y:0,zoom:1,ready:false};
  function resize(){
    width=canvas.clientWidth;height=canvas.clientHeight;dpr=Math.min(2,window.devicePixelRatio||1);
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
  }
  resize();
  window.addEventListener('resize',resize);
  return {
    snap(){camera.ready=false;},
    draw(race,fx,dt,view){
      if(race.track.id!==trackId){backdrop=makeBackdrop(race.track); trackId=race.track.id;}
      const car=race.player;
      const look=48+car.speed*.38;
      const heading=car.speed>24?Math.atan2(car.vy,car.vx):car.angle;
      const target={x:car.x+Math.cos(heading)*look,y:car.y+Math.sin(heading)*look,zoom:1.25-clamp(car.speed/315,0,1)*.40};
      if(race.state==='countdown'||race.green>0){
        target.x=race.track.grid.x-112;
        target.y=race.track.grid.y-12;
        target.zoom=1.17;
      }
      if(race.player.finished!==null){
        target.x=race.track.grid.x-100;
        target.y=race.track.grid.y-12;
        target.zoom=1.06;
      }
      if(view) Object.assign(target,view);
      const weight=camera.ready?1-Math.exp(-dt*5.5):1;
      for(const key of ['x','y','zoom']) camera[key]=mix(camera[key],target[key],weight);
      camera.ready=true;
      const scale=camera.zoom*Math.max(.56,Math.min(width/1280,height/720));
      ctx.setTransform(dpr,0,0,dpr,0,0);
      ctx.fillStyle=THEMES[race.track.theme].land;ctx.fillRect(0,0,width,height);
      ctx.save();
      ctx.translate(width*.5,height*.5);ctx.scale(scale,scale);ctx.translate(-camera.x,-camera.y);
      ctx.drawImage(backdrop,0,0);
      ctx.drawImage(fx.rubber,0,0);
      if(race.track.id===2){drawFloodlights(ctx,race);for(const body of race.field) drawHeadlights(ctx,body);}
      for(const body of race.field) drawSlipstreamRibbons(ctx,body,fx.clock);
      for(const body of race.field) drawExhaust(ctx,body,fx.clock);
      drawParticles(ctx,fx);
      for(const body of [...race.field].sort((a,b)=>a.y-b.y)) drawCar(ctx,body);
      drawGantry(ctx,race);
      if(race.player.finished!==null) drawCheckeredFlag(ctx,race.track,fx.clock);
      if(race.state!=='finished') drawPlayerMarker(ctx,car);
      ctx.restore();
      if(race.state==='racing') drawWind(ctx,car,width,height,fx.clock);
      const vignette=ctx.createRadialGradient(width*.50,height*.5,height*.24,width*.50,height*.5,width*.66);
      vignette.addColorStop(0,'#111b2200');vignette.addColorStop(1,'#1527283a');
      ctx.fillStyle=vignette;ctx.fillRect(0,0,width,height);
    }
  };
}
