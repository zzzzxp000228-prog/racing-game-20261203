/** Arc-length Catmull–Rom circuits with braking boards, alternating apexes and sector gates. */
import { angleDelta, clamp, mix, wrap } from './config.js';

const CIRCUITS = [
  {
    name: 'Solstice Coast GP', short: 'SOLSTICE COAST', region: 'COASTAL GRAND PRIX', theme: 'coast', width: 152,
    note: 'Brake at the 100 board, then unwind the wheel through the lighthouse S.',
    points: [[1390,1559],[1680,1553],[1855,1492],[1945,1362],[2060,1310],[2205,1340],[2315,1270],[2332,1100],[2220,910],[1960,790],[1660,770],[1460,630],[1210,625],[1030,790],[750,830],[550,1010],[600,1270],[830,1490],[1040,1550]],
    runoff: [2,3,4,5,6,7,11,13,16], stands: [[1550,1691,0],[1190,1691,0]], barriers: [3,5,6,7,8,16], braking: [2,5,7,12],
  },
  {
    name: 'Redwood Switchback', short: 'REDWOOD SWITCHBACK', region: 'ALPINE TIME TRIAL PARK', theme: 'forest', width: 139,
    note: 'Tight direction changes through the pines. Keep the rear settled.',
    points: [[1350,1680],[1675,1675],[1920,1510],[1850,1260],[1570,1170],[1420,1000],[1580,850],[1910,930],[2050,690],[1810,455],[1400,510],[1030,580],[715,470],[540,730],[740,980],[760,1240],[950,1510],[1060,1680]],
    runoff: [2,5,8,12,13], stands: [[1400,1810,0],[1090,1810,0]], barriers: [3,5,8,9,13], braking: [3,5,8,13],
  },
  {
    name: 'Harbor Nightfall', short: 'HARBOR NIGHTFALL', region: 'NIGHT DOCKS INVITATIONAL', theme: 'harbor', width: 144,
    note: 'Close walls, floodlit straights and a slow dockside hairpin.',
    points: [[1280,1470],[1690,1470],[2020,1470],[2210,1330],[2150,1160],[1860,1140],[1550,1140],[1420,915],[1575,700],[1910,705],[2100,610],[1950,435],[1430,450],[1030,430],[835,620],[870,930],[655,1080],[635,1310],[900,1460]],
    runoff: [3,4,7,10,16], stands: [[1510,1610,0],[1120,1610,0]], barriers: [2,3,4,7,10,12,16,17], braking: [3,7,10,17],
  },
];

function spline(points, i, t) {
  return [0, 1].map(axis => {
    const a = points[wrap(i - 1, points.length)][axis];
    const b = points[i][axis];
    const c = points[(i + 1) % points.length][axis];
    const d = points[(i + 2) % points.length][axis];
    return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  });
}

function buildCircuit(spec, id) {
  const raw = [];
  let length = 0;
  for (let i = 0; i < spec.points.length; i++) {
    for (let j = 0; j < 64; j++) {
      const [x, y] = spline(spec.points, i, j / 64);
      if (raw.length) length += Math.hypot(x - raw.at(-1).x, y - raw.at(-1).y);
      raw.push({ x, y, s: length, segment: i, phase: j / 64 });
    }
  }
  length += Math.hypot(raw[0].x - raw.at(-1).x, raw[0].y - raw.at(-1).y);
  raw.push({ ...raw[0], s: length });
  const count = Math.ceil(length / 8);
  const step = length / count;
  const samples = [];
  for (let i = 0, j = 0; i < count; i++) {
    const s = i * step;
    while (raw[j + 1].s < s) j++;
    const a = raw[j], b = raw[j + 1];
    const t = (s - a.s) / (b.s - a.s);
    const angle = Math.atan2(b.y - a.y, b.x - a.x);
    samples.push({ x: mix(a.x,b.x,t), y: mix(a.y,b.y,t), s, angle, nx: -Math.sin(angle), ny: Math.cos(angle), segment: a.segment, phase: a.phase });
  }
  samples.forEach((point, i) => {
    point.curve = angleDelta(samples[(i + 3) % count].angle, samples[wrap(i - 3, count)].angle) / (6 * step);
    point.wall = spec.width / 2 + (spec.barriers.includes(point.segment) ? (id === 2 ? 23 : 37) : 66);
  });
  return { ...spec, id, length, step, samples, grid: samples[0], checkpoints: [0.25,0.5,0.75,1].map(f => length * f), minimap: samples.filter((_, i) => i % 5 === 0) };
}

export const TRACKS = CIRCUITS.map(buildCircuit);

export function apexBrakingBoards(track) {
  return track.braking.flatMap(segment => {
    const corner = track.samples.find(p => p.segment === segment && p.phase >= .17);
    return [100, 50].map(label => ({
      label, pose: atDistance(track, corner.s - label * 1.4, -Math.sign(corner.curve || -1) * (track.width / 2 + 28)),
    }));
  });
}

export function atDistance(track, distance, offset = 0) {
  const index = wrap(distance, track.length) / track.step;
  const a = track.samples[Math.floor(index)], b = track.samples[(Math.floor(index) + 1) % track.samples.length];
  const t = index % 1;
  return { ...a, x: mix(a.x,b.x,t) + a.nx * offset, y: mix(a.y,b.y,t) + a.ny * offset };
}

export function projectOnTrack(track, x, y, hint) {
  const n = track.samples.length;
  const from = hint == null ? 0 : hint - 24;
  const to = hint == null ? n - 1 : hint + 24;
  let best = Infinity, index = 0;
  for (let i = from; i <= to; i++) {
    const wrapped = wrap(i, n);
    const p = track.samples[wrapped];
    const d = (x - p.x) ** 2 + (y - p.y) ** 2;
    if (d < best) { best = d; index = wrapped; }
  }
  const p = track.samples[index];
  const offset = (x - p.x) * p.nx + (y - p.y) * p.ny;
  const advance = (x - p.x) * p.ny - (y - p.y) * p.nx;
  return { ...p, index, offset, s: wrap(p.s + clamp(advance, -track.step, track.step), track.length) };
}
