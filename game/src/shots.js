/** Deterministic in-engine replay views of a coastal draft, lights-out launch, wall scrape and photo finish. */
import { STEP, UNITS_PER_KMH } from './config.js';
import { atDistance, TRACKS } from './tracks.js';
import { createRace, updateRace } from './race.js';
import { placeCar, slipstreamWake } from './physics.js';
import { celebrate, createParticles, emitSmoke, emitSparks, markRubber, updateParticles } from './particles.js';

function distanceAt(track,segment,phase) {
  return track.samples.find(p=>p.segment===segment&&p.phase>=phase).s;
}

function sketchDrift(fx,track,s,lane,bend,length) {
  const {random}=fx;
  for(const tire of [-9,9]){
    let previous=null;
    for(let i=0;i<=44;i++){
      const back=length-i*(length-24)/44;
      const p=atDistance(track,s-back,lane+tire+bend*Math.min(back,188)*.15+Math.sin(i*.2)*2);
      if(previous) markRubber(fx,previous,p,.7+i*.0035);
      previous=p;
    }
  }
  for(let i=0;i<51;i++){
    const back=24+random()*157;
    const p=atDistance(track,s-back,lane+bend*back*.16+(random()-.5)*47);
    emitSmoke(fx,p.x,p.y,0,0,8+random()*15+back*.035);
    fx.motes.at(-1).life *= .51+random()*.48;
  }
}

function launchShot(race,fx) {
  const input={throttle:1,brake:0,steer:0,handbrake:false,boost:false};
  const {track}=race;
  race.countdown=3.9;race.lights=5;
  for(let i=0;i<133;i++){
    updateRace(race,input,STEP);
    updateParticles(fx,race,STEP);
  }
  return {race,fx,view:{x:track.grid.x-19,y:track.grid.y-16,zoom:1.15}};
}

function finishShot(race,fx) {
  const {player:car,track}=race;
  race.state='finished';race.rank=1;race.elapsed=53.284;race.championshipPoints=25;
  car.lap=3;car.laps=[17.789,17.094,17.851];car.bestLap=17.094;car.topSpeed=224;
  for(const [id,driver] of race.field.entries()){
    driver.finished=race.elapsed+[0,.184,.621,.894,1.529,1.944][id];
    placeCar(driver,track,track.length*3+([10,-18,-89,-142,-188,-237][id]),[27,-31,-28,27,-33,27][id],id?191:236,id?.017:-.05);
  }
  for(let i=0;i<24;i++){
    const p=atDistance(track,-21-i*3.7,27+(fx.random()-.5)*28);
    emitSmoke(fx,p.x,p.y,0,0,8+fx.random()*9);
  }
  celebrate(fx,car,track);
  return {race,fx,view:{x:track.grid.x-101,y:track.grid.y-21,zoom:1.13}};
}

export function createShowcase(name){
  if(!['cover','grid-start','night-hairpin','finish'].includes(name)) return null;
  const night=name==='night-hairpin',track=TRACKS[night?2:0];
  const race=createRace(track,night?1:0),fx=createParticles(2026);
  const car=race.player;
  fx.clock=3.55;
  if(name==='grid-start') return launchShot(race,fx);
  if(name==='finish') return finishShot(race,fx);

  const s=night?distanceAt(track,3,.61):distanceAt(track,4,.51);
  const lane=night?-50:13;
  race.state='racing';race.rank=night?3:2;race.elapsed=night?43.672:37.672;
  car.lap=2;car.bestLap=night?22.361:17.361;car.boost=.71;
  car.split={number:night?2:1,time:night?5.71:4.72,delta:night?-.197:-.380,at:race.elapsed-.4};
  const gaps=night?[0,113,163,-47,-135,-232]:[0,60,-31,-111,-208,-337];
  for(const [id,driver] of race.field.entries()){
    const offset=night?[lane,-23,19,84,2,-28][id]:[lane,15,-34,46,-12,30][id];
    const speed=(night?[123,139,146,128,147,173]:[206,215,196,193,201,199])[id]*UNITS_PER_KMH;
    placeCar(driver,track,track.length+s+gaps[id],offset,speed,id===0?(night?-.29:-.32):.016);
    driver.brake=night?[.9,.47,.55,.95,.8,.44][id]:[.18,0,.64,.3,0,.52][id];
  }
  car.boosting=!night;
  car.driftCharge=night?.16:.23;
  car.draft=night?0:slipstreamWake(car,race.field,track);
  sketchDrift(fx,track,s,lane,night?.45:-.67,night?163:303);

  if(night){
    const rival=race.field[3];
    const contact=atDistance(track,rival.progress-18,rival.projection.wall-1);
    emitSparks(fx,contact.x,contact.y,rival.angle+Math.PI,55);
    for(const mote of fx.motes.filter(m=>m.kind==='spark')){
      const age=fx.random()*.19;
      mote.x+=mote.dx*age;mote.y+=mote.dy*age;mote.life-=age;
    }
  }
  return {race,fx,view:night?{x:2100,y:1263,zoom:.91}:{x:1930,y:1360,zoom:.93}};
}
