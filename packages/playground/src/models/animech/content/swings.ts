import type { Swing } from '#engine';
import type { Joints } from './gaits.ts';

/**
 * What animals fight with, by the `style` of the `slash` muzzle. All of these are moves of the whole body: the angles are
 * added to whatever it is doing, so they work on any legs and in the middle of a run.
 */
export const STYLES = ['claw', 'fang', 'horn', 'tusk', 'beak', 'tail', 'talon', 'wing', 'blade'] as const;
export type Style = (typeof STYLES)[number];

/** Moment, what every joint adds to its stance at that moment, and how the whole unit is turned. What a key leaves out is at 0. */
type Key = readonly [at: number, joints: Joints, turn?: readonly [pitch: number, yaw: number, roll: number]];
/** Joints that sit on limbs. The rest belongs to the body, the head and the tail. */
const LIMBS = /^([LR]\.)?(fore|hip|knee|ankle|toe|shoulder|elbow|flap|wing)/;
const ZERO = [0, 0, 0] as const;

/**
 * Written for the right side, and mirrored for a move to the left. Positive yaw is to the left, negative pitch is up. Feet
 * stay level by themselves: a key that bends a leg and says nothing about its ankle gets one that makes up for it.
 */
function clip(style: Style | undefined, time: number, hit: number | readonly number[], ...keys: Key[]): Swing {
  const full = keys.map(([at, j, turn = ZERO]): Key => {
    const out: Joints = { ...j }, pick = (side: string, k: string) => j[`${side}.${k}`] ?? j[k] ?? 0;
    for (const side of ['L', 'R']) for (const [pitch, knee, ankle, bend] of [['forePitch', 'foreKnee', 'foreAnkle', 'chest'], ['hipPitch', 'knee', 'ankle', 'rump']] as const) {
      if (keys.some(([, k]) => k[pitch] !== undefined || k[`${side}.${pitch}`] !== undefined)) out[`${side}.${ankle}`] = pick(side, ankle) || -pick(side, pitch) - pick(side, knee) - (j[bend] ?? 0) - (Math.abs(turn[0]) < 35 ? turn[0] : 0);
    }
    return [at, out, turn];
  });
  const names = [...new Set(full.flatMap(([, j]) => Object.keys(j)))], track = (n: string) => full.map(([, j]) => j[n] ?? j[n.replace(/^[LR]\./, '')] ?? 0);
  const lay = (limbs: boolean) => Object.fromEntries(names.filter((n) => LIMBS.test(n) === limbs).map((n) => [n, track(n)]));
  return { ...(style ? { style } : {}), time, hit, at: full.map(([at]) => at), relative: true, limb: {}, body: lay(false), rest: lay(true), ...(full.some(([, , t]) => t !== ZERO) ? { turn: full.map(([, , t]) => t!) } : {}) };
}

/** Pieces that many moves share. */
const CROUCH: Joints = { forePitch: 24, foreKnee: -44, hipPitch: -22, knee: 40 };
const some = (j: Joints, k: number): Joints => Object.fromEntries(Object.entries(j).map(([n, v]) => [n, v * k]));
const whip = (v: number): Joints => ({ tail0: v, tail1: v * 0.9, tail2: v * 0.75, tail3: v * 0.6, tail4: v * 0.5 });

