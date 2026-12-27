import type { Swing } from '#engine';

/** Families of melee weapon. Each has moves of its own. A blade names its family with the `style` of its `slash` muzzle. */
export const STYLES = ['sword', 'katana', 'great', 'spear', 'scythe', 'whip', 'fist', 'twin', 'staff', 'reaper'] as const;
export type Style = (typeof STYLES)[number];

/**
 * An arm in five or six angles. Negative pitch swings it forward (-90 is straight ahead, -180 straight up), positive roll
 * moves it away from the body. A weapon at 88 is in line with the forearm, at 0 square to it. A twist of 90 lays the edge flat.
 */
export type Arm = readonly [pitch: number, roll: number, elbow: number, weapon: number, twist: number, wrist?: number];
/** Hip, knee and ankle of the left leg, the same of the right one, and how far they stand apart. */
export type Stance = readonly [number, number, number, number, number, number, number, right?: number];
interface More { off?: Arm; legs?: Stance; turn?: readonly [pitch: number, yaw: number, roll: number] }
/** Moment, the arm that strikes, and how far the chest turns and bends with it. Positive yaw is to the left. */
type Key = readonly [at: number, arm: Arm, yaw: number, pitch: number, more?: More];

const ARM = ['shoulderPitch', 'shoulderRoll', 'elbow', 'weaponPitch', 'wristTwist', 'wrist'] as const;
/** Part of a turn that the chest makes. The rest is give. */
const TWIST = 0.85;
const LEGS = ['L.hipPitch', 'L.knee', 'L.ankle', 'R.hipPitch', 'R.knee', 'R.ankle', 'L.hipRoll', 'R.hipRoll'] as const;

/**
 * Something a key leaves out stays as it was in the key before. The chest is what a mech hangs from, so to turn it over legs
 * that stay where they are, the whole unit turns and the waist turns back.
 */
export function clip(time: number, hit: number | readonly number[], ...keys: Key[]): Swing {
  const track = <T>(of: (m: More) => T | undefined) => { let last = keys.map(([, , , , m]) => m && of(m)).find((v) => v !== undefined); return last === undefined ? null : keys.map(([, , , , m]) => (last = (m && of(m)) ?? last)!); };
  const off = track((m) => m.off), legs = track((m) => m.legs), turn = track((m) => m.turn), arms = keys.map((k) => k[1]);
  const lay = (names: readonly string[], rows: readonly (readonly (number | undefined)[])[], or: (row: readonly (number | undefined)[]) => number) => Object.fromEntries(names.map((n, i) => [n, rows.map((r) => r[i] ?? or(r))]));
  const rest = { ...(off ? lay(ARM, off, () => 0) : {}), ...(legs ? lay(LEGS, legs, (r) => r[6]!) : {}) };
  return {
    time, hit, at: keys.map((k) => k[0]), limb: lay(ARM, arms, () => 0), body: { waistYaw: keys.map((k) => -TWIST * k[2]), waistPitch: keys.map((k) => -k[3]) },
    ...(off || legs ? { rest } : {}), turn: keys.map(([, , yaw, bend], i) => { const t = turn?.[i] ?? [0, 0, 0]; return [t[0] + bend, t[1] + TWIST * yaw, t[2]] as const; }),
  };
}

/* ---- where an arm can be ---- */

const ease: Arm = [-26, 6, -28, 34, 0];
const shoulder: Arm = [-168, 27, -84, -56, 12], top: Arm = [-178, 14, -92, -66, 0], front: Arm = [-58, 0, -6, 40, 20], low: Arm = [-14, 2, -4, 78, 0];
/** Across the body: past the left hip, wound up there with the back of the hand first, and at the height of the chest. */
const hipL: Arm = [-18, -15, -4, 72, 26], coil: Arm = [-34, -15, -48, 72, -60], chestL: Arm = [-80, -15, -10, 84, 64], coilL: Arm = [-84, -15, -86, 80, -82];
const outR: Arm = [-78, 100, -46, 62, 86], level: Arm = [-84, 22, -2, 88, 76], back: Arm = [-84, 34, -4, 88, -80], backR: Arm = [-78, 108, -12, 78, -74], highR: Arm = [-120, 78, -10, 66, -60], rising: Arm = [-80, 26, -4, 88, -66];
const cock: Arm = [44, 14, -130, 88, 0], stab: Arm = [-89, 2, -2, 88, 0], behind: Arm = [50, 24, -14, 70, 0], up: Arm = [-164, 10, -6, 86, 0], wide: Arm = [-84, 86, -4, 88, 82];
/** Fists. A weapon in the hand stays out of the way. */
const guard: Arm = [-62, 8, -118, 34, 0], chamber: Arm = [48, 16, -132, 34, 0], punch: Arm = [-91, -4, -2, 34, 0], swingOut: Arm = [-72, 92, -72, 34, 0], hook: Arm = [-90, -15, -54, 34, 0], drop: Arm = [26, 14, -84, 34, 0], upper: Arm = [-158, 2, -46, 34, 0], smash: Arm = [-34, -4, -6, 34, 0];
/** The other arm: for balance, close to the chest, or helping with the weight of something long. */
const poise: Arm = [24, 46, -40, 34, 0], tuck: Arm = [-46, 14, -98, 34, 0], fling: Arm = [36, 74, -16, 34, 0], help: Arm = [-74, -15, -30, 34, 0], helpUp: Arm = [-162, -8, -70, 34, 0], helpLow: Arm = [-24, -15, -14, 34, 0], helpR: Arm = [-72, -15, -74, 34, 0], helpL: Arm = [-72, 40, -40, 34, 0];

/* ---- and legs ---- */

/** Left foot ahead, right foot ahead, a long lunge on the right, low on both, and up on the toes. */
const left: Stance = [-32, 38, -6, 26, 14, -38, 14], right: Stance = [26, 14, -38, -32, 38, -6, 14], lungeR: Stance = [34, 18, -50, -72, 76, -4, 15], crouch: Stance = [-62, 92, -30, -54, 86, -30, 20], tall: Stance = [4, 6, 22, -14, 24, 18, 9];
const ball: Stance = [-94, 114, 20, -78, 108, 20, 10], trail: Stance = [16, 28, 50, 38, 50, 50, 9], split: Stance = [-62, 40, 20, 44, 52, 44, 12];
const kneeUp: Stance = [6, 14, -20, -112, 122, 20, 8], kick: Stance = [12, 14, -26, -106, 4, -8, 8], round: Stance = [8, 20, -26, -78, 12, 30, 10, 58], roundCock: Stance = [2, 22, -22, -78, 118, 30, 10, 52], axe: Stance = [10, 12, -22, -120, 2, 20, 8], stamp: Stance = [-30, 60, -30, -34, 36, -4, 10];

