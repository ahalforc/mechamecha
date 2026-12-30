import type { Swing } from '#engine';

/** Families of heavy melee weapon. A weapon names its family with the `style` of its `slash` muzzle. */
export const STYLES = ['maul', 'cleave', 'saw', 'ram', 'crush'] as const;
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
const LEGS = ['L.hipPitch', 'L.knee', 'L.ankle', 'R.hipPitch', 'R.knee', 'R.ankle', 'L.hipRoll', 'R.hipRoll'] as const;
/** Part of a turn that the chest makes. The rest is give. */
const TWIST = 0.85;

/**
 * Something a key leaves out stays as it was in the key before. The chest is what everything hangs from, so to turn it over
 * legs that stay where they are, the whole unit turns and the waist turns back.
 */
function clip(time: number, hit: number | readonly number[], ...keys: Key[]): Swing {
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

const ease: Arm = [-30, 12, -34, 40, 0], shoulder: Arm = [-150, 34, -70, -30, 10], top: Arm = [-172, 20, -66, -36, 0], front: Arm = [-62, 2, -10, 52, 10], low: Arm = [-20, 4, -8, 78, 0];
const outR: Arm = [-76, 96, -40, 62, 86], level: Arm = [-82, 24, -6, 88, 76], across: Arm = [-78, -10, -14, 84, 64], coil: Arm = [-80, -10, -82, 78, -80], back: Arm = [-82, 34, -8, 88, -80], backR: Arm = [-76, 100, -16, 78, -74];
const cock: Arm = [36, 18, -118, 88, 0], stab: Arm = [-86, 6, -6, 88, 0], behind: Arm = [44, 26, -20, 70, 0], rising: Arm = [-84, 24, -8, 88, -60], high: Arm = [-150, 24, -10, 84, -50];
/** Fists. A weapon in the hand stays out of the way. */
const guard: Arm = [-50, 16, -88, 34, 0], chamber: Arm = [40, 22, -116, 34, 0], punch: Arm = [-86, 0, -6, 34, 0], swingOut: Arm = [-68, 92, -60, 34, 0], hook: Arm = [-86, -10, -46, 34, 0], drop: Arm = [30, 20, -60, 34, 0], upper: Arm = [-146, 6, -46, 34, 0], smash: Arm = [-34, 0, -10, 34, 0], fists: Arm = [-168, 26, -60, 34, 0];
/** The other arm: out for balance, close to the chest, or on the haft. */
const poise: Arm = [18, 44, -36, 34, 0], tuck: Arm = [-40, 18, -84, 34, 0], fling: Arm = [30, 66, -20, 34, 0], help: Arm = [-70, -10, -34, 34, 0], helpUp: Arm = [-156, -4, -66, 34, 0], helpLow: Arm = [-28, -10, -18, 34, 0], helpR: Arm = [-70, -10, -70, 34, 0], brace: Arm = [-72, 10, -78, 34, 0];

/* ---- and legs. Both feet stay down, as far as that is possible ---- */

const wide: Stance = [-20, 30, -10, -14, 28, -14, 16], left: Stance = [-30, 38, -8, 24, 14, -38, 14], right: Stance = [24, 14, -38, -30, 38, -8, 14], lunge: Stance = [30, 18, -48, -58, 64, -6, 16], crouch: Stance = [-50, 78, -28, -46, 76, -30, 20], tall: Stance = [-2, 8, -6, -4, 10, -6, 12];
const lift: Stance = [10, 14, -24, -84, 88, 4, 12], stamp: Stance = [-14, 34, -20, -30, 40, -10, 14], fall: Stance = [-40, 54, 10, -30, 60, 20, 14];

/**
 * Every swing by name. Two thirds of each is wind-up: something this heavy has to be started long before it arrives, and
 * cannot be called back. Then it comes through in a tenth of a second, and takes its time to stop.
 */
export const clips = {
  /* -- with both hands and all the weight there is -- */
  fell: clip(1.55, 0.6, [0, ease, 0, 0, { off: help, legs: left }], [0.24, shoulder, -20, -8, { off: helpUp, legs: wide }], [0.5, top, -28, -18, { legs: tall }], [0.6, front, 10, 16, { off: helpLow, legs: lunge }], [0.68, low, 18, 22], [0.86, low, 16, 20], [1, ease, 4, 4]),
  swath: clip(1.5, 0.58, [0, ease, -6, 0, { off: help, legs: left, turn: [0, 0, 0] }], [0.3, outR, -40, 2, { off: helpR, legs: wide, turn: [0, -12, 0] }], [0.48, [-76, 104, -44, 62, 88], -50, 2, { turn: [0, -18, 0] }], [0.58, level, 10, 6, { off: poise, legs: right, turn: [0, 0, 0] }], [0.68, across, 46, 8, { turn: [0, 14, 0] }], [0.86, across, 42, 6], [1, ease, 12, 2, { turn: [0, 0, 0] }]),
  counter: clip(1.4, 0.56, [0, across, 36, 4, { off: tuck, legs: right, turn: [0, 0, 0] }], [0.3, coil, 48, 6, { legs: wide, turn: [0, 14, 0] }], [0.46, coil, 50, 6], [0.56, back, 0, 4, { off: fling, legs: left, turn: [0, 0, 0] }], [0.66, backR, -44, 2, { turn: [0, -12, 0] }], [0.86, backR, -40, 0], [1, ease, -8, 0, { turn: [0, 0, 0] }]),
  heave: clip(1.5, 0.56, [0, ease, 0, 0, { off: tuck, legs: left }], [0.26, behind, -34, 18, { legs: crouch }], [0.46, [52, 28, -20, 74, -20], -40, 22], [0.56, rising, 6, -4, { off: fling, legs: tall }], [0.66, high, 26, -18], [0.86, high, 22, -14], [1, ease, 4, 0, { legs: left }]),
  /** Up, and held there until everybody has seen it. */
  quake: clip(2.2, 0.66, [0, ease, 0, 0, { off: help, legs: left }], [0.24, shoulder, -10, -14, { off: helpUp, legs: tall }], [0.56, top, -12, -24], [0.66, front, 4, 20, { off: helpLow, legs: crouch }], [0.71, low, 6, 25], [0.9, low, 6, 25], [1, ease, 0, 6, { legs: left }]),
  /** All the way around. The feet follow when they can. */
  carousel: clip(2.4, [0.5, 0.8], [0, ease, -10, 2, { off: help, legs: left, turn: [0, 0, 0] }], [0.26, outR, -46, 6, { off: helpR, legs: crouch, turn: [0, -30, 0] }], [0.38, [-82, 88, -8, 88, 82], -20, 6, { off: fling, turn: [0, 10, 0] }], [0.6, [-82, 88, -8, 88, 82], 6, 6, { legs: right, turn: [0, 230, 0] }], [0.84, [-82, 80, -8, 88, 80], 20, 8, { legs: wide, turn: [0, 352, 0] }], [0.9, across, 42, 8, { turn: [0, 360, 0] }], [1, ease, 8, 2]),

  /* -- with a point, or a wall -- */
  drive: clip(1.35, 0.56, [0, ease, 0, 0, { off: help, legs: left }], [0.3, cock, -34, 0, { off: brace }], [0.46, [44, 20, -122, 88, 0], -42, -2], [0.56, stab, 32, 12, { off: fling, legs: lunge }], [0.82, stab, 34, 12], [1, ease, 4, 2]),
  /** In, and then the charge goes off, twice. */
  pile: clip(1.9, [0.42, 0.6, 0.78], [0, ease, 0, 0, { off: help, legs: left }], [0.24, cock, -34, 0, { off: brace }], [0.35, [44, 20, -122, 88, 0], -42, -2], [0.42, stab, 28, 10, { off: helpLow, legs: lunge }], [0.5, [-80, 10, -44, 88, 0], 14, 6], [0.6, stab, 32, 14], [0.68, [-80, 10, -40, 88, 0], 16, 8], [0.78, stab, 36, 18], [0.9, stab, 34, 16], [1, ease, 4, 2]),
  /** Behind the shoulder, with everything after it. */
  charge: clip(1.5, 0.52, [0, guard, 0, 4, { off: guard, legs: left, turn: [0, 0, 0] }], [0.3, brace, 36, 14, { off: tuck, legs: crouch, turn: [8, 0, 0] }], [0.42, brace, 40, 16], [0.52, [-84, 40, -96, 34, 0], 44, 22, { legs: lunge, turn: [10, 0, 0] }], [0.82, [-84, 40, -96, 34, 0], 40, 18], [1, guard, 0, 0, { legs: left, turn: [0, 0, 0] }]),

  /* -- with teeth -- */
  /** Laid on, and leaned on. */
  rip: clip(2, [0.32, 0.44, 0.56, 0.68, 0.8], [0, ease, 0, 0, { off: help, legs: left }], [0.2, shoulder, -26, -12, { off: helpUp }], [0.32, front, 8, 12, { off: help, legs: lunge }], [0.38, [-70, 6, -26, 48, 14], 2, 8], [0.44, [-56, 2, -8, 48, 12], 12, 16], [0.5, [-66, 6, -24, 48, 14], 6, 10], [0.56, [-50, 2, -8, 50, 10], 16, 18], [0.62, [-60, 4, -20, 50, 10], 10, 14], [0.68, [-42, 0, -8, 54, 8], 18, 20], [0.8, low, 24, 24], [0.9, low, 20, 20], [1, ease, 4, 4]),

  /* -- fists and feet -- */
  jab: clip(1.15, 0.54, [0, guard, 0, 0, { off: guard, legs: left }], [0.34, chamber, -30, 0], [0.46, chamber, -34, 0], [0.54, punch, 34, 8, { off: tuck, legs: right }], [0.76, punch, 36, 8], [1, guard, 6, 0, { off: guard }]),
  cross: clip(1.15, 0.54, [0, guard, 10, 0, { off: guard, legs: right }], [0.34, tuck, 32, 0, { off: chamber }], [0.46, tuck, 36, 0], [0.54, chamber, -36, 8, { off: punch, legs: left }], [0.76, chamber, -38, 8], [1, guard, -6, 0, { off: guard }]),
  haymaker: clip(1.45, 0.58, [0, guard, -6, 0, { off: guard, legs: left, turn: [0, 0, 0] }], [0.3, swingOut, -46, 2, { legs: wide, turn: [0, -16, 0] }], [0.48, [-70, 100, -64, 34, 0], -52, 2, { turn: [0, -22, 0] }], [0.58, [-86, 14, -50, 34, 0], 14, 6, { off: poise, legs: right, turn: [0, 6, 0] }], [0.68, hook, 48, 8, { turn: [0, 26, 0] }], [0.86, hook, 42, 6], [1, guard, 6, 0, { off: guard, turn: [0, 0, 0] }]),
  uppercut: clip(1.4, 0.56, [0, guard, -4, 4, { off: guard, legs: left }], [0.3, drop, -40, 22, { legs: crouch }], [0.46, drop, -44, 24], [0.56, [-96, 4, -70, 34, 0], 10, -2, { off: tuck, legs: tall }], [0.66, upper, 34, -18], [0.84, upper, 30, -14], [1, guard, 4, 0, { off: guard, legs: left }]),
  /** Both at once, from as high as they go. */
  hammers: clip(1.7, 0.6, [0, guard, 0, 0, { off: guard, legs: left }], [0.3, fists, 0, -16, { off: fists, legs: tall }], [0.5, fists, 0, -22], [0.6, smash, 0, 18, { off: smash, legs: lunge }], [0.66, [-14, 0, -10, 40, 0], 0, 24, { off: [-14, 0, -10, 34, 0], legs: crouch }], [0.86, [-14, 0, -10, 40, 0], 0, 22], [1, guard, 0, 0, { off: guard, legs: left }]),
  stomp: clip(1.7, 0.6, [0, guard, 0, 0, { off: guard, legs: left, turn: [0, 0, 0] }], [0.34, poise, 0, -8, { off: fling, legs: lift, turn: [-6, 0, 4] }], [0.5, poise, 0, -10, { legs: [12, 16, -26, -92, 90, 6, 12], turn: [-7, 0, 5] }], [0.6, smash, 0, 14, { off: smash, legs: stamp, turn: [6, 0, 0] }], [0.84, smash, 0, 12], [1, guard, 0, 0, { off: guard, legs: left, turn: [0, 0, 0] }]),

  /* -- and what comes down from above -- */
  plunge: clip(3, 0.99, [0, ease, 0, 0, { off: help, legs: fall, turn: [0, 0, 0] }], [0.08, top, -8, -18, { off: helpUp, legs: fall, turn: [10, 0, 0] }], [1, top, -8, -20]),
  landfall: clip(1.5, 0.12, [0, top, -8, -18, { off: helpUp, legs: fall }], [0.1, front, 6, 18, { off: helpLow, legs: crouch }], [0.16, low, 8, 25], [0.72, low, 8, 24], [1, ease, 0, 0, { legs: left }]),
} satisfies Record<string, Swing>;
export type ClipName = keyof typeof clips;

/** What FIRE goes through in the editor, for each family. */
const show: Record<Style, readonly ClipName[]> = {
  maul: ['fell', 'swath', 'heave', 'quake', 'carousel'],
  cleave: ['swath', 'counter', 'fell', 'heave', 'carousel'],
  saw: ['fell', 'swath', 'rip', 'counter'],
  ram: ['drive', 'swath', 'pile', 'charge'],
  crush: ['jab', 'cross', 'haymaker', 'uppercut', 'hammers', 'stomp'],
};
export const swings: Swing[] = STYLES.flatMap((style) => show[style].map((name) => ({ ...clips[name], style })));
