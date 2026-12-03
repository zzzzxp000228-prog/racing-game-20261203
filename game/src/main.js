/** Desktop entry point driving fixed-timestep physics, broadcast telemetry and championship scoring. */
import { createAudio } from './audio.js';
import { RACE_POINTS, STEP } from './config.js';
import { bindInput } from './input.js';
import { createHud, gauges } from './hud.js';
import { celebrate, createParticles, updateParticles } from './particles.js';
import { createRace, recoverCar, updateRace } from './race.js';
import { createRenderer } from './renderer.js';
import { createShowcase } from './shots.js';
import { TRACKS } from './tracks.js';

const menu={track:0,car:0};
let championshipPoints=0;
const canvas=document.querySelector('#world');
const renderer=createRenderer(canvas);
const audio=createAudio();
const query=new URLSearchParams(location.search);
let showcase=createShowcase(query.get('shot'));
let race=showcase?.race ?? createRace(TRACKS[0],0);
let fx=showcase?.fx ?? createParticles(804);
let page=showcase?(race.state==='finished'?'finish':'live'):'title';
let clock=0,previous=performance.now(),hudClock=0;
const hud=createHud(document.querySelector('#telemetry'),document.querySelector('#overlay'),action);
const readInput=bindInput(action);
const titleView=()=>({ x:race.track.grid.x-112, y:race.track.grid.y-14, zoom:1.13 });

function prepareRace(nextPage) {
  race=createRace(TRACKS[menu.track],menu.car,championshipPoints);
  fx=createParticles(804+menu.track);
  renderer.snap();
  page=nextPage;
  clock=0;
  if(page==='live') canvas.focus();
}

function action(command,value) {
  if(showcase){
    if(page!=='finish'||!['rematch','next','garage'].includes(command)) return;
    menu.track=race.track.id;
    menu.car=race.carIndex;
    showcase=null;
    previous=performance.now();
    requestAnimationFrame(frame);
  }
  if(command==='mute'){hud.mute(audio.toggle());return;}
  if(command==='reset'&&page==='live') recoverCar(race);
  if(command==='pause'){
    if(page==='live') page='paused';
    else if(page==='paused'){page='live';canvas.focus();}
  }
  if(command==='garage') prepareRace('title');
  if(command==='track'||command==='car'){menu[command]=value;prepareRace('title');}
  if(['start','rematch','next'].includes(command)){
    audio.unlock();
    if(command==='next') menu.track=(menu.track+1)%TRACKS.length;
    prepareRace('live');
  }
}

function frame(now){
  const dt=Math.min(Math.max(0,(now-previous)/1000),0.075);
  previous=now;
  if(!showcase&&page==='live'){
    clock+=dt;
    const input=readInput();
    while(clock>=STEP){
      updateRace(race,input,STEP);
      updateParticles(fx,race,STEP);
      for(const event of race.events.splice(0)){
        audio.cue(event);
        if(event==='finish') celebrate(fx,race.player,race.track);
      }
      clock-=STEP;
    }
    const {gear,rpm}=gauges(race.player);
    audio.update(race.player,race.state!=='finished',input.throttle,gear,rpm);
    if(race.state==='finished') {
      championshipPoints+=RACE_POINTS[race.rank-1];
      race.championshipPoints=championshipPoints;
      if(!fx.motes.some(mote=>mote.kind==='confetti')) celebrate(fx,race.player,race.track);
      page='finish';
    }
  } else if(!showcase) {
    audio.update(race.player,false,0,1,0);
  }
  renderer.draw(race,fx,dt,showcase?.view ?? (page==='title'?titleView():null));
  hudClock+=dt;
  if(hudClock>=1/28||showcase){
    hud.draw(race,page,menu,hudClock,!!showcase);
    hudClock=0;
  }
  if(!showcase) requestAnimationFrame(frame);
}

canvas.tabIndex=-1;
canvas.style.outline='none';
if(showcase) {
  const drawShot=()=>requestAnimationFrame(frame);
  window.addEventListener("resize",drawShot);
  drawShot();
}
else {
  hud.draw(race,page,menu,0,false);
  requestAnimationFrame(frame);
}