/**
 * Every swing by name. The rule for all of them: a wind-up that can be read, then most of the way in very little time, then a
 * follow-through that ends about where another one starts, so that they run into each other in many orders.
 */
export const clips = {
  /* -- one blade -- */
  down: clip(0.46, 0.47, [0, [-90, 22, -50, 0, 0], 0, 0, { off: poise, legs: left }], [0.2, shoulder, -26, -10], [0.33, [-172, 26, -88, -62, 14], -32, -14], [0.44, front, 18, 16, { off: tuck, legs: right }], [0.54, hipL, 36, 22], [0.78, [-18, -14, -14, 66, 20], 32, 16], [1, ease, 8, 4, { off: poise }]),
  up: clip(0.42, 0.44, [0, hipL, 30, 14, { off: tuck, legs: right }], [0.18, coil, 40, 18, { legs: crouch }], [0.3, coil, 42, 18], [0.41, rising, -4, 0, { off: fling, legs: left }], [0.52, highR, -30, -10], [0.76, [-122, 80, -24, 48, -36], -30, -10], [1, [-80, 44, -34, 24, 0], -12, -4]),
  level: clip(0.44, 0.42, [0, [-80, 60, -40, 30, 20], -14, 0, { off: help, legs: left }], [0.2, outR, -40, 2], [0.33, [-78, 106, -44, 62, 88], -46, 2], [0.43, level, 14, 6, { off: poise, legs: right }], [0.53, chestL, 46, 8], [0.78, [-66, -15, -30, 64, 40], 38, 6], [1, ease, 8, 0]),
  backhand: clip(0.4, 0.4, [0, chestL, 36, 4, { off: tuck, legs: right }], [0.18, coilL, 46, 4], [0.3, coilL, 48, 4], [0.4, back, 0, 4, { off: fling, legs: left }], [0.5, backR, -42, 2], [0.76, [-74, 92, -26, 60, -50], -38, 0], [1, [-60, 40, -34, 30, 0], -10, 0]),
  overhead: clip(0.74, 0.58, [0, [-60, 16, -40, 20, 0], 8, 0, { off: help, legs: left }], [0.22, [-150, 36, -72, -40, 0], -18, -14, { off: helpUp, legs: tall }], [0.46, top, -24, -22], [0.55, front, 6, 18, { off: helpLow, legs: lungeR }], [0.62, low, 14, 24], [0.84, low, 14, 22], [1, ease, 0, 6]),
  stab: clip(0.42, 0.46, [0, ease, 0, 0, { off: help, legs: left }], [0.24, cock, -34, 0, { off: help }], [0.36, [50, 14, -134, 88, 0], -40, 0], [0.47, stab, 34, 10, { off: fling, legs: lungeR }], [0.72, stab, 38, 10], [1, [-60, 10, -50, 60, 0], 6, 0]),
  riser: clip(0.54, 0.46, [0, ease, 0, 0, { off: tuck, legs: left }], [0.2, behind, -34, 20, { legs: crouch }], [0.33, [58, 26, -16, 74, -20], -38, 24], [0.44, [-90, 14, -4, 88, -60], 6, -6, { off: fling, legs: tall }], [0.54, [-166, 16, -4, 86, -50], 24, -22, { legs: trail }], [0.8, up, 20, -18], [1, [-130, 20, -40, 20, 0], 0, -6]),
  whirl: clip(0.62, 0.5, [0, [-80, 50, -40, 50, 60], -20, 0, { off: help, legs: left, turn: [0, 0, 0] }], [0.24, outR, -46, 6, { legs: crouch, turn: [0, -24, 0] }], [0.36, wide, -30, 6, { off: fling, turn: [0, 10, 0] }], [0.64, wide, 20, 6, { legs: right, turn: [0, 316, 0] }], [0.76, chestL, 40, 8, { turn: [0, 360, 0] }], [1, ease, 6, 0]),
  /** Straight through and out on the other side. */
  pass: clip(0.56, 0.4, [0, [-30, -10, -60, 60, -60], 30, 8, { off: tuck, legs: crouch }], [0.26, coilL, 50, 14, { legs: crouch }], [0.34, coilL, 50, 14], [0.42, back, -10, 12, { off: fling, legs: lungeR }], [0.5, backR, -46, 14], [0.86, backR, -46, 12], [1, ease, -8, 0]),
  /** The two halves of a dive: wound up for as long as it takes to come down, and what happens there. */
  perch: clip(3, 0.99, [0, [-120, 20, -60, 0, 0], 0, 0, { off: help, legs: trail, turn: [0, 0, 0] }], [0.06, top, -14, -22, { off: helpUp, legs: ball, turn: [16, 0, 0] }], [1, top, -14, -22]),
  crash: clip(0.62, 0.15, [0, top, -14, -20, { off: helpUp, legs: split }], [0.12, front, 8, 20, { off: helpLow, legs: crouch }], [0.2, low, 12, 25], [0.7, low, 12, 25], [1, ease, 0, 0, { legs: left }]),

  /* -- in the air -- */
  /** Falls through the cut with the whole body, tips back through the next, and goes over with the last one. */
  slant: clip(0.4, 0.47, [0, shoulder, -20, -8, { off: poise, legs: split, turn: [0, 0, 0] }], [0.3, [-174, 26, -88, -62, 14], -40, -18, { turn: [-10, -14, 12] }], [0.43, front, 16, 16, { off: fling, legs: trail, turn: [16, 12, -20] }], [0.54, hipL, 42, 24, { turn: [22, 24, -32] }], [0.8, hipL, 34, 16, { turn: [10, 12, -14] }], [1, ease, 8, 0, { turn: [0, 0, 0] }]),
  rebound: clip(0.38, 0.46, [0, hipL, 34, 14, { off: tuck, legs: trail, turn: [0, 0, 0] }], [0.3, coil, 48, 18, { turn: [8, 20, -14] }], [0.42, rising, -6, 0, { off: fling, legs: split, turn: [-8, -10, 20] }], [0.54, highR, -40, -14, { turn: [-16, -24, 34] }], [0.8, highR, -34, -10, { turn: [-6, -10, 14] }], [1, [-80, 44, -34, 24, 0], -10, 0, { turn: [0, 0, 0] }]),
  /** Once around like a top, tipped to one side. */
  corkscrew: clip(0.56, [0.38, 0.62], [0, outR, -30, 0, { off: help, legs: split, turn: [0, 0, 0] }], [0.22, outR, -46, 4, { turn: [6, -20, 16] }], [0.34, wide, -20, 4, { off: fling, legs: trail, turn: [10, 50, 24] }], [0.68, wide, 20, 6, { turn: [10, 330, 24] }], [0.8, chestL, 44, 8, { turn: [4, 360, 8] }], [1, ease, 8, 0, { turn: [0, 360, 0] }]),
  /** Head over heels, with the blade out like the rim of a wheel. */
  wheel: clip(0.6, [0.4, 0.66], [0, [-120, 16, -60, 0, 0], -10, -6, { off: helpUp, legs: split, turn: [0, 0, 0] }], [0.2, top, -18, -18, { legs: ball, turn: [-22, 0, 0] }], [0.32, [-150, 8, -4, 86, 0], 0, 0, { off: helpUp, turn: [40, 0, 0] }], [0.7, [-110, 4, -2, 88, 0], 6, 14, { off: help, turn: [330, 0, 0] }], [0.8, low, 10, 20, { off: helpLow, legs: trail, turn: [360, 0, 0] }], [1, ease, 0, 4]),

  /* -- drawn from the hip -- */
  draw: clip(0.5, 0.5, [0, [-24, -10, -60, 60, -40], 20, 6, { off: [-20, 10, -60, 34, 0], legs: left }], [0.2, [-26, -15, -84, 84, -84], 46, 14, { off: [6, 6, -70, 34, 0], legs: crouch }], [0.44, [-26, -15, -86, 86, -86], 50, 16], [0.5, back, -8, 8, { off: poise, legs: lungeR }], [0.56, [-84, 116, -4, 86, -80], -46, 6], [0.86, [-82, 112, -8, 84, -78], -46, 6], [1, [-70, 60, -30, 40, 0], -16, 0]),
  /** So fast that there seem to be many of them. */
  flurry: clip(0.86, [0.16, 0.3, 0.44, 0.58, 0.78], [0, shoulder, -20, 0, { off: tuck, legs: left }], [0.1, shoulder, -34, -6], [0.17, front, 20, 12], [0.21, hipL, 30, 14, { legs: right }], [0.3, rising, -4, 0], [0.35, highR, -26, -6, { legs: left }], [0.38, outR, -34, 0], [0.45, level, 14, 4], [0.5, chestL, 36, 4, { legs: right }], [0.53, coilL, 40, 4], [0.59, back, -8, 4], [0.64, [-130, 60, -40, 10, 0], -30, -8, { legs: left }], [0.72, top, -24, -16, { off: helpUp }], [0.79, front, 10, 18, { off: helpLow, legs: lungeR }], [0.84, low, 14, 24], [1, ease, 0, 4]),

  /* -- with both hands and a lot of weight -- */
  heave: clip(0.78, 0.54, [0, [-40, 10, -30, 40, 0], 0, 4, { off: help, legs: left, turn: [0, 0, 0] }], [0.24, [-160, 34, -70, -30, 14], -36, -14, { off: helpUp, legs: tall, turn: [0, -22, 0] }], [0.42, [-176, 24, -86, -60, 14], -44, -20, { turn: [0, -28, 0] }], [0.51, front, 14, 18, { off: helpLow, legs: lungeR, turn: [0, 10, 0] }], [0.59, hipL, 44, 25, { turn: [0, 26, 0] }], [0.84, hipL, 42, 22], [1, ease, 10, 6, { turn: [0, 0, 0] }]),
  haul: clip(0.76, 0.5, [0, hipL, 40, 16, { off: helpLow, legs: right, turn: [0, 0, 0] }], [0.24, coil, 48, 14, { legs: crouch, turn: [0, 30, 0] }], [0.42, coilL, 50, 10, { off: helpL, turn: [0, 40, 0] }], [0.51, back, 0, 6, { off: help, legs: left, turn: [0, 0, 0] }], [0.6, backR, -46, 2, { off: helpR, turn: [0, -34, 0] }], [0.84, backR, -44, 0], [1, [-60, 40, -40, 20, 0], -12, 0, { turn: [0, 0, 0] }]),
  /** Around once, and around again. */
  cyclone: clip(1.05, [0.34, 0.56, 0.8], [0, [-70, 60, -40, 50, 60], -20, 4, { off: help, legs: left, turn: [0, 0, 0] }], [0.2, outR, -48, 8, { off: helpR, legs: crouch, turn: [0, -40, 0] }], [0.28, wide, -24, 8, { off: fling, turn: [0, 20, 0] }], [0.56, wide, 0, 8, { legs: right, turn: [0, 390, 0] }], [0.82, wide, 20, 8, { legs: crouch, turn: [0, 716, 0] }], [0.88, chestL, 44, 10, { turn: [0, 720, 0] }], [1, ease, 8, 2]),
  quake: clip(1, 0.635, [0, [-50, 14, -40, 20, 0], 0, 0, { off: help, legs: left, turn: [0, 0, 0] }], [0.22, [-170, 20, -80, -50, 0], -10, -18, { off: helpUp, legs: tall, turn: [-10, 0, 0] }], [0.52, top, -14, -25, { legs: tall, turn: [-14, 0, 0] }], [0.61, front, 4, 20, { off: helpLow, legs: crouch, turn: [10, 0, 0] }], [0.66, low, 6, 25, { turn: [14, 0, 0] }], [0.88, low, 6, 25], [1, ease, 0, 6, { turn: [0, 0, 0] }]),

  /* -- with the point -- */
  jab: clip(0.34, 0.44, [0, [-10, 10, -70, 88, 0], -6, 0, { off: help, legs: left }], [0.3, [36, 12, -122, 88, 0], -30, 0, { off: helpR }], [0.45, stab, 30, 8, { off: helpLow, legs: right }], [0.66, stab, 32, 8], [1, [-20, 10, -80, 88, 0], 0, 0]),
  skewers: clip(0.92, [0.16, 0.32, 0.48, 0.76], [0, cock, -20, 0, { off: help, legs: left }], [0.08, cock, -34, 0], [0.16, [-98, 6, -2, 88, 0], 24, 4], [0.24, cock, -28, 0], [0.32, [-80, -4, -2, 88, 0], 26, 8], [0.4, cock, -28, 0], [0.48, [-92, 12, -2, 88, 0], 24, 4], [0.64, [56, 16, -138, 88, 0], -46, -4, { off: helpR, legs: crouch }], [0.76, stab, 42, 14, { off: fling, legs: lungeR }], [0.9, stab, 42, 14], [1, ease, 6, 0]),
  /** The shaft goes around, low and wide. */
  sweep: clip(0.58, 0.46, [0, [-60, 60, -30, 70, 60], -20, 4, { off: help, legs: left, turn: [0, 0, 0] }], [0.26, [-60, 108, -20, 84, 86], -48, 12, { off: helpR, legs: crouch, turn: [0, -30, 0] }], [0.38, [-58, 104, -12, 88, 86], -46, 14], [0.47, [-58, 24, -2, 88, 80], 10, 16, { off: help, turn: [0, 20, 0] }], [0.56, [-58, -15, -4, 88, 70], 48, 16, { turn: [0, 56, 0] }], [0.8, [-54, -15, -10, 84, 60], 46, 12], [1, ease, 8, 0, { legs: left, turn: [0, 0, 0] }]),
  /** Over the top of the shaft, and down with it. */
  vault: clip(0.95, 0.76, [0, [-60, 10, -20, 70, 0], 0, 6, { off: help, legs: crouch, turn: [0, 0, 0] }], [0.18, [-50, 6, -10, 88, 0], 0, 20, { off: helpLow, legs: tall, turn: [10, 0, 0] }], [0.36, [-120, 6, -20, 60, 0], 0, -10, { off: helpUp, legs: ball, turn: [130, 0, 0] }], [0.62, top, 0, -20, { legs: ball, turn: [340, 0, 0] }], [0.73, front, 4, 18, { off: helpLow, legs: split, turn: [360, 0, 0] }], [0.79, low, 6, 24, { legs: crouch }], [0.92, low, 6, 22], [1, ease, 0, 4]),

  /* -- with a hook at the end -- */
  reap: clip(0.6, 0.48, [0, [-70, 60, -40, 40, 60], -20, 2, { off: help, legs: left, turn: [0, 0, 0] }], [0.26, [-92, 112, -30, 70, 88], -48, -4, { off: helpR, legs: crouch, turn: [0, -44, 0] }], [0.4, [-90, 114, -26, 74, 88], -50, -4, { turn: [0, -50, 0] }], [0.49, level, 6, 8, { off: helpL, legs: right, turn: [0, 14, 0] }], [0.58, chestL, 48, 14, { turn: [0, 60, 0] }], [0.82, [-70, -15, -20, 80, 60], 46, 12], [1, ease, 10, 2, { turn: [0, 0, 0] }]),
  glean: clip(0.56, 0.48, [0, chestL, 40, 10, { off: helpL, legs: right, turn: [0, 0, 0] }], [0.24, [-50, -15, -84, 80, -84], 50, 16, { legs: crouch, turn: [0, 40, 0] }], [0.4, [-46, -15, -86, 80, -86], 50, 18], [0.49, [-80, 30, -4, 88, -70], -6, 4, { off: help, legs: left, turn: [0, -10, 0] }], [0.58, [-128, 96, -10, 80, -60], -48, -8, { off: fling, turn: [0, -50, 0] }], [0.82, [-122, 90, -20, 60, -40], -42, -6], [1, [-80, 44, -40, 20, 0], -10, 0, { turn: [0, 0, 0] }]),
  /** Thrown, and caught again. */
  throw: clip(0.9, 0.38, [0, [-70, 60, -40, 40, 60], -20, 2, { off: help, legs: left, turn: [0, 0, 0] }], [0.26, [-84, 114, -40, 60, 88], -50, 0, { off: [-88, 10, -4, 34, 0], legs: crouch, turn: [0, -50, 0] }], [0.38, level, 20, 10, { off: fling, legs: lungeR, turn: [0, 30, 0] }], [0.46, [-88, -8, -2, 88, 70], 46, 10, { turn: [0, 40, 0] }], [0.6, [-92, 4, -4, 60, 40], 20, 4, { legs: right, turn: [0, 10, 0] }], [0.86, [-96, 10, -10, 40, 20], 0, 0], [1, ease, 0, 0, { turn: [0, 0, 0] }]),

  /* -- with something that bends -- */
  lash: clip(0.5, 0.44, [0, [-110, 40, -60, 0, 0], -10, -6, { off: poise, legs: left }], [0.28, [-150, 60, -96, -50, 20], -40, -16, { off: help }], [0.44, [-92, 4, -4, 80, 20], 18, 12, { off: fling, legs: lungeR }], [0.54, [-60, -8, -4, 88, 20], 30, 16], [0.8, [-50, -4, -20, 70, 10], 22, 10], [1, ease, 0, 0]),
  whip: clip(0.5, 0.44, [0, hipL, 34, 8, { off: tuck, legs: right }], [0.28, [-96, -15, -100, 40, -80], 48, -4], [0.44, [-90, 40, -4, 86, -80], -12, 4, { off: fling, legs: left }], [0.54, backR, -46, 2], [0.8, [-90, 90, -40, 40, -40], -36, 0], [1, [-90, 50, -60, 0, 0], -10, 0]),
  /** Around the head until it sings, then let go. */
  lasso: clip(1.1, [0.24, 0.4, 0.56, 0.8], [0, [-150, 20, -40, 60, 0], 0, -4, { off: poise, legs: left, turn: [0, 0, 0] }], [0.16, [-150, 60, -30, 88, 60], -30, -6, { turn: [0, 60, 0] }], [0.32, [-160, 30, -20, 88, 60], 0, -6, { turn: [0, 280, 0] }], [0.5, [-150, 60, -30, 88, 60], -20, -8, { legs: right, turn: [0, 540, 0] }], [0.66, [-164, 40, -70, 0, 20], -46, -16, { off: help, legs: tall, turn: [0, 700, 0] }], [0.8, [-90, 0, -2, 88, 10], 24, 16, { off: fling, legs: lungeR, turn: [0, 720, 0] }], [0.92, [-70, -6, -4, 86, 10], 28, 16], [1, ease, 0, 0]),

  /* -- fists and feet -- */
  lead: clip(0.3, 0.42, [0, guard, 0, 0, { off: guard, legs: left }], [0.26, chamber, -30, 0], [0.42, punch, 34, 6, { off: chamber, legs: right }], [0.6, punch, 36, 6], [1, guard, 8, 0, { off: guard }]),
  cross: clip(0.32, 0.44, [0, guard, 20, 0, { off: guard, legs: right }], [0.28, [-60, 30, -120, 34, 0], 38, 2, { off: chamber }], [0.44, [10, 20, -110, 34, 0], -38, 8, { off: punch, legs: left }], [0.62, chamber, -40, 8], [1, guard, -8, 0, { off: guard }]),
  hook: clip(0.4, 0.44, [0, guard, -10, 0, { off: guard, legs: left, turn: [0, 0, 0] }], [0.28, swingOut, -48, 2, { legs: crouch, turn: [0, -22, 0] }], [0.44, [-90, 10, -66, 34, 0], 16, 4, { legs: right, turn: [0, 10, 0] }], [0.56, hook, 48, 6, { turn: [0, 40, 0] }], [0.78, hook, 44, 4], [1, guard, 6, 0, { turn: [0, 0, 0] }]),
  upper: clip(0.5, 0.44, [0, guard, -6, 4, { off: guard, legs: left }], [0.28, drop, -44, 24, { legs: crouch }], [0.45, [-100, 0, -80, 34, 0], 10, -4, { off: chamber, legs: tall }], [0.56, upper, 36, -22, { legs: trail }], [0.8, upper, 34, -18], [1, guard, 4, 0, { off: guard }]),
  roundhouse: clip(0.56, 0.5, [0, guard, 0, 0, { off: guard, legs: left, turn: [0, 0, 0] }], [0.28, guard, -30, -4, { off: tuck, legs: roundCock, turn: [0, -20, 0] }], [0.5, [20, 60, -40, 34, 0], 30, -10, { legs: round, turn: [0, 60, -14] }], [0.64, [30, 60, -40, 34, 0], 40, -10, { legs: round, turn: [0, 104, -16] }], [0.82, guard, 10, 0, { off: guard, legs: kneeUp, turn: [0, 40, 0] }], [1, guard, 0, 0, { legs: left, turn: [0, 0, 0] }]),
  /** The long way around, heel first. */
  heel: clip(0.7, 0.56, [0, guard, 10, 0, { off: guard, legs: right, turn: [0, 0, 0] }], [0.2, tuck, 40, 6, { legs: crouch, turn: [0, 40, 0] }], [0.44, tuck, 40, 0, { off: tuck, legs: kneeUp, turn: [0, 200, 0] }], [0.57, [30, 50, -60, 34, 0], 0, -14, { off: fling, legs: kick, turn: [-14, 350, 0] }], [0.74, [30, 50, -60, 34, 0], 0, -14, { legs: kick, turn: [-14, 360, 0] }], [0.86, guard, 0, 0, { off: guard, legs: kneeUp, turn: [0, 360, 0] }], [1, guard, 0, 0, { legs: right }]),
  knee: clip(0.46, 0.36, [0, guard, 0, 6, { off: guard, legs: crouch, turn: [0, 0, 0] }], [0.22, [-110, 0, -40, 34, 0], 0, 0, { off: [-110, 0, -40, 34, 0], legs: tall, turn: [10, 0, 0] }], [0.38, chamber, 14, 14, { off: chamber, legs: kneeUp, turn: [-12, 0, 0] }], [0.7, chamber, 14, 10], [1, guard, 0, 0, { off: guard, legs: left, turn: [0, 0, 0] }]),
  stomp: clip(0.72, 0.58, [0, guard, 0, 0, { off: guard, legs: left, turn: [0, 0, 0] }], [0.3, [30, 60, -30, 34, 0], 0, -16, { off: fling, legs: axe, turn: [-14, 0, 0] }], [0.48, [30, 60, -30, 34, 0], 0, -18, { legs: axe }], [0.59, smash, 0, 20, { off: smash, legs: stamp, turn: [10, 0, 0] }], [0.84, smash, 0, 20], [1, guard, 0, 0, { off: guard, legs: left, turn: [0, 0, 0] }]),
  /** Both feet first. */
  dropkick: clip(0.56, 0.36, [0, guard, 0, 0, { off: guard, legs: ball, turn: [0, 0, 0] }], [0.24, tuck, 0, 20, { off: tuck, legs: ball, turn: [-50, 0, 0] }], [0.36, [40, 40, -20, 34, 0], 0, -6, { off: fling, legs: [-92, 6, -6, -88, 6, -6, 7], turn: [-70, 0, 0] }], [0.68, [40, 40, -20, 34, 0], 0, -6], [0.86, guard, 0, 0, { off: guard, legs: ball, turn: [-20, 0, 0] }], [1, guard, 0, 0, { legs: trail, turn: [0, 0, 0] }]),
  barrage: clip(1, [0.12, 0.23, 0.34, 0.45, 0.56, 0.84], [0, guard, 0, 2, { off: guard, legs: left }], [0.06, chamber, -26, 2], [0.12, punch, 26, 4, { off: chamber }], [0.23, chamber, -26, 6, { off: punch }], [0.34, [-100, 4, -2, 34, 0], 26, 4, { off: chamber }], [0.45, chamber, -26, 6, { off: [-80, 4, -2, 34, 0] }], [0.56, punch, 26, 4, { off: chamber }], [0.74, [60, 18, -138, 34, 0], -48, 2, { off: help, legs: crouch }], [0.84, punch, 46, 14, { off: chamber, legs: lungeR }], [0.94, punch, 46, 14], [1, guard, 6, 0, { off: guard }]),

  /* -- a blade in each hand, or on each arm -- */
  scissor: clip(0.44, 0.42, [0, [-80, 60, -40, 40, 60], 0, 0, { off: [-80, 60, -40, 40, 60], legs: left }], [0.28, outR, 0, -8, { off: outR, legs: crouch }], [0.42, level, 0, 10, { off: level, legs: right }], [0.54, chestL, 0, 14, { off: chestL }], [0.8, [-70, -15, -40, 70, 40], 0, 8, { off: [-70, -15, -40, 70, 40] }], [1, ease, 0, 0, { off: ease }]),
  open: clip(0.42, 0.42, [0, chestL, 0, 10, { off: chestL, legs: right }], [0.28, coilL, 0, 18, { off: coilL, legs: crouch }], [0.42, back, 0, 0, { off: back, legs: left }], [0.54, backR, 0, -10, { off: backR }], [0.8, [-80, 90, -20, 60, -50], 0, -8, { off: [-80, 90, -20, 60, -50] }], [1, ease, 0, 0, { off: ease }]),
  /** One after the other, right then left. */
  claw: clip(0.5, [0.3, 0.56], [0, shoulder, -10, -4, { off: ease, legs: left }], [0.18, shoulder, -34, -10, { off: shoulder }], [0.31, front, 18, 12, { legs: right }], [0.4, hipL, 34, 12, { off: [-172, 26, -88, -62, 14] }], [0.57, hipL, -18, 14, { off: front, legs: left }], [0.66, coil, -34, 14, { off: hipL }], [0.86, coil, -28, 8], [1, ease, 0, 0, { off: ease }]),
  /** Both from below, crossed at the top. */
  cross2: clip(0.5, 0.44, [0, ease, 0, 6, { off: ease, legs: left }], [0.26, behind, 0, 24, { off: behind, legs: crouch }], [0.36, behind, 0, 25], [0.46, rising, 0, -4, { off: rising, legs: tall }], [0.56, [-160, -10, -6, 84, -40], 0, -22, { off: [-160, -10, -6, 84, -40], legs: trail }], [0.8, up, 0, -16, { off: up }], [1, ease, 0, 0, { off: ease }]),
  /** Flat in the air and around like a drill. */
  drill: clip(0.7, [0.3, 0.46, 0.62, 0.78], [0, guard, 0, 0, { off: guard, legs: ball, turn: [0, 0, 0] }], [0.2, up, 0, 0, { off: up, legs: trail, turn: [76, 0, 0] }], [0.8, up, 0, 0, { off: up, legs: trail, turn: [76, 1080, 0] }], [0.9, wide, 0, 0, { off: wide, legs: split, turn: [20, 1080, 0] }], [1, ease, 0, 0, { off: ease, turn: [0, 1080, 0] }]),
  gale: clip(0.95, [0.3, 0.46, 0.62, 0.8], [0, [-80, 60, -40, 40, 60], -10, 0, { off: tuck, legs: left, turn: [0, 0, 0] }], [0.18, outR, -40, 6, { off: coilL, legs: crouch, turn: [0, -30, 0] }], [0.28, wide, 0, 4, { off: [-84, 86, -4, 88, -82], turn: [0, 40, 0] }], [0.8, wide, 0, 4, { off: [-84, 86, -4, 88, -82], legs: right, turn: [0, 700, 0] }], [0.88, chestL, 20, 8, { off: chestL, turn: [0, 720, 0] }], [1, ease, 0, 0, { off: ease }]),

  /* -- a shaft with a blade at both ends -- */
  /** Half a turn with every cut, so that the other end is already there. */
  twirl: clip(0.52, [0.3, 0.58], [0, [-80, 50, -30, 40, 60], -20, 0, { off: help, legs: left, turn: [0, 0, 0] }], [0.18, outR, -40, 4, { off: helpR, turn: [0, -24, 0] }], [0.32, level, 20, 6, { off: help, legs: right, turn: [0, 60, 0] }], [0.46, [-84, -15, -20, 30, 70], 40, 6, { turn: [0, 190, 0] }], [0.6, [-84, 40, -10, -40, 70], 0, 6, { off: helpR, legs: left, turn: [0, 320, 0] }], [0.76, [-80, 60, -30, 0, 50], -20, 4, { turn: [0, 360, 0] }], [1, ease, 0, 0]),
  mill: clip(0.5, [0.3, 0.6], [0, [-150, 14, -50, 10, 0], 0, -6, { off: helpUp, legs: left }], [0.2, top, -10, -16], [0.32, front, 6, 12, { off: helpLow, legs: right }], [0.44, [-20, 20, -50, -60, 0], 10, 10], [0.6, [-100, 6, -30, -90, 0], -10, 0, { off: helpUp, legs: left }], [0.72, [-150, 10, -40, -70, 0], -12, -10], [1, ease, 0, 0]),

  /* -- what only one weapon does -- */
  /** Set down on the target and leaned on, while the chain runs. */
  saw: clip(1, [0.24, 0.37, 0.5, 0.63, 0.77], [0, [-60, 20, -50, 10, 0], 0, 0, { off: help, legs: left }], [0.15, shoulder, -26, -12, { off: helpUp }], [0.24, front, 10, 14, { off: help, legs: lungeR }], [0.31, [-74, 4, -22, 48, 18], 2, 8], [0.37, [-54, 0, -4, 46, 14], 14, 18], [0.44, [-72, 4, -20, 48, 18], 6, 10], [0.5, [-50, -2, -4, 48, 12], 18, 20], [0.57, [-70, 2, -20, 50, 16], 10, 12], [0.63, [-46, -4, -4, 52, 10], 22, 22], [0.7, [-70, 2, -24, 50, 14], 12, 10, { off: helpUp }], [0.78, low, 26, 25, { off: helpLow }], [0.9, low, 26, 24], [1, ease, 0, 4]),
  /** Level, and the trigger three times. Every shot throws the arm up. */
  volley: clip(0.96, [0.24, 0.47, 0.74], [0, [-40, 10, -60, 60, 0], -6, 0, { off: help, legs: left }], [0.17, cock, -30, 0, { off: helpR }], [0.24, stab, 26, 10, { off: help, legs: lungeR }], [0.31, [-122, 6, -34, 74, 0], 10, -8], [0.42, [-92, 4, -20, 88, 0], 18, 6], [0.47, stab, 28, 12], [0.54, [-128, 8, -40, 70, 0], 8, -10], [0.68, [-94, 4, -24, 88, 0], 16, 6], [0.74, stab, 32, 14], [0.82, [-150, 14, -50, 60, 0], -6, -18, { off: fling, legs: right }], [1, ease, 0, 0]),
  /** The tip is in, and the whole body pushes. */
  bore: clip(1, [0.28, 0.42, 0.55, 0.68, 0.84], [0, [-10, 10, -80, 88, 0], -6, 0, { off: help, legs: left }], [0.18, cock, -36, 0, { off: helpR, legs: crouch }], [0.28, [-84, 6, -40, 88, 0], 10, 10, { off: helpLow, legs: right }], [0.35, [-76, 8, -62, 88, 0], 0, 8], [0.42, [-86, 5, -30, 88, 0], 16, 13], [0.48, [-78, 8, -52, 88, 0], 6, 11, { legs: crouch }], [0.55, [-87, 4, -20, 88, 0], 22, 16], [0.61, [-80, 8, -42, 88, 0], 12, 13], [0.68, [-88, 3, -10, 88, 0], 28, 18], [0.75, [-40, 12, -110, 88, 0], -16, 6], [0.84, stab, 42, 20, { off: fling, legs: lungeR }], [0.94, stab, 42, 18], [1, ease, 6, 4]),
  /** The rocket pulls it around twice, and up, and down. */
  rocket: clip(1.2, [0.33, 0.5, 0.8], [0, [-70, 60, -40, 40, 60], -20, 4, { off: help, legs: left, turn: [0, 0, 0] }], [0.18, [-70, 112, -30, 70, 86], -50, 10, { off: helpR, legs: crouch, turn: [0, -54, 0] }], [0.26, wide, -26, 10, { off: fling, turn: [0, 10, 0] }], [0.42, wide, -4, 10, { legs: right, turn: [0, 340, 0] }], [0.58, [-100, 80, -4, 88, 60], 10, 0, { legs: left, turn: [0, 700, 0] }], [0.7, [-172, 20, -30, 40, 10], -8, -24, { off: helpUp, legs: tall, turn: [-14, 720, 0] }], [0.75, top, -10, -25, { legs: tall }], [0.8, front, 4, 20, { off: helpLow, legs: crouch, turn: [12, 720, 0] }], [0.84, low, 6, 25, { turn: [16, 720, 0] }], [0.95, low, 6, 25], [1, ease, 0, 6, { turn: [0, 720, 0] }]),
  /** The fist lands first. Then the stake. */
  bunker: clip(0.9, [0.44, 0.6], [0, guard, 0, 2, { off: guard, legs: left, turn: [0, 0, 0] }], [0.22, [58, 18, -138, 34, 0], -48, 4, { off: help, legs: crouch, turn: [0, -16, 0] }], [0.37, [62, 18, -140, 34, 0], -52, 4, { turn: [0, -20, 0] }], [0.44, punch, 40, 12, { off: chamber, legs: lungeR, turn: [0, 8, 0] }], [0.56, [-90, -4, -14, 34, 0], 34, 14], [0.6, punch, 48, 16], [0.67, [-104, 6, -70, 34, 0], 12, -12, { off: fling, legs: right, turn: [-10, 0, 0] }], [0.86, [-90, 8, -80, 34, 0], 6, -6], [1, guard, 6, 0, { off: guard, turn: [0, 0, 0] }]),
  /** Up on the toes, and both hands down at once. */
  maul: clip(0.62, 0.5, [0, guard, 0, 0, { off: guard, legs: left }], [0.24, [-164, 30, -70, 10, 0], 0, -18, { off: [-164, 30, -70, 34, 0], legs: tall }], [0.41, [-172, 34, -84, 0, 0], 0, -24, { off: [-172, 34, -84, 34, 0] }], [0.5, front, 0, 18, { off: smash, legs: lungeR }], [0.58, [-10, -6, -8, 60, 0], 0, 25, { off: [-10, -6, -8, 34, 0], legs: crouch }], [0.82, [-10, -6, -14, 60, 0], 0, 22], [1, guard, 0, 0, { off: guard, legs: left }]),
  /** A dead run behind the point. */
  fleche: clip(0.5, 0.4, [0, [-60, 10, -60, 80, 0], -10, 0, { off: poise, legs: left, turn: [0, 0, 0] }], [0.2, [-66, 10, -104, 88, 0], -38, 2, { off: [-150, 40, -60, 34, 0], legs: crouch }], [0.31, [-70, 8, -108, 88, 0], -40, 4], [0.4, stab, 40, 18, { off: [62, 22, -6, 34, 0], legs: [52, 10, -56, -88, 62, 14, 10], turn: [16, 0, 0] }], [0.82, stab, 42, 18], [1, [-60, 10, -50, 70, 0], 6, 0, { off: poise, legs: right, turn: [0, 0, 0] }]),
  /** One foot up, and through the ball. */
  swat: clip(0.86, 0.56, [0, [-60, 40, -60, 0, 20], -10, 0, { off: helpR, legs: right, turn: [0, 0, 0] }], [0.22, [-124, 88, -84, -20, 40], -46, -8, { off: helpR, legs: [-88, 96, -6, 10, 16, -22, 10], turn: [0, -34, 0] }], [0.46, [-128, 92, -92, -24, 44], -52, -10, { turn: [0, -44, 0] }], [0.56, level, 12, 8, { off: help, legs: [-66, 64, 0, 36, 14, -42, 16], turn: [0, 16, 0] }], [0.64, chestL, 50, 8, { turn: [0, 60, 0] }], [0.74, [-136, -15, -50, 20, 30], 52, -8, { off: helpUp, turn: [0, 70, 0] }], [0.88, [-136, -15, -56, 16, 30], 50, -8], [1, ease, 8, 0, { off: help, turn: [0, 0, 0] }]),
  /** Out past them, back with the hook, and down with the axe. */
  gaff: clip(0.96, [0.3, 0.74], [0, [-10, 10, -70, 88, 0], -6, 0, { off: help, legs: left }], [0.17, stab, 28, 10, { off: helpLow, legs: lungeR }], [0.23, [-88, 14, -4, 88, 80], 24, 10], [0.31, [10, 20, -110, 80, 60], -36, -6, { off: helpR, legs: crouch }], [0.42, [20, 24, -116, 60, 40], -42, -8], [0.56, [-170, 22, -80, -40, 0], -24, -22, { off: helpUp, legs: tall }], [0.65, top, -20, -25], [0.74, front, 8, 20, { off: helpLow, legs: lungeR }], [0.8, low, 14, 25], [0.92, low, 14, 24], [1, ease, 0, 4]),
  /** The cut, the blade back in its place, and only then it opens. */
  zanshin: clip(0.95, [0.24, 0.8], [0, [-26, -15, -84, 84, -84], 46, 14, { off: [6, 6, -70, 34, 0], legs: crouch }], [0.18, [-26, -15, -86, 86, -86], 50, 16], [0.24, back, -8, 8, { off: poise, legs: lungeR }], [0.3, [-84, 116, -4, 86, -80], -46, 6], [0.46, [-82, 112, -8, 84, -78], -46, 6], [0.62, [-60, 10, -70, 70, -80], 10, 4, { off: [-20, 10, -60, 34, 0], legs: right }], [0.74, [-22, -15, -80, 86, -86], 40, 12, { legs: left }], [0.8, [-20, -15, -76, 88, -88], 44, 18], [0.92, [-20, -15, -76, 88, -88], 42, 16], [1, [-24, -10, -60, 60, -40], 20, 6]),
  /** Both points, again and again. */
  needles: clip(0.88, [0.12, 0.23, 0.34, 0.45, 0.56, 0.78], [0, [20, 12, -120, 88, 0], -10, 2, { off: cock, legs: left }], [0.06, cock, -26, 2], [0.12, stab, 26, 4, { off: cock }], [0.23, cock, -26, 6, { off: stab }], [0.34, [-100, 6, -2, 88, 0], 26, 6, { off: cock, legs: right }], [0.45, cock, -26, 8, { off: [-78, 6, -2, 88, 0] }], [0.56, stab, 26, 6, { off: cock, legs: left }], [0.7, [56, 16, -138, 88, 0], 0, -6, { off: [56, 16, -138, 88, 0], legs: crouch }], [0.78, stab, 0, 16, { off: stab, legs: lungeR }], [0.92, stab, 0, 16], [1, ease, 0, 0, { off: ease }]),
  /** From the right shoulder, and from the left one. */
  hew: clip(1.02, [0.3, 0.72], [0, [-150, 26, -80, -40, 10], -16, -8, { off: helpUp, legs: left }], [0.18, [-172, 28, -90, -62, 14], -38, -20, { legs: tall }], [0.3, front, 16, 18, { off: helpLow, legs: lungeR }], [0.36, hipL, 40, 24], [0.46, [-30, -15, -40, 60, 0], 40, 18], [0.6, [-170, -14, -84, -56, -20], 40, -18, { off: helpUp, legs: tall }], [0.66, [-172, -14, -86, -60, -20], 42, -20], [0.72, front, -10, 18, { off: helpLow, legs: [-72, 76, -4, 34, 18, -50, 15] }], [0.78, [-12, 26, -6, 76, -20], -36, 24], [0.9, [-12, 26, -8, 74, -20], -34, 22], [1, ease, -6, 6]),
  /** An elbow, the back of the arm, and all the way around. */
  roll: clip(0.86, [0.2, 0.4, 0.7], [0, guard, -6, 0, { off: guard, legs: left, turn: [0, 0, 0] }], [0.12, swingOut, -44, 2, { legs: crouch }], [0.21, hook, 40, 6, { legs: right }], [0.3, coilL, 48, 4, { off: tuck }], [0.4, back, -8, 4, { off: fling, legs: left }], [0.48, backR, -44, 2, { turn: [0, 0, 0] }], [0.6, [-80, 80, -90, 60, 40], -30, 6, { off: tuck, legs: crouch, turn: [0, 200, 0] }], [0.7, level, 16, 6, { off: fling, legs: right, turn: [0, 350, 0] }], [0.8, chestL, 44, 8, { turn: [0, 360, 0] }], [1, guard, 6, 0, { off: guard }]),
  /** Two fists, one blow. */
  ram: clip(0.7, 0.5, [0, guard, 0, 0, { off: guard, legs: left, turn: [0, 0, 0] }], [0.24, chamber, 0, -10, { off: chamber, legs: crouch, turn: [-8, 0, 0] }], [0.41, [54, 20, -138, 34, 0], 0, -14, { off: [54, 20, -138, 34, 0] }], [0.5, punch, 0, 16, { off: punch, legs: lungeR, turn: [12, 0, 0] }], [0.76, punch, 0, 16], [1, guard, 0, 0, { off: guard, turn: [0, 0, 0] }]),
} satisfies Record<string, Swing>;
export type ClipName = keyof typeof clips;

/** What FIRE goes through in the editor, for each family. */
const show: Record<Style, readonly ClipName[]> = {
  sword: ['down', 'up', 'level', 'whirl', 'stab', 'overhead', 'saw', 'volley'],
  katana: ['draw', 'down', 'backhand', 'pass', 'flurry', 'zanshin'],
  great: ['heave', 'haul', 'cyclone', 'quake', 'hew', 'swat', 'rocket'],
  spear: ['jab', 'jab', 'sweep', 'skewers', 'vault', 'gaff', 'bore', 'fleche'],
  scythe: ['reap', 'glean', 'wheel', 'cyclone', 'throw'],
  whip: ['lash', 'whip', 'lash', 'lasso'],
  fist: ['lead', 'cross', 'hook', 'upper', 'roundhouse', 'heel', 'barrage', 'ram', 'bunker', 'maul'],
  twin: ['claw', 'scissor', 'open', 'gale', 'cross2', 'needles'],
  staff: ['twirl', 'mill', 'sweep', 'cyclone'],
  reaper: ['claw', 'open', 'scissor', 'corkscrew', 'cross2', 'drill', 'roll'],
};
export const swings: Swing[] = STYLES.flatMap((style) => show[style].map((name) => ({ ...clips[name], style })));