export const clips = {
  /* ----------------------------------- claws ---------------------------------- */
  rake: clip('claw', 0.8, 0.5, [0, {}],
    [0.3, { 'R.forePitch': -104, 'R.foreRoll': 40, 'R.foreKnee': -24, 'R.foreAnkle': -30, 'R.shoulderPitch': -92, 'R.shoulderRoll': 62, 'R.elbow': 34, 'L.hipPitch': -8, 'R.hipPitch': 6, chest: -14, chestYaw: -16, neckYaw: 14, neckPitch: 8, jaw: 12, ...whip(-9) }, [-10, -14, 6]],
    [0.4, { 'R.forePitch': -112, 'R.foreRoll': 44, 'R.foreKnee': -20, 'R.foreAnkle': -40, 'R.shoulderPitch': -98, 'R.shoulderRoll': 66, 'R.elbow': 40, chest: -15, chestYaw: -18, neckYaw: 16, neckPitch: 8, jaw: 16, ...whip(-11) }, [-11, -16, 7]],
    [0.56, { 'R.forePitch': -52, 'R.foreRoll': -26, 'R.foreKnee': 30, 'R.foreAnkle': 20, 'R.shoulderPitch': -46, 'R.shoulderRoll': -22, 'R.elbow': 60, chest: 10, chestYaw: 22, neckYaw: -18, jaw: 22, ...whip(12) }, [5, 18, -5]],
    [0.7, { 'R.forePitch': -22, 'R.foreRoll': -20, 'R.foreKnee': 4, 'R.shoulderPitch': -20, 'R.shoulderRoll': -12, 'R.elbow': 20, chest: 9, chestYaw: 18, neckYaw: -14, jaw: 8, ...whip(8) }, [4, 13, -3]],
    [1, {}]),
  /** Both paws, straight down from as high as it can reach. */
  maul: clip('claw', 1.0, 0.56, [0, {}],
    [0.18, { ...some(CROUCH, 0.8), chest: 6, neckPitch: -6 }, [6, 0, 0]],
    [0.42, { forePitch: -118, foreKnee: -26, foreAnkle: -30, foreRoll: 18, shoulderPitch: -110, shoulderRoll: 40, elbow: 30, hipPitch: 26, knee: -8, chest: -22, neckPitch: 10, jaw: 26, tailLift: -16 }, [-27, 0, 0]],
    [0.58, { forePitch: -40, foreKnee: 10, foreAnkle: 10, foreRoll: -8, shoulderPitch: -36, shoulderRoll: -10, elbow: 52, hipPitch: 10, chest: 18, neckPitch: -4, jaw: 30, tailLift: 14 }, [12, 0, 0]],
    [0.74, { ...some(CROUCH, 0.7), chest: 12, neckPitch: -14, jaw: 14, tailLift: 8 }, [6, 0, 0]],
    [1, {}]),
  /** The leap. Whoever plays it sees to it that the body really flies. */
  pounce: clip('claw', 1.05, 0.62, [0, {}],
    [0.14, { ...CROUCH, chest: 4, rump: -8, neckPitch: -8, tailLift: -8 }, [4, 0, 0]],
    [0.34, { forePitch: -74, foreKnee: 14, foreAnkle: -26, foreRoll: 8, shoulderPitch: -70, shoulderRoll: 26, elbow: 40, hipPitch: 52, knee: -40, ankle: 40, chest: -14, rump: 14, neckPitch: 6, jaw: 20, tailLift: 10 }, [-22, 0, 0]],
    [0.54, { forePitch: -92, foreKnee: 22, foreAnkle: -44, foreRoll: 14, shoulderPitch: -86, shoulderRoll: 34, elbow: 50, hipPitch: 40, knee: -20, ankle: 30, chest: -8, rump: 10, neckPitch: 4, jaw: 38, tailLift: 14 }, [-4, 0, 0]],
    [0.66, { forePitch: -48, foreKnee: 8, foreAnkle: 24, foreRoll: -10, shoulderPitch: -30, shoulderRoll: -8, elbow: 40, hipPitch: -26, knee: 26, chest: 16, rump: -14, jaw: 14, tailLift: 4 }, [14, 0, 0]],
    [0.8, { ...some(CROUCH, 0.8), chest: 6, neckPitch: -10 }, [4, 0, 0]],
    [1, {}]),

  /* ----------------------------------- teeth ---------------------------------- */
  chomp: clip('fang', 0.72, 0.5, [0, {}],
    [0.28, { ...some(CROUCH, 0.35), chest: -10, neckPitch: -24, headPitch: 8, jaw: 46, tailLift: -6 }, [-5, 0, 0]],
    [0.42, { ...some(CROUCH, 0.3), chest: -8, neckPitch: -22, headPitch: 0, jaw: 50, tailLift: -8 }, [-5, 0, 0]],
    [0.52, { 'L.hipPitch': 14, 'R.hipPitch': 14, chest: 14, neckPitch: 26, headPitch: -16, jaw: -16, tailLift: 14 }, [8, 0, 0]],
    [0.68, { 'L.hipPitch': 10, 'R.hipPitch': 10, chest: 10, neckPitch: 18, headPitch: -10, jaw: -18, tailLift: 8 }, [5, 0, 0]],
    [1, {}]),
  /** Bites, does not let go, and makes sure. */
  shake: clip('fang', 1.35, [0.3, 0.5, 0.68], [0, {}],
    [0.17, { ...some(CROUCH, 0.4), chest: -8, neckPitch: -20, jaw: 48 }, [-4, 0, 0]],
    [0.3, { chest: 12, neckPitch: 24, headPitch: -12, jaw: -18, tailLift: 12 }, [7, 0, 0]],
    [0.42, { ...some(CROUCH, 0.3), chest: 4, chestYaw: -14, neckYaw: -34, headRoll: 26, neckPitch: 6, jaw: -18, ...whip(14) }, [2, -8, 4]],
    [0.56, { ...some(CROUCH, 0.3), chest: 4, chestYaw: 16, neckYaw: 38, headRoll: -30, neckPitch: 6, jaw: -18, ...whip(-15) }, [2, 9, -4]],
    [0.7, { ...some(CROUCH, 0.2), chest: -12, chestYaw: -10, neckYaw: -24, headRoll: 18, neckPitch: -26, headPitch: -14, jaw: 30, ...whip(9) }, [-8, -5, 0]],
    [1, {}]),

  /* ------------------------------- horns and tusks ----------------------------- */
  gore: clip('horn', 0.85, 0.52, [0, {}],
    [0.32, { ...some(CROUCH, 0.7), chest: 14, neckPitch: 26, headPitch: 20, tailLift: -10 }, [9, 0, 0]],
    [0.44, { ...some(CROUCH, 0.55), chest: 15, neckPitch: 28, headPitch: 22, tailLift: -12 }, [10, 0, 0]],
    [0.58, { forePitch: -16, foreKnee: 20, hipPitch: 12, chest: -18, neckPitch: -34, headPitch: -34, jaw: 14, tailLift: 14 }, [-15, 0, 0]],
    [0.72, { forePitch: -8, foreKnee: 10, hipPitch: 6, chest: -12, neckPitch: -26, headPitch: -24, jaw: 8, tailLift: 8 }, [-9, 0, 0]],
    [1, {}]),
  /** Left and right, like clearing a table. */
  hook: clip('horn', 0.95, [0.34, 0.62], [0, {}],
    [0.2, { ...some(CROUCH, 0.5), chest: 8, chestYaw: -16, neckYaw: -34, neckPitch: 18, headRoll: 18, headPitch: 10, ...whip(8) }, [5, -8, 0]],
    [0.4, { ...some(CROUCH, 0.3), chest: 2, chestYaw: 20, neckYaw: 42, neckPitch: 6, headRoll: -24, headPitch: -6, ...whip(-12) }, [0, 12, 0]],
    [0.52, { ...some(CROUCH, 0.4), chest: 5, chestYaw: 18, neckYaw: 40, neckPitch: 14, headRoll: -14, headPitch: 6, ...whip(-11) }, [3, 11, 0]],
    [0.7, { ...some(CROUCH, 0.2), chest: -6, chestYaw: -22, neckYaw: -44, neckPitch: -12, headRoll: 26, headPitch: -14, ...whip(13) }, [-5, -13, 0]],
    [1, {}]),
  /** Head down and through. The game supplies the wall. */
  ram: clip('horn', 1.1, [0.45, 0.66], [0, {}],
    [0.16, { ...some(CROUCH, 0.9), chest: 10, neckPitch: 18, headPitch: 16, tailLift: -10 }, [6, 0, 0]],
    [0.4, { chest: 8, neckPitch: 22, headPitch: 14, jaw: 6, tailLift: 14 }, [9, 0, 0]],
    [0.62, { chest: 8, neckPitch: 20, headPitch: 12, jaw: 6, tailLift: 16 }, [9, 0, 0]],
    [0.74, { forePitch: -20, foreKnee: 22, chest: -16, neckPitch: -30, headPitch: -30, jaw: 16, tailLift: 6 }, [-14, 0, 0]],
    [1, {}]),
  tusks: clip('tusk', 1.0, 0.52, [0, {}],
    [0.32, { ...some(CROUCH, 0.5), chest: 10, chestYaw: -14, neckPitch: 24, neckYaw: -24, headPitch: 14, headRoll: 16, trunk0: -40, trunkYaw: 30, tailLift: -8 }, [6, -10, 0]],
    [0.44, { ...some(CROUCH, 0.4), chest: 11, chestYaw: -15, neckPitch: 26, neckYaw: -26, headPitch: 16, headRoll: 18, trunk0: -60, trunkYaw: 34, tailLift: -10 }, [7, -11, 0]],
    [0.6, { forePitch: -10, foreKnee: 14, chest: -14, chestYaw: 16, neckPitch: -28, neckYaw: 30, headPitch: -26, headRoll: -18, trunk0: -84, trunk1: -20, trunkYaw: -20, jaw: 14, tailLift: 10 }, [-11, 14, 0]],
    [0.74, { forePitch: -6, foreKnee: 8, chest: -8, chestYaw: 11, neckPitch: -20, neckYaw: 22, headPitch: -18, headRoll: -10, trunk0: -50, jaw: 8, tailLift: 6 }, [-7, 9, 0]],
    [1, {}]),
  /** The trunk, across everything in front. */
  trunk: clip('tusk', 0.9, 0.5, [0, {}],
    [0.3, { chest: -4, chestYaw: -12, neckYaw: -16, neckPitch: -8, trunk0: -46, trunkYaw: -54, trunk1: -26, trunk2: -30, trunk3: -34, trunk4: -30 }, [-2, -8, 0]],
    [0.42, { chest: -4, chestYaw: -13, neckYaw: -18, neckPitch: -8, trunk0: -52, trunkYaw: -58, trunk1: -20, trunk2: -26, trunk3: -30, trunk4: -28 }, [-2, -9, 0]],
    [0.6, { chest: 4, chestYaw: 14, neckYaw: 20, neckPitch: 2, trunk0: -44, trunkYaw: 56, trunk1: -16, trunk2: -12, trunk3: -10 }, [2, 10, 0]],
    [0.74, { chest: 3, chestYaw: 10, neckYaw: 14, trunk0: -28, trunkYaw: 40, trunk1: -8 }, [1, 7, 0]],
    [1, {}]),
  /** Up on the hind legs, and then all of it down again. */
  stomp: clip('tusk', 1.4, 0.62, [0, {}],
    [0.14, { ...some(CROUCH, 0.5), chest: 6, neckPitch: 8 }, [5, 0, 0]],
    [0.4, { forePitch: -58, foreKnee: -46, foreAnkle: 40, hipPitch: 28, knee: -6, chest: -20, rump: -4, neckPitch: -10, headPitch: 10, trunk0: -70, trunk1: -30, trunk2: -20, jaw: 26, tailLift: 20 }, [-28, 0, 0]],
    [0.5, { forePitch: -62, foreKnee: -50, foreAnkle: 44, hipPitch: 29, knee: -6, chest: -22, rump: -4, neckPitch: -12, headPitch: 10, trunk0: -78, trunk1: -34, trunk2: -22, jaw: 28, tailLift: 22 }, [-29, 0, 0]],
    [0.63, { ...some(CROUCH, 0.9), chest: 12, neckPitch: 16, headPitch: 10, trunk0: 10, tailLift: -10 }, [8, 0, 0]],
    [0.76, { ...some(CROUCH, 0.55), chest: 7, neckPitch: 8, headPitch: 4 }, [4, 0, 0]],
    [1, {}]),

  /* ----------------------------------- beak ----------------------------------- */
  stab: clip('beak', 0.6, 0.48, [0, {}],
    [0.28, { chest: -10, neckPitch: -28, headPitch: 22, jaw: 6, flap: 24, wingSweep: 10, tailLift: -8 }, [-6, 0, 0]],
    [0.5, { chest: 14, neckPitch: 30, headPitch: -22, jaw: 14, flap: -14, wingSweep: -14, tailLift: 14 }, [9, 0, 0]],
    [0.68, { chest: 9, neckPitch: 18, headPitch: -12, jaw: -8, flap: -6, wingSweep: -8, tailLift: 8 }, [5, 0, 0]],
    [1, {}]),
  peck: clip('beak', 1.0, [0.26, 0.5, 0.74], [0, {}],
    [0.15, { neckPitch: -20, headPitch: 16, neckYaw: -12, jaw: 12 }],
    [0.27, { chest: 9, neckPitch: 24, headPitch: -16, neckYaw: -10, jaw: -6 }, [5, 0, 0]],
    [0.4, { neckPitch: -18, headPitch: 14, neckYaw: 14, jaw: 14 }],
    [0.51, { chest: 9, neckPitch: 24, headPitch: -16, neckYaw: 12, jaw: -6 }, [5, 0, 0]],
    [0.64, { chest: -6, neckPitch: -26, headPitch: 20, jaw: 20 }, [-4, 0, 0]],
    [0.76, { chest: 14, neckPitch: 32, headPitch: -22, jaw: -6, tailLift: 12 }, [9, 0, 0]],
    [1, {}]),

  /* ----------------------------------- tails ---------------------------------- */
  lash: clip('tail', 1.0, 0.52, [0, {}],
    [0.3, { ...some(CROUCH, 0.3), chestYaw: 14, neckYaw: 24, tailLift: 10, ...whip(-26) }, [0, 34, 0]],
    [0.4, { ...some(CROUCH, 0.35), chestYaw: 15, neckYaw: 26, tailLift: 10, ...whip(-28) }, [0, 40, 0]],
    [0.62, { ...some(CROUCH, 0.3), chestYaw: -16, neckYaw: -34, tailLift: 8, ...whip(30) }, [0, -86, 0]],
    [0.76, { ...some(CROUCH, 0.2), chestYaw: -10, neckYaw: -24, tailLift: 6, ...whip(18) }, [0, -70, 0]],
    [1, {}]),
  /** All the way round, with everything it has. */
  spin: clip('tail', 1.25, [0.42, 0.66], [0, {}],
    [0.2, { ...some(CROUCH, 0.7), chestYaw: 12, neckYaw: 18, tailLift: 6, ...whip(-22) }, [0, 26, 0]],
    [0.42, { ...some(CROUCH, 0.45), chestYaw: -14, neckYaw: -26, tailLift: 12, ...whip(24) }, [0, -120, 0]],
    [0.66, { ...some(CROUCH, 0.45), chestYaw: -14, neckYaw: -26, tailLift: 14, ...whip(26) }, [0, -270, 0]],
    [0.82, { ...some(CROUCH, 0.6), chestYaw: -4, neckYaw: -8, tailLift: 4, ...whip(12) }, [0, -350, 0]],
    [1, {}, [0, -360, 0]]),
  /** Straight down over its own back end. */
  slam: clip('tail', 1.2, 0.6, [0, {}],
    [0.24, { ...some(CROUCH, 0.4), tailLift: -14, neckPitch: -6 }, [0, 90, 0]],
    [0.44, { ...some(CROUCH, 0.5), tailLift: 68, rump: 12, neckPitch: 8, neckYaw: 30 }, [6, 176, 0]],
    [0.6, { ...some(CROUCH, 0.6), tailLift: -30, rump: -8, neckYaw: 34 }, [-7, 180, 0]],
    [0.72, { ...some(CROUCH, 0.5), tailLift: -16, neckYaw: 30 }, [-3, 180, 0]],
    [1, {}, [0, 360, 0]]),

  /* ---------------------------------- talons ---------------------------------- */
  kick: clip('talon', 0.75, 0.5, [0, {}],
    [0.28, { 'R.hipPitch': -52, 'R.knee': 40, 'R.ankle': -10, 'L.hipPitch': 8, chest: -10, neckPitch: 10, shoulderRoll: 24, flap: 26, tailLift: -10 }, [-12, 0, 0]],
    [0.5, { 'R.hipPitch': -78, 'R.knee': -58, 'R.ankle': 46, 'R.toe': -30, 'L.hipPitch': 18, chest: -20, neckPitch: 18, jaw: 20, shoulderRoll: 34, flap: -10, tailLift: -18 }, [-22, 0, 0]],
    [0.64, { 'R.hipPitch': -44, 'R.knee': -20, 'R.ankle': 30, 'L.hipPitch': 10, chest: 0, neckPitch: 4, jaw: 10, shoulderRoll: 16, tailLift: -4 }, [-6, 0, 0]],
    [1, {}]),
  /** One leg, then the other one, in the same jump. */
  bicycle: clip('talon', 1.0, [0.34, 0.6], [0, {}],
    [0.18, { 'R.hipPitch': -56, 'R.knee': 40, 'R.ankle': -10, 'L.hipPitch': 14, chest: -10, shoulderRoll: 26, flap: 30, tailLift: -10 }, [-14, 0, 0]],
    [0.36, { 'R.hipPitch': -80, 'R.knee': -56, 'R.ankle': 46, 'R.toe': -30, 'L.hipPitch': -20, 'L.knee': 44, 'L.ankle': -14, chest: -18, jaw: 18, shoulderRoll: 34, tailLift: -16 }, [-24, 6, 0]],
    [0.62, { 'L.hipPitch': -82, 'L.knee': -58, 'L.ankle': 48, 'L.toe': -30, 'R.hipPitch': 20, 'R.knee': 10, chest: -18, jaw: 26, shoulderRoll: 34, tailLift: -18 }, [-26, -6, 0]],
    [0.78, { 'L.hipPitch': -30, 'L.knee': 10, chest: 6, neckPitch: -6, shoulderRoll: 14, tailLift: 4 }, [2, 0, 0]],
    [1, {}]),
  /** Backwards over its own tail, claws first. */
  somersault: clip('talon', 1.05, 0.44, [0, {}],
    [0.16, { hipPitch: -26, knee: 44, chest: 10, neckPitch: -8 }, [6, 0, 0]],
    [0.34, { hipPitch: -60, knee: -30, ankle: 40, chest: -20, neckPitch: -14, jaw: 24, shoulderRoll: 30, tailLift: -20 }, [-90, 0, 0]],
    [0.52, { hipPitch: -70, knee: -40, ankle: 46, chest: -22, neckPitch: -16, jaw: 24, shoulderRoll: 34, tailLift: -24 }, [-200, 0, 0]],
    [0.74, { hipPitch: -30, knee: 40, chest: -6, shoulderRoll: 16, tailLift: -8 }, [-330, 0, 0]],
    [0.86, { hipPitch: -26, knee: 46, chest: 8, neckPitch: -8, tailLift: 6 }, [-356, 0, 0]],
    [1, {}, [-360, 0, 0]]),

  /* ----------------------------------- wings ---------------------------------- */
  shear: clip('wing', 0.8, 0.5, [0, {}],
    [0.3, { 'R.flap': 40, 'R.wingSweep': 34, 'R.wingFold': 30, 'L.flap': -10, chestYaw: -14, neckYaw: 14, ...whip(-8) }, [0, -18, -30]],
    [0.42, { 'R.flap': 44, 'R.wingSweep': 38, 'R.wingFold': 30, 'L.flap': -14, chestYaw: -16, neckYaw: 16, ...whip(-9) }, [0, -22, -36]],
    [0.58, { 'R.flap': -26, 'R.wingSweep': -44, 'R.wingFold': -24, 'L.flap': 24, chestYaw: 18, neckYaw: -18, jaw: 16, ...whip(12) }, [6, 30, 34]],
    [0.72, { 'R.flap': -16, 'R.wingSweep': -28, 'R.wingFold': -14, 'L.flap': 14, chestYaw: 12, neckYaw: -12, ...whip(8) }, [4, 20, 20]],
    [1, {}]),
  /** Once around its own length, with both edges out. */
  corkscrew: clip('wing', 1.0, [0.36, 0.62], [0, {}],
    [0.16, { flap: 20, wingSweep: 30, wingFold: 26, hipPitch: 30, chest: -6 }, [-6, 0, 24]],
    [0.36, { flap: -14, wingSweep: -30, wingFold: -20, hipPitch: 40, neckPitch: 8, jaw: 14 }, [4, 0, -100]],
    [0.62, { flap: -14, wingSweep: -30, wingFold: -20, hipPitch: 40, neckPitch: 8, jaw: 14 }, [4, 0, -260]],
    [0.82, { flap: 8, wingSweep: 0, hipPitch: 20 }, [0, 0, -352]],
    [1, {}, [0, 0, -360]]),

  /* ----------------------------------- blades ---------------------------------- */
  /** It leans into it and lets the speed do the cutting. */
  pass: clip('blade', 0.8, 0.5, [0, {}],
    [0.26, { ...some(CROUCH, 0.7), chest: 4, chestYaw: -8, neckYaw: 8, bladeL: -14, bladeR: 14, neckPitch: -6, tailLift: -6 }, [3, -12, 12]],
    [0.5, { forePitch: -30, foreKnee: 14, hipPitch: 30, knee: -18, chest: -6, rump: 8, chestYaw: 6, neckPitch: 4, jaw: 24, bladeL: 10, bladeR: -10, tailLift: 10 }, [-4, 10, -14]],
    [0.72, { ...some(CROUCH, 0.4), chest: 4, jaw: 10, tailLift: 4 }, [2, 5, -5]],
    [1, {}]),
  /** Around on the spot, blades out, for when they are everywhere. */
  reel: clip('blade', 1.1, [0.36, 0.6], [0, {}],
    [0.16, { ...some(CROUCH, 0.9), chestYaw: -12, neckYaw: -10, chest: 4, bladeL: -16, bladeR: 16, ...whip(14) }, [2, -24, 6]],
    [0.36, { ...some(CROUCH, 0.5), chestYaw: 14, neckYaw: 24, jaw: 22, ...whip(-20) }, [0, 110, -10]],
    [0.6, { ...some(CROUCH, 0.5), chestYaw: 14, neckYaw: 24, jaw: 24, ...whip(-22) }, [0, 262, -10]],
    [0.8, { ...some(CROUCH, 0.7), chestYaw: 4, neckYaw: 8, jaw: 10, ...whip(-10) }, [0, 350, 0]],
    [1, {}, [0, 360, 0]]),
} satisfies Record<string, Swing>;

