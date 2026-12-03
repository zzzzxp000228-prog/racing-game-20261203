/** Live speed, drift charge, drafting and sector deltas plus gap-based podium standings. */
import { CARS } from './cars.js';
import { DRAFT_SPEED_BONUS, LAPS, RACE_POINTS, UNITS_PER_KMH, clamp } from './config.js';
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

export function raceCallouts(race) {
  const car=race.player, split=car.split;
  const badges=[];
  if(car.driftCharge>.06) badges.push(['DRIFT BOOST','+'+Math.round(car.driftCharge*100)+'% / SEC','boosting']);
  if(car.draft>.24) badges.push(['SLIPSTREAM','+'+Math.round(car.draft*DRAFT_SPEED_BONUS/UNITS_PER_KMH)+' KM/H LIMIT','drafting']);
  if(car.trailBraking && !car.driftCharge) badges.push(['TRAIL BRAKE','FRONT GRIP','braking']);
  if(split && race.elapsed-split.at<4){
    const delta=split.delta==null?'':(split.delta>=0?'+':'−')+Math.abs(split.delta).toFixed(3)+'s';
    badges.push(['SECTOR '+split.number,split.time.toFixed(2)+'s'+(delta?'  '+delta:''),split.delta<0?'personal-best':'']);
  }
  return badges;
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
    '<div class="callouts" id="race-callouts"></div>'+
    '<div class="timing panel"><div><small>RACE TIME</small><strong id="race-time"></strong></div><div><small>BEST LAP</small><strong id="best-lap"></strong></div></div>'+
    '<div class="speed panel"><div class="speed-top"><div><small>GEAR</small><strong id="gear"></strong></div><div class="velocity"><strong id="speed"></strong><small>KM/H</small></div></div><div class="rpm"><i id="rpm"></i></div><div class="boost"><small id="boost-label">BOOST</small><div><i id="boost"></i></div></div></div>'+
    '<div class="start-lights panel" id="start-lights"></div><div class="controls-hint"><span>WASD / ARROWS</span><span>SPACE DRIFT</span><span>SHIFT BOOST</span><span>R RECOVER</span></div>'+
    '<div class="utility"><button data-action="mute">M SOUND</button><button data-action="pause">ESC PAUSE</button></div>';
  const byId=id=>telemetry.querySelector('#'+id);
  const nodes=Object.fromEntries(['track-name','track-number','session','lap','pos','map-art','race-time','best-lap','gear','speed','rpm','boost','boost-label','start-lights','race-callouts'].map(id=>[id,byId(id)]));
  let timer=0;
  function telemetryFrame(race,dt,shot){
    const car=race.player,g=gauges(car);
    telemetry.dataset.track=race.track.theme;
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
    nodes['race-callouts'].innerHTML=race.state==='racing'?raceCallouts(race).map(([label,value,style])=>'<div class="race-callout panel '+style+'"><small>'+label+'</small><strong>'+value+'</strong></div>').join(''):'';
    nodes['start-lights'].hidden=race.state!=='countdown'&&race.green<=0;
    if(!nodes['start-lights'].hidden){
      const red=Array.from({length:5},(_,i)=>'<i class="'+(race.state==='countdown'&&i<race.lights?'lit':'')+'"></i>').join('');
      nodes['start-lights'].dataset.launch=String(race.green>0);
      nodes['start-lights'].innerHTML=race.green>0?'<small>LIGHTS OUT</small><div>'+red+'</div><b class="go">GO! <em>LAUNCH</em></b>':'<small>START SEQUENCE</small><div>'+red+'</div><span>'+(race.lights===5?'HOLD FOR LIGHTS OUT':'GRID LOCKED')+'</span>';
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
      const order=standings(race);
      const leader=order[0];
      const row=(label,value)=>'<div><small>'+label+'</small><strong>'+value+'</strong></div>';
      const trophy='<svg class="trophy" viewBox="0 0 32 32" aria-label="Winner"><path d="M10 5h12v8c0 5-2.5 8-6 8s-6-3-6-8zM10 8H5v4c0 3 3 5 5 5m12-9h5v4c0 3-3 5-5 5m-6 4v5m-5 2h10" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      overlay.innerHTML='<section class="result panel"><p class="eyebrow">CHEQUERED FLAG / '+race.track.short+'</p><h2>RACE COMPLETE</h2><div class="place">'+ordinal(race.rank)+' <span>PLACE</span>'+(race.rank===1?trophy:'')+'</div>'+
        '<div class="result-metrics">'+row('TOTAL',formatTime(car.finished))+row('BEST LAP',formatTime(car.bestLap))+row('TOP SPEED',Math.round(car.topSpeed)+' KM/H')+'</div>'+
        '<div class="lap-splits">'+car.laps.map((time,i)=>row('L'+(i+1),formatTime(time))).join('')+'</div>'+
        '<ol class="standings">'+order.map((driver,i)=>'<li class="'+(driver.id===0?'you':'')+'"><span>'+String(i+1).padStart(2,'0')+'</span><i style="background:'+driver.color+'"></i><b>'+driver.name+'</b><span>'+(driver.finished==null?'DNF':i===0?formatTime(driver.finished):'+'+(driver.finished-leader.finished).toFixed(3)+'s')+'</span></li>').join('')+'</ol>'+
        '<div class="points"><small>CHAMPIONSHIP POINTS</small><b>'+race.championshipPoints+' PTS</b><span>+'+RACE_POINTS[race.rank-1]+' THIS RACE</span></div>'+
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
