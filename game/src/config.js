/** Fixed 120 Hz simulation, slipstream speed ceiling and surface-specific tire grip. */
export const DRAFT_SPEED_BONUS = 35;
export const RACE_POINTS = [25, 18, 15, 12, 10, 8];
export const RACE_NUMBERS = [7, 14, 22, 3, 88, 51];
export const STEP = 1 / 120;
export const LAPS = 3;
export const UNITS_PER_KMH = 1.4;
export const TAU = Math.PI * 2;
export const FIELD = ['YOU', 'M. VEGA', 'N. SATO', 'I. REYES', 'A. BRUNO', 'J. VALE'];

export const SURFACES = {
  asphalt: { grip: 1, drag: 0.10 },
  kerb: { grip: 0.82, drag: 0.28 },
  gravel: { grip: 0.47, drag: 1.08 },
  verge: { grip: 0.58, drag: 0.83 },
};

export const THEMES = {
  coast: { land: '#a7ad76', turf: '#bfc290', shade: '#728b60', road: '#646967', edge: '#797d74', gravel: '#c6a57d', kerb: '#bf4b38', stripe: '#f6e9cf', shadow: '#2a443b', foliage: '#526e55', light: '#f9d99e', accent: '#d4ab72' },
  forest: { land: '#687e63', turf: '#8e9b70', shade: '#3d5a51', road: '#535d58', edge: '#727d6e', gravel: '#b4a98a', kerb: '#b45540', stripe: '#ded8bd', shadow: '#203d38', foliage: '#315947', light: '#e3d8aa', accent: '#b98b62' },
  harbor: { land: '#374b59', turf: '#4a5e64', shade: '#2e4252', road: '#3b4652', edge: '#596378', gravel: '#656575', kerb: '#ae574f', stripe: '#ded7c9', shadow: '#182632', foliage: '#3a5660', light: '#ffd5a3', accent: '#c58e66' },
};

export const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
export const mix = (a, b, weight) => a + (b - a) * weight;
export const wrap = (value, size) => (value % size + size) % size;
export const angleDelta = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

export function seededRandom(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
