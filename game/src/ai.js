/** Rivals scan apex braking zones, pick passing lines and close gaps with bounded pack pacing. */
import { angleDelta, clamp, mix, wrap } from './config.js';
import { atDistance } from './tracks.js';

export function rivalControls(car, field, track, leader, dt) {
  const p = car.projection;
  const speed = car.speed;
  if (car.launching) return { steer:clamp(angleDelta(p.angle,car.angle)*2,-1,1), throttle:1, brake:0, handbrake:false, boost:false };
  const gain = [0,0.98,0.95,1.01,0.96,0.995][car.id] || 0.98;
  let lane = Math.sin(p.s / 240 + car.id * 1.69) * 14 + (car.id % 2 ? -8 : 8);
  let trafficLimit = Infinity;
  for (const other of field) {
    if (other === car) continue;
    const ahead = wrap(other.projection.s - p.s, track.length);
    const offset = other.projection.offset - p.offset;
    if (ahead < 105 && ahead > 0 && Math.abs(offset) < 28) {
      lane = clamp(other.projection.offset + (p.offset > other.projection.offset ? 35 : -35), -48, 48);
      if (ahead < 55 && Math.abs(offset) < 13) trafficLimit = Math.min(trafficLimit,other.speed + 12);
    }
  }
  car.lane = mix(car.lane ?? p.offset, lane, dt * 2.1);
  const target = atDistance(track,p.s + 34 + speed * 0.24,car.lane);
  const aim = Math.atan2(target.y - car.y,target.x - car.x);
  const next = atDistance(track,p.s + 32);
  const steer = clamp(angleDelta(aim,car.angle) * 2.25 + next.curve * speed * 0.26,-1,1);
  const gap = Math.max(0,leader - car.progress);
  const pace = gain + clamp(gap / 1800,0,0.135);
  car.pace = pace;
  let targetSpeed = Math.min(car.spec.max * pace + 3,trafficLimit);
  for (let distance = 24; distance <= 246; distance += 16) {
    const bend = Math.abs(atDistance(track,p.s + distance).curve);
    const cornerSpeed = Math.sqrt(378 * car.spec.grip / (car.spec.weight * Math.max(0.001,bend))) * pace;
    targetSpeed = Math.min(targetSpeed, Math.sqrt(cornerSpeed ** 2 + 2 * 202 * Math.max(0,distance - 20)));
  }
  if (Math.abs(p.offset) > track.width * 0.40) targetSpeed *= 0.79;
  if (car.finished) targetSpeed = Math.min(targetSpeed,135);
  return {
    steer,
    throttle: clamp((targetSpeed - speed) / 28,0,1),
    brake: clamp((speed - targetSpeed - 4) / 37,0,1),
    handbrake: false,
    boost: !car.finished && gap > 55 && Math.abs(next.curve) < 0.0025 && car.boost > 0.25,
  };
}
