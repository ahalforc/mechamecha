import type { Pose } from '#engine';
import { bipedGait, quadGait, wingBeat, type Joints } from './gaits.ts';

/**
 * Legs stand in very different ways here, so poses leave them at their own stance and only add to it in `loop`.
 * Signs: negative pitch swings a leg, a neck or the head up and forward, positive roll moves a limb away from the body.
 */
const { sin, cos } = Math;
const still = (joints: Joints) => (more: Joints = {}) => { const out: Joints = { ...joints }; for (const [k, v] of Object.entries(more)) out[k] = (out[k] ?? 0) + v; return { joints: out }; };

export const poses: Pose[] = [
  {
    id: 'guard', name: 'ON GUARD', grounded: true, throttle: 0.4, view: [32, 3], suits: [], joints: {},
    loop: (t) => ({ joints: { chest: sin(t * 1.1) * 0.8, neckYaw: sin(t * 0.37) * 9, neckPitch: sin(t * 0.53) * 3, headPitch: sin(t * 0.53 + 1) * 3 } }),
  },
  {
    id: 'roar', name: 'ROAR', grounded: true, attitude: [-7, 0, 0], throttle: 0.9, view: [36, -6], suits: [],
    joints: { chest: -14, neckPitch: -24, headPitch: -16, jaw: 42, tailLift: 14, flap: 52, wingSweep: 4, wingFold: 4 },
    loop: (t) => still({ forePitch: -4, foreAnkle: 25, hipPitch: 8, ankle: -1, trunk0: -84, trunk1: -26, trunk2: -20, mane: -12, shoulderRoll: 26 })({ jaw: sin(t * 19) * 3, headPitch: sin(t * 13) * 1.6, neckYaw: sin(t * 0.9) * 8 }),
  },
  {
    id: 'stalk', name: 'STALK', grounded: true, attitude: [3, 0, 0], throttle: 0.2, view: [48, 5], suits: ['feline', 'canine', 'swift'],
    joints: { neckPitch: 12, headPitch: -10, tailLift: -4 },
    loop: (t) => {
      const legs = { ...quadGait({ a: t * 1.7, reach: 15, lift: 24, run: 0 }) };
      for (const s of ['L.', 'R.']) for (const [k, v] of Object.entries({ forePitch: 26, foreKnee: -50, foreAnkle: 21, hipPitch: -26, knee: 46, ankle: -23 })) legs[s + k] = (legs[s + k] ?? 0) + v;
      return { joints: legs };
    },
  },
  {
    id: 'walk', name: 'WALK', grounded: true, throttle: 0.5, view: [58, 4], suits: ['foreleg'], joints: {},
    loop: (t) => ({ joints: quadGait({ a: t * 2.9, reach: 19, lift: 34, run: 0 }) }),
  },
  {
    id: 'gallop', name: 'GALLOP', grounded: false, height: 0.6, throttle: 1, view: [66, 4], suits: ['foreleg'], joints: { neckPitch: 8, tailLift: 6 },
    loop: (t) => { const a = t * 9.5; return { height: 0.8 + sin(a - 0.6) * 0.8, attitude: [cos(a - 0.3) * 6, 0, 0], joints: quadGait({ a, reach: 40, lift: 46, run: 1 }) }; },
  },
  {
    id: 'stride', name: 'STRIDE', grounded: true, throttle: 0.5, view: [56, 2], suits: ['arm', 'wing'], joints: { wingFold: 118, wingSweep: 58, flap: 34, wingTip: 0 },
    loop: (t) => ({ joints: bipedGait({ a: t * 3, reach: 22, lift: 36, run: 0 }) }),
  },
  {
    id: 'sprint', name: 'SPRINT', grounded: false, height: 0.4, attitude: [6, 0, 0], throttle: 1, view: [66, 2], suits: ['arm'], joints: { neckPitch: -8, wingFold: 118, wingSweep: 58, flap: 34, wingTip: 0 },
    loop: (t) => { const a = t * 9; return { height: 0.5 + Math.abs(sin(a + 0.4)) * 0.8, joints: bipedGait({ a, reach: 40, lift: 58, run: 1 }) }; },
  },
  {
    id: 'pounce', name: 'POUNCE', grounded: false, height: 5, attitude: [-14, 0, 0], throttle: 1, view: [50, -8], suits: ['feline', 'canine', 'swift'],
    joints: { chest: -10, rump: 12, neckPitch: 8, jaw: 40, tailLift: 14 },
    loop: (t) => still({ forePitch: -88, foreKnee: 22, foreAnkle: -34, foreRoll: 9, hipPitch: 48, knee: -34, ankle: 36, shoulderPitch: -76, shoulderRoll: 30, elbow: 46 })({ neckYaw: sin(t * 0.8) * 5 }),
  },
  {
    id: 'rear', name: 'REAR UP', grounded: true, attitude: [-29, 0, 0], throttle: 0.8, view: [44, -8], suits: ['hulk'],
    joints: { chest: -18, neckPitch: -4, jaw: 26, tailLift: 18 },
    loop: (t) => { const s = sin(t * 2.4); return still({ 'L.forePitch': -56, 'R.forePitch': -44, 'L.foreKnee': -40, 'R.foreKnee': -58, foreAnkle: 34, hipPitch: 24, ankle: 5, trunk0: -84, trunk1: -26, trunk2: -18 })({ 'L.forePitch': s * 9, 'R.forePitch': -s * 9, headPitch: s * 2 }); },
  },
  {
    id: 'soar', name: 'SOAR', grounded: false, height: 7, attitude: [6, 0, 0], throttle: 0.9, view: [34, -14], suits: ['wing'],
    joints: { flap: 4, wingSweep: 2, wingFold: 8, wingTip: 0, neckPitch: 10, headPitch: -6, tailLift: 4 },
    loop: (t) => { const a = t * 3.1; return { height: -sin(a - 0.5) * 0.7, joints: still({ hipPitch: 104, knee: -58, ankle: 26, toe: 44 })(wingBeat(a, 0.8)).joints }; },
  },
  {
    id: 'rest', name: 'AT REST', grounded: true, throttle: 0.05, view: [36, 9],
    joints: { chest: 4, neckPitch: 26, headPitch: -8, jaw: 0, tailLift: -10, wingFold: 128, wingSweep: 62, flap: 30, wingTip: 0 },
    loop: (t) => still({ forePitch: 38, foreKnee: -76, foreAnkle: 34, hipPitch: -40, knee: 78, ankle: -38 })({ chest: sin(t * 0.6) * 1.2 }),
  },
];
