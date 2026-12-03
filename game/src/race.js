/** Five-light launch, ordered sector gates, lap splits and six-driver photo-finish classification. */
import { LAPS, FIELD, RACE_NUMBERS, clamp, UNITS_PER_KMH } from './config.js';
import { CARS, RIVAL_COLORS } from './cars.js';
import { integrateCar, placeCar, resolveCarContacts } from './physics.js';
import { rivalControls } from './ai.js';

export function createRace(track, carIndex, championshipPoints = 0) {
  const field = FIELD.map((name,id) => {
    const spec = CARS[id === 0 ? carIndex : (id + carIndex) % CARS.length];
    const [color,trim] = id === 0 ? [spec.color,spec.trim] : RIVAL_COLORS[id - 1];
    const car = { id, name, spec, color, trim, number: RACE_NUMBERS[id], boost: id === 0 ? 0.26 : 0.18,
      brake: 0, lap: 1, nextGate: 0, laps: [], bestSections: [], lastLap: 0, bestLap: Infinity, lastSector: 0, started: 0, topSpeed: 0, finished: null };
    const slot = [3,0,1,2,4,5][id];
    placeCar(car,track,-79 - Math.floor(slot / 2) * 74 - (slot % 2) * 19,slot % 2 ? 37 : -37);
    return car;
  });
  return { track, carIndex, field, player: field[0], state: 'countdown', elapsed: 0, countdown: 0, lights: 0, green: 0,
    finishers: [], finishDelay: 0, events: [], rank: 4, championshipPoints };
}

export function standings(race) {
  return [...race.field].sort((a,b) => (a.finished ?? Infinity) - (b.finished ?? Infinity) || b.progress - a.progress || a.id - b.id);
}

function updateTiming(race, car, dt) {
  if (car.finished !== null) return;
  car.topSpeed = Math.max(car.topSpeed,car.speed / UNITS_PER_KMH);
  const { track } = race;
  if (!car.crossedStart && car.progress >= 0) {
    car.crossedStart = true;
    car.started = race.elapsed;
    car.lastSector = race.elapsed;
  }
  if (!car.crossedStart) return;
  const checkpoint = track.checkpoints[car.nextGate % 4] + Math.floor(car.nextGate / 4) * track.length;
  if (car.progress < checkpoint) return;
  const time = race.elapsed - dt * clamp((car.progress - checkpoint) / Math.max(1,car.speed * dt),0,1);
  const sector = car.nextGate % 4;
  const split = time - car.lastSector;
  const previousBest = car.bestSections[sector];
  car.bestSections[sector] = Math.min(split,previousBest ?? Infinity);
  car.split = { number:sector+1, time:split, delta:previousBest==null?null:split-previousBest, at:time };
  car.lastSector = time;
  car.nextGate++;
  if (car.nextGate % 4 !== 0) return;
  car.lastLap = time - car.started;
  car.laps.push(car.lastLap);
  car.bestLap = Math.min(car.bestLap,car.lastLap);
  car.started = time;
  if (car.nextGate === LAPS * 4) {
    car.finished = time;
    race.finishers.push(car);
    if (car === race.player) {
      race.state = 'cooldown';
      race.events.push('finish');
    }
  } else {
    car.lap++;
    if (car === race.player) race.events.push('lap');
  }
}

export function recoverCar(race) {
  const car = race.player;
  if (race.state !== 'racing') return;
  const gate = car.nextGate ? (car.nextGate % 4 === 0 ? race.track.length : race.track.checkpoints[(car.nextGate - 1) % 4]) + Math.floor((car.nextGate - 1) / 4) * race.track.length : car.crossedStart ? 0 : -79;
  placeCar(car,race.track,Math.max(gate,car.progress - 58),0,42);
  car.boost = Math.max(0,car.boost - 0.16);
}

export function updateRace(race, input, dt) {
  if (race.state === 'countdown') {
    race.countdown += dt;
    const lights = clamp(Math.floor((race.countdown - 0.45) / 0.64) + 1,0,5);
    if (lights > race.lights) race.events.push('light');
    race.lights = lights;
    if (race.countdown >= 3.91) {
      race.state = 'racing';
      race.green = 1.4;
      race.events.push('go');
    }
    return;
  }
  if (race.state !== 'racing' && race.state !== 'cooldown') return;
  race.elapsed += dt;
  race.green = Math.max(0,race.green - dt);
  const leader = Math.max(...race.field.filter(car => car.finished === null).map(car => car.progress));
  for (const car of race.field) {
    let controls = car === race.player && car.finished === null ? input : rivalControls(car,race.field,race.track,leader,dt);
    if (car === race.player && car.finished !== null) {
      controls = { ...controls, throttle: 0, brake: clamp(car.speed / 48,0,0.9), boost: false };
    }
    car.launching = race.green > 0 && controls.throttle > .65 && car.speed < 160;
    integrateCar(car,controls,race.field,race.track,dt);
    updateTiming(race,car,dt);
  }
  resolveCarContacts(race.field);
  race.rank = standings(race).indexOf(race.player) + 1;
  if (race.state === 'cooldown') {
    race.finishDelay += dt;
    if ((race.finishers.length === race.field.length && race.finishDelay > 1.2) || race.finishDelay > 14) race.state = 'finished';
  }
}
