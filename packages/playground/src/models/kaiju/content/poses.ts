import type { Pose, Swing } from '#engine';

/**
 * Legs come in very different shapes here, so poses leave them at their own stance and only add to it in `loop`.
 * Signs: negative pitch swings a limb or a neck up and forward, positive roll moves a limb away from the body.
 */
const PI2 = Math.PI * 2;

export const poses: Pose[] = [
  {
    id: 'loom', name: 'LOOM', grounded: true, throttle: 0.4, view: [26, -2], suits: [],
    joints: {},
    loop: (t) => ({ joints: { bodyPitch: Math.sin(t * 0.7) * 1.6, shoulderPitch: Math.sin(t * 0.7 + 0.7) * 3, neckYaw: Math.sin(t * 0.31) * 9 } }),
  },
  {
    id: 'roar', name: 'ROAR', grounded: true, throttle: 0.9, view: [30, -8], suits: [],
    joints: { bodyPitch: -14, neckPitch: -24, headPitch: -12, jaw: 48, shoulderPitch: -34, shoulderRoll: 44, elbow: -50, wingYaw: -6, wingRoll: 28, tailLift: 14 },
    loop: (t) => ({ joints: { jaw: Math.sin(t * 17) * 3, headPitch: Math.sin(t * 13) * 1.4, bodyPitch: Math.sin(t * 1.4) * 1.6 } }),
  },
  {
    id: 'march', name: 'MARCH', grounded: true, attitude: [3, 0, 0], throttle: 0.5, view: [48, 0], suits: ['leg'],
    joints: { neckPitch: 4 },
    loop: (t) => {
      const a = t * 1.7, s = Math.sin(a), c = Math.cos(a);
      return {
        attitude: [0, 0, s * 2.2],
        joints: {
          'L.hipPitch': s * 21, 'R.hipPitch': -s * 21, 'L.knee': Math.max(0, -c) * 30, 'R.knee': Math.max(0, c) * 30, 'L.ankle': -s * 13, 'R.ankle': s * 13,
          'L.shoulderPitch': -s * 13, 'R.shoulderPitch': s * 13, bodyYaw: s * 6, neckYaw: -s * 5, tail0: s * 8, tail1: Math.sin(a - 0.7) * 8,
        },
      };
    },
  },
  {
    id: 'exhale', name: 'EXHALE', grounded: true, throttle: 1, view: [58, 2], suits: ['breath'],
    joints: { bodyPitch: 16, neckPitch: 8, headPitch: 6, jaw: 42, shoulderPitch: 16, shoulderRoll: 34, elbow: -64, wingYaw: 40, tailLift: 10 },
    loop: (t) => ({ joints: { neckYaw: Math.sin(t * 0.8) * 14, jaw: Math.sin(t * 21) * 1.5 } }),
  },
  {
    id: 'grapple', name: 'GRAPPLE', grounded: true, attitude: [4, -12, 0], throttle: 0.7, view: [-36, 0], suits: ['swipe'],
    joints: { bodyPitch: 12, bodyYaw: -10, 'L.shoulderPitch': -86, 'L.shoulderRoll': 34, 'L.elbow': -34, 'R.shoulderPitch': -52, 'R.shoulderRoll': 52, 'R.elbow': -66, neckPitch: -10, jaw: 26 },
    loop: (t) => ({ joints: { 'L.elbow': Math.sin(t * 1.9) * 7, 'R.elbow': Math.sin(t * 1.9 + 1.4) * 7, bodyPitch: Math.sin(t * 1.9) * 2 } }),
  },
  {
    id: 'lash', name: 'LASH', grounded: true, attitude: [0, 34, 0], throttle: 0.6, view: [128, 8], suits: ['sweep'],
    joints: { bodyPitch: 14, bodyYaw: 26, neckYaw: 40, shoulderRoll: 30, tailLift: 6 },
    loop: (t) => { const s = Math.sin(t * 1.5); return { attitude: [0, s * 14, 0], joints: { tail0: s * 24, tail1: Math.sin(t * 1.5 - 0.4) * 20, tail2: Math.sin(t * 1.5 - 0.8) * 16, tail3: Math.sin(t * 1.5 - 1.2) * 14 } }; },
  },
  {
    id: 'aloft', name: 'ALOFT', grounded: false, height: 5, attitude: [14, 0, 0], throttle: 1, view: [24, -10], suits: ['wing'],
    joints: { hipPitch: 26, knee: 44, ankle: 34, shoulderPitch: 24, shoulderRoll: 20, elbow: -50, wingYaw: 0, wingRoll: 12, neckPitch: -14, tailLift: -8 },
    loop: (t) => { const a = t * PI2 * 0.42; return { height: Math.sin(a - 1.2) * 0.9, joints: { wingYaw: Math.sin(a) * 30, wingRoll: Math.cos(a) * 14, bodyPitch: Math.sin(a) * 3 } }; },
  },
  {
    id: 'dormant', name: 'DORMANT', grounded: true, attitude: [8, 0, 0], throttle: 0.05, view: [34, 6],
    joints: { bodyPitch: 34, neckPitch: 32, headPitch: 18, jaw: 0, shoulderPitch: -18, shoulderRoll: 4, elbow: -30, wingYaw: 62, wingRoll: -18, tailLift: -6 },
    loop: (t) => ({ joints: { bodyPitch: Math.sin(t * 0.5) * 1.6 } }),
  },
];

/** What FIRE does with a claw. Seven keys: ready, two of wind-up, the cut, two of follow-through, back. */
export const swings: Swing[] = [
  { // Down from overhead.
    time: 1.5, hit: 0.52,
    limb: { shoulderPitch: [-40, -140, -156, -60, -14, -6, -20], shoulderRoll: [20, 26, 28, 8, -4, 4, 16], elbow: [-50, -66, -70, -12, -14, -30, -50] },
    body: { bodyYaw: [0, -12, -18, 12, 22, 14, 0], bodyPitch: [0, -10, -14, 16, 22, 12, 0] },
  },
  { // Across from outside.
    time: 1.5, hit: 0.52,
    limb: { shoulderPitch: [-40, -66, -74, -84, -76, -50, -20], shoulderRoll: [30, 88, 98, 24, -18, 0, 16], elbow: [-40, -40, -34, -8, -20, -40, -50] },
    body: { bodyYaw: [0, -24, -34, 16, 34, 20, 0], bodyPitch: [0, 0, 2, 8, 10, 4, 0] },
  },
];
