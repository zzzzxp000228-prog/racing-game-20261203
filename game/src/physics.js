/** Pacejka-lite slip-angle grip, trail-braking weight transfer and slipstream wakes. */
import { angleDelta, clamp, DRAFT_SPEED_BONUS, mix, SURFACES, wrap } from './config.js';
import { atDistance, projectOnTrack } from './tracks.js';

export function tireSlipForce(slip, stiffness, limit) {
  const demand = -slip * stiffness / limit;
  return limit * demand / (1 + demand ** 6) ** (1 / 6);
}

export function placeCar(car, track, progress, offset, speed = 0, yaw = 0) {
  const p = atDistance(track, progress, offset);
  car.x = p.x;
  car.y = p.y;
  car.angle = p.angle + yaw;
  car.vx = Math.cos(p.angle) * speed;
  car.vy = Math.sin(p.angle) * speed;
  car.speed = speed;
  car.hint = null;
  car.projection = projectOnTrack(track, car.x, car.y);
  car.progress = progress;
  car.steer = 0;
  car.slip = 0;
  car.driftCharge = 0;
  car.trailBraking = false;
  car.scrape = 0;
}

export function slipstreamWake(car, field, track) {
  if (car.speed < 115) return 0;
  let tow = 0;
  for (const other of field) {
    if (other === car || other.finished) continue;
    const gap = wrap(other.projection.s - car.projection.s, track.length);
    const offset = Math.abs(other.projection.offset - car.projection.offset);
    if (gap > 33 && gap < 170 && offset < 24 && Math.abs(angleDelta(car.projection.angle, other.projection.angle)) < 0.46) {
      tow = Math.max(tow,(1 - (gap - 33) / 137) * (1 - offset / 24));
    }
  }
  return tow;
}

export function integrateCar(car, controls, field, track, dt) {
  const { spec } = car;
  const p = car.projection;
  const edge = Math.abs(p.offset) - track.width / 2;
  const surface = SURFACES[edge < -2 ? 'asphalt' : edge < 9 ? 'kerb' : track.runoff.includes(p.segment) ? 'gravel' : 'verge'];
  const frontX = Math.cos(car.angle), frontY = Math.sin(car.angle);
  const forward = car.vx * frontX + car.vy * frontY;
  const lateral = car.vy * frontX - car.vx * frontY;
  const speed = Math.hypot(car.vx, car.vy);
  const brake = controls.brake;
  const handbrake = controls.handbrake;
  const slip = Math.atan2(lateral, Math.max(28, Math.abs(forward)));
  const load = 1 + brake * 0.22 - controls.throttle * 0.06;
  const grip = spec.grip * surface.grip;
  const steering = mix(car.steer, controls.steer, Math.min(1, dt * 11));
  const authority = (1.88 - 0.64 * clamp(speed / 330, 0, 1)) * spec.steer;
  const direction = forward < -4 ? -1 : 1;
  const yawRate = steering * authority * grip * load * direction * clamp(speed / 65, 0, 1) * (handbrake ? 1.30 : 1);
  car.angle = Math.atan2(Math.sin(car.angle + yawRate * dt),Math.cos(car.angle + yawRate * dt));
  const newX = Math.cos(car.angle), newY = Math.sin(car.angle);
  const slide = handbrake ? 0.40 : 1 - brake * Math.abs(steering) * 0.15;
  const tire = tireSlipForce(slip, speed * (handbrake ? 2.9 : 6.8), 455 * grip * slide / spec.weight);
  car.driftCharge = speed > 108 && Math.abs(slip) > 0.18 && edge < 8 && car.boost < 1 ? Math.abs(slip) * 0.47 * (spec.shape === 'rs' ? 1.3 : 1) : 0;
  car.boost = clamp(car.boost + car.driftCharge * dt, 0, 1);
  car.trailBraking = speed > 110 && brake > .14 && Math.abs(steering) > .27 && edge < 7;
  car.draft = slipstreamWake(car, field, track);
  car.boosting = controls.boost && controls.throttle > 0 && car.boost > 0.01;
  if (car.boosting) car.boost = Math.max(0, car.boost - dt * 0.42);
  const vmax = (spec.max + car.draft * DRAFT_SPEED_BONUS + (car.boosting ? 44 : 0)) * (car.pace || 1);
  const drive = controls.throttle * (spec.power * (1 - 0.68 * clamp(forward / vmax, 0, 1)) + (car.boosting ? 125 : 0));
  const reverse = brake > 0 && forward < 5 && !controls.throttle && speed < 26;
  const braking = reverse ? brake * 62 : brake * spec.brake * clamp(forward / 27, -1, 1);
  const drag = surface.drag * (1 - car.draft * 0.30) + 0.065 + Math.abs(slip) * 0.24;
  const force = drive - braking - (handbrake ? Math.max(0, forward) * 0.63 : 0) - Math.max(0, forward - vmax) * 4.8;
  car.vx += (newX * force - newY * tire - car.vx * drag) * dt;
  car.vy += (newY * force + newX * tire - car.vy * drag) * dt;
  car.x += car.vx * dt;
  car.y += car.vy * dt;
  car.projection = projectOnTrack(track, car.x, car.y, p.index);
  car.scrape = 0;
  const wall = car.projection;
  const penetration = Math.abs(wall.offset) - wall.wall + 11;
  if (penetration > 0) {
    const sign = Math.sign(wall.offset);
    car.x -= wall.nx * sign * penetration;
    car.y -= wall.ny * sign * penetration;
    const normal = (car.vx * wall.nx + car.vy * wall.ny) * sign;
    if (normal > 0) {
      const retainedSpeed = 1 - Math.min(0.16, normal * 0.002);
      car.vx = (car.vx - wall.nx * sign * normal * 1.30) * retainedSpeed;
      car.vy = (car.vy - wall.ny * sign * normal * 1.30) * retainedSpeed;
      car.scrape = normal + speed * 0.25;
    }
    car.projection = projectOnTrack(track, car.x, car.y, wall.index);
  }
  const delta = wrap(car.projection.s - p.s + track.length / 2, track.length) - track.length / 2;
  car.progress += clamp(delta,-speed * dt - 4,speed * dt + 4);
  car.speed = Math.hypot(car.vx, car.vy);
  car.brake = brake;
  car.steer = steering;
  car.slip = slip;
  car.onRoad = edge < 9;
}

export function resolveCarContacts(field) {
  for (let i = 0; i < field.length; i++) {
    const a = field[i];
    for (const b of field.slice(i + 1)) {
      const dx = b.x - a.x, dy = b.y - a.y;
      if (Math.abs(dx) > 59 || Math.abs(dy) > 59) continue;
      const heading = a.angle + angleDelta(b.angle, a.angle) * 0.5;
      const alongX = Math.cos(heading), alongY = Math.sin(heading);
      const along = (dx * alongX + dy * alongY) / 51;
      const across = (dy * alongX - dx * alongY) / 27;
      const distance = Math.hypot(along,across);
      if (distance >= 1) continue;
      const nx = distance < 0.001 ? -alongY : dx / Math.hypot(dx,dy);
      const ny = distance < 0.001 ? alongX : dy / Math.hypot(dx,dy);
      const push = (1 - distance) * 9;
      a.x -= nx * push;
      a.y -= ny * push;
      b.x += nx * push;
      b.y += ny * push;
      const closing = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (closing < 0) continue;
      a.vx -= nx * closing * 0.51;
      a.vy -= ny * closing * 0.51;
      b.vx += nx * closing * 0.51;
      b.vy += ny * closing * 0.51;
    }
  }
}