/** For the wave between two fights, and for the hangar. It suits no blade, so FIRE never picks it. */
export const roar = clip(undefined, 1.9, 0.4, [0, {}],
  [0.14, { ...some(CROUCH, 0.6), chest: 10, neckPitch: 14, headPitch: 10 }, [4, 0, 0]],
  [0.34, { forePitch: -6, chest: -16, neckPitch: -24, headPitch: -16, jaw: 40, mane: -14, trunk0: -84, trunk1: -26, trunk2: -20, flap: 40, wingSweep: -20, wingFold: -20, shoulderRoll: 34, tailLift: 16 }, [-8, 0, 0]],
  [0.5, { forePitch: -6, chest: -17, neckPitch: -25, neckYaw: 14, headPitch: -17, jaw: 44, mane: -18, trunk0: -90, trunk1: -28, trunk2: -22, flap: 34, wingSweep: -22, wingFold: -20, shoulderRoll: 38, tailLift: 18 }, [-8, 0, 0]],
  [0.68, { forePitch: -6, chest: -16, neckPitch: -24, neckYaw: -14, headPitch: -16, jaw: 42, mane: -16, trunk0: -86, trunk1: -26, trunk2: -20, flap: 40, wingSweep: -20, wingFold: -20, shoulderRoll: 34, tailLift: 16 }, [-8, 0, 0]],
  [0.84, { ...some(CROUCH, 0.2), chest: 2, neckPitch: 4, jaw: 8 }],
  [1, {}]);

