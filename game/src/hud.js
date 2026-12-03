/** Broadcast telemetry, circuit/garage selection and six-driver race results. */
import { CARS } from './cars.js';
import { LAPS, UNITS_PER_KMH, clamp } from './config.js';
import { TRACKS } from './tracks.js';
import { standings } from './race.js';

export function formatTime(seconds) {
  if(!Number.isFinite(seconds)) return '—';
  const ms=Math.round(seconds*1000);
  return Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0');
}

export function gauges(car){
  const speed=car.speed/UNITS_PER_KMH;
  const ratio=speed/(car.spec.max/UNITS_PER_KMH);
  const gear=Math.min(6,Math.floor(ratio*5.6)+1);
  return { speed:Math.round(speed),gear,rpm:clamp(ratio*5.6-(gear-1)+.23,.20,1) };
}

function mapSvg(track,drivers=[]){
  const minX=Math.min(...track.minimap.map(p=>p.x)),maxX=Math.max(...track.minimap.map(p=>p.x));
  const minY=Math.min(...track.minimap.map(p=>p.y)),maxY=Math.max(...track.minimap.map(p=>p.y));
  const scale=Math.min(166/(maxX-minX),102/(maxY-minY));
  const x=p=>14+(p.x-minX)*scale+(166-(maxX-minX)*scale)/2;
  const y=p=>9+(p.y-minY)*scale+(102-(maxY-minY)*scale)/2;
  const path=track.minimap.map((p,i)=>(i===0?'M':'L')+x(p).toFixed(1)+','+y(p).toFixed(1)).join(' ')+' Z';
  const dots=drivers.map(car=>'<circle cx="'+x(car)+'" cy="'+y(car)+'" r="'+(car.id===0?4:2.8)+'" fill="'+(car.id===0?'#ffd185':'#e8e9d8')+'"/>').join('');
  const g=track.grid;
  return '<svg viewBox="0 0 194 120" aria-label="Circuit map" role="img"><path d="'+path+'" class="map-shadow"/><path d="'+path+'" class="map-route"/><path d="M'+(x(g)-3)+','+(y(g)-5)+' v10" class="map-start"/>'+dots+'</svg>';
}

function ordinal(number){
  return number+(['','ST','ND','RD'][number]||'TH');
}

