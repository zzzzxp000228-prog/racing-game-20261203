/** Deterministic race situations rendered by the same camera, HUD and effects as play. */
import { UNITS_PER_KMH } from './config.js';
import { atDistance, TRACKS } from './tracks.js';
import { createRace } from './race.js';
import { placeCar } from './physics.js';
import { celebrate, createParticles, emitSmoke, emitSparks, markRubber } from './particles.js';

function distanceAt(track,segment,phase) {
  return track.samples.find(p=>p.segment===segment&&p.phase>=phase).s;
}

function burnIn(fx,track,s,offset,turn,night) {
  const random=fx.random;
  for(const lane of [-1,1]){
    let previous=null;
    for(let i=0;i<=32;i++){
      const back=night?178-i*4.95:314-i*9.25;
      const p=atDistance(track,s-back,offset+lane*8+turn*Math.min(back,176)*.19+Math.sin(i*.13)*2);
      if(previous) markRubber(fx,previous,p,.61+i*.0045);
      previous=p;
    }
  }
  for(let i=0;i<(night?59:43);i++){
    const back=18+random()*150;
    const p=atDistance(track,s-back,offset+turn*back*.24+(random()-.5)*44);
    emitSmoke(fx,p.x,p.y,0,0,5+random()*13+back*.027);
    fx.motes.at(-1).life *= .65+random()*.35;
  }
  if(night){
    const wall = atDistance(track,s-21,offset-7);
    emitSparks(fx,wall.x,wall.y,wall.angle+Math.PI,45);
    for(const m of fx.motes.filter(m=>m.kind==='spark')){
      const age=random()*.27;
      m.x+=m.dx*age;m.y+=m.dy*age;m.life-=age;
    }
  }
}

export function createShowcase(name){
  if(!['cover','grid-start','night-hairpin','finish'].includes(name)) return null;
  const night=name==='night-hairpin';
  const track=TRACKS[night?2:0];
  const race=createRace(track,night?1:0);
  const fx=createParticles(2026);
  const car=race.player;
  fx.clock=3.55;
  if(name==='grid-start'){
    race.countdown=3.7;race.lights=5;
    return {race,fx,view:{x:track.grid.x-121,y:track.grid.y-3,zoom:1.31}};
  }
  if(name==='finish'){
    race.state='finished';race.rank=1;race.elapsed=49.284;
    car.lap=3;car.bestLap=15.892;car.topSpeed=221;
    for(const [id,driver] of race.field.entries()){
      driver.finished=49.284+[0,.491,.856,1.152,1.673,2.134][id];
      placeCar(driver,track,track.length*3+([23,-63,-90,-148,-176,-227][id]),[7,-34,33,-39,33,0][id],(id?173:208));
    }
    celebrate(fx,car,track);
    return {race,fx,view:{x:track.grid.x-101,y:track.grid.y-7,zoom:1.24}};
  }
  const s=night?distanceAt(track,3,.70):distanceAt(track,3,.46);
  const offset=night?-85:18;
  race.state='racing';race.rank=night?3:2;race.elapsed=34.672;
  car.lap=2;car.bestLap=night?22.361:16.361;car.boost=.71;
  const lead=night?[-17,66,123,-90,-170,-290]:[0,66,-42,-124,-245,-340];
  for(const [id,driver] of race.field.entries()){
    const lane=night?[offset,17,-20,8,-21,31][id]:[offset,-20,-32,38,-22,20][id];
    placeCar(driver,track,track.length+s+lead[id],lane,(id===0?(night?111:184):155+id*6)*UNITS_PER_KMH,id===0?(night?-.27:-.31):.015);
    driver.brake=night?(id===0?1:.42):id===2?.48:0;
  }
  car.boosting=!night;
  burnIn(fx,track,s+(night?-17:0),offset,night?.055:-.63,night);
  for(const driver of race.field.slice(1,3)){
    const rear=atDistance(track,driver.progress-42,driver.projection.offset);
    emitSmoke(fx,rear.x,rear.y,0,0,11);
  }
  return {race,fx,view:night?{x:2140,y:1290,zoom:1.19}:{x:2190,y:1335,zoom:1.24}};
}