export const swings: readonly Swing[] = Object.values(clips);

/** Down out of the sky, for as long as that takes. What the legs do is up to whoever falls. */
export const stoop = clip(undefined, 3, 0.99, [0, {}],
  [0.03, { ...some(CROUCH, 0.4), chest: -8, neckPitch: -12, jaw: 6 }, [-10, 0, 0]],
  [0.09, { chest: -4, neckPitch: -18, headPitch: -8, jaw: 34, tailLift: 12, bladeL: 8, bladeR: -8 }, [26, 0, 0]],
  [0.96, { chest: -4, neckPitch: -18, headPitch: -8, jaw: 36, tailLift: 12, bladeL: 8, bladeR: -8 }, [28, 0, 0]],
  [1, {}]);

/** And what comes after it. */
export const crash = clip(undefined, 0.66, 0.15, [0, { ...some(CROUCH, 0.3), jaw: 30 }, [12, 0, 0]],
  [0.14, { ...CROUCH, chest: 12, neckPitch: -14, jaw: 34, tailLift: 16, flap: -20, shoulderRoll: 20 }, [8, 0, 0]],
  [0.34, { ...some(CROUCH, 1.15), chest: 12, neckPitch: -20, jaw: 20, tailLift: 8, flap: -10, shoulderRoll: 14 }, [6, 0, 0]],
  [0.7, { ...some(CROUCH, 0.6), chest: 5, neckPitch: -8, jaw: 6 }, [2, 0, 0]],
  [1, {}]);