export function createHud(telemetry,overlay,onAction){
  let previousPage='',noSound=false;
  overlay.addEventListener('click',event=>{
    const button=event.target.closest('button[data-action]');
    if(button) onAction(button.dataset.action,Number(button.dataset.value));
  });
  telemetry.addEventListener('click',event=>{
    const button=event.target.closest('button[data-action]');
    if(button) onAction(button.dataset.action);
  });
  telemetry.innerHTML='<header class="mast panel"><div class="brand"><i></i> SOLSTICE <b>APEX</b></div><div class="track-name" id="track-name"></div><div class="session" id="session"></div><div class="race-pair"><div><small>LAP</small><strong id="lap"></strong></div><div><small>POS</small><strong id="pos"></strong></div></div></header>'+
    '<aside class="map panel"><div class="map-head"><small>CIRCUIT MAP</small><span id="track-number"></span></div><div id="map-art"></div></aside>'+
    '<div class="timing panel"><div><small>RACE TIME</small><strong id="race-time"></strong></div><div><small>BEST LAP</small><strong id="best-lap"></strong></div></div>'+
    '<div class="speed panel"><div class="speed-top"><div><small>GEAR</small><strong id="gear"></strong></div><div class="velocity"><strong id="speed"></strong><small>KM/H</small></div></div><div class="rpm"><i id="rpm"></i></div><div class="boost"><small id="boost-label">BOOST</small><div><i id="boost"></i></div></div></div>'+
    '<div class="start-lights panel" id="start-lights"></div><div class="controls-hint"><span>WASD / ARROWS</span><span>SPACE DRIFT</span><span>SHIFT BOOST</span><span>R RECOVER</span></div>'+
    '<div class="utility"><button data-action="mute">M SOUND</button><button data-action="pause">ESC PAUSE</button></div>';
  const byId=id=>telemetry.querySelector('#'+id);
  const nodes=Object.fromEntries(['track-name','track-number','session','lap','pos','map-art','race-time','best-lap','gear','speed','rpm','boost','boost-label','start-lights'].map(id=>[id,byId(id)]));
  let timer=0;
  function telemetryFrame(race,dt,shot){
    const car=race.player,g=gauges(car);
    nodes['track-name'].textContent=race.track.short;
    nodes['track-number'].textContent='0'+(race.track.id+1);
    nodes.session.textContent=race.track.region;
    nodes.lap.innerHTML='<b>'+car.lap+'</b><span>/'+LAPS+'</span>';
    nodes.pos.innerHTML='<b>'+race.rank+'</b><span>/'+race.field.length+'</span>';
    nodes['race-time'].textContent=formatTime(car.finished??race.elapsed);
    nodes['best-lap'].textContent=formatTime(car.bestLap);
    nodes.gear.textContent=g.gear;
    nodes.speed.textContent=String(g.speed).padStart(2,'0');
    nodes.rpm.style.width=(g.rpm*100)+'%';
    nodes.boost.style.width=(car.boost*100)+'%';
    nodes['boost-label'].textContent=car.boosting?'BOOSTING':car.draft>.24?'SLIPSTREAM':'BOOST';
    nodes['start-lights'].hidden=race.state!=='countdown'&&race.green<=0;
    if(!nodes['start-lights'].hidden){
      const red=Array.from({length:5},(_,i)=>'<i class="'+(i<race.lights?'lit':'')+'"></i>').join('');
      nodes['start-lights'].innerHTML=race.green>0?'<b class="go">GO!</b>':'<small>START SEQUENCE</small><div>'+red+'</div><span>'+(race.lights===5?'HOLD FOR LIGHTS OUT':'GRID LOCKED')+'</span>';
    }
    timer-=dt;
    if(timer<=0 || shot){
      nodes['map-art'].innerHTML=mapSvg(race.track,[...race.field.slice(1),car]);
      timer=.12;
    }
  }
  function pageKey(page,race,menu){
    const key=page==='title'?page+menu.track+menu.car:page;
    if(key===previousPage) return;
    previousPage=key;
    overlay.className=page;
    telemetry.dataset.view=page;
    if(page==='title'){
      const track=TRACKS[menu.track],car=CARS[menu.car];
      const buttons=(items,key,selected)=>items.map((item,i)=>'<button class="choice '+(selected===i?'active':'')+'" data-action="'+key+'" data-value="'+i+'" aria-pressed="'+(i===selected)+'">'+item.name+'</button>').join('');
      overlay.innerHTML='<section class="menu-card panel"><p class="eyebrow">THREE CIRCUITS · SIX DRIVERS</p><h1>SOLSTICE<br><em>APEX</em></h1>'+
        '<div class="pick"><small>01 / CIRCUIT</small><div>'+buttons(TRACKS,'track',menu.track)+'</div><p>'+track.note+'</p></div>'+
        '<div class="pick"><small>02 / GARAGE</small><div>'+buttons(CARS,'car',menu.car)+'</div><p>'+car.note+'</p></div>'+
        '<button class="primary" data-action="start">START RACE <span>↗</span></button><p class="menu-help">WASD / arrows to drive · Space to drift · Shift to boost</p></section>'+
        '<aside class="preview panel"><small>'+track.region+'</small>'+mapSvg(track)+'<h2>'+track.name+'</h2><span>'+car.name+' / '+car.className+'</span></aside>';
    } else if(page==='finish'){
      const car=race.player;
      const row=(label,value)=>'<div><small>'+label+'</small><strong>'+value+'</strong></div>';
      overlay.innerHTML='<section class="result panel"><p class="eyebrow">CHEQUERED FLAG / '+race.track.short+'</p><h2>RACE COMPLETE</h2><div class="place">'+ordinal(race.rank)+' <span>PLACE</span></div>'+
        '<div class="result-metrics">'+row('TOTAL',formatTime(car.finished))+row('BEST LAP',formatTime(car.bestLap))+row('TOP SPEED',Math.round(car.topSpeed)+' KM/H')+'</div>'+
        '<ol class="standings">'+standings(race).map((driver,i)=>'<li class="'+(driver.id===0?'you':'')+'"><span>'+String(i+1).padStart(2,'0')+'</span><i style="background:'+driver.color+'"></i><b>'+driver.name+'</b><span>'+formatTime(driver.finished??Infinity).replace('—','DNF')+'</span></li>').join('')+'</ol>'+
        '<div class="result-actions"><button class="primary" data-action="rematch">REMATCH</button><button data-action="next">NEXT TRACK</button><button data-action="garage">GARAGE</button></div></section>';
    } else if(page==='paused'){
      overlay.innerHTML='<section class="pause panel"><p class="eyebrow">'+race.track.short+'</p><h2>RACE PAUSED</h2><button class="primary" data-action="pause">RESUME RACE</button><button data-action="rematch">RESTART RACE</button><button data-action="garage">GARAGE</button></section>';
    } else overlay.replaceChildren();
  }
  return {
    draw(race,page,menu,dt,shot){telemetryFrame(race,dt,shot);pageKey(page,race,menu);},
    mute(value){noSound=value;telemetry.querySelector('[data-action="mute"]').textContent=noSound?'M MUTED':'M SOUND';},
  };
}
