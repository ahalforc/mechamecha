import type { Pose, Swing } from '#engine';

/** Lunges bend the front leg until both feet are down, whatever legs are fitted. */
const plant: Pose['plant'] = { side: 'L', channels: { hipPitch: 1, knee: -1 } };

/** Joint channels: negative pitch swings a limb forward, positive roll moves it away from the body. */
export const poses: Pose[] = [
  {
    id: 'standby', name: 'STANDBY', grounded: true, throttle: 0.35, suits: [],
    joints: { shoulderPitch: 4, shoulderRoll: 16, elbow: -16, hipPitch: -5, knee: 12, ankle: -8, hipRoll: 7, hipTwist: 12, weaponPitch: 24 },
    loop: (t) => ({ height: 0, joints: { shoulderPitch: Math.sin(t * 1.1) * 1.2, shoulderRoll: Math.sin(t * 1.1 + 0.6) * 0.8, waistPitch: Math.sin(t * 1.1) * 0.6 } }),
  },
  {
    id: 'descend', name: 'DESCENT', grounded: false, height: 0.6, attitude: [6, -14, -4], throttle: 0.75, view: [14, 1], suits: ['wing', 'seraph'],
    joints: { 'R.shoulderPitch': 12, 'R.shoulderRoll': 46, 'R.elbow': -20, 'L.shoulderPitch': 26, 'L.shoulderRoll': 30, 'L.elbow': -32, 'R.hipPitch': -22, 'R.knee': 38, 'L.hipPitch': 2, 'L.knee': 52, hipRoll: 13, ankle: 40, neckPitch: 10, 'R.neckYaw': 0, grip: 26, weaponPitch: 62 },
    loop: (t) => ({ height: Math.sin(t * 0.9) * 0.14, attitude: [Math.sin(t * 0.7) * 1.2, 0, Math.sin(t * 0.5) * 1.2], joints: { knee: Math.sin(t * 0.9 + 1) * 2.5, shoulderRoll: Math.sin(t * 0.9) * 2 } }),
  },
  {
    id: 'guard', name: 'GUARD', grounded: true, plant, attitude: [0, -18, 0], throttle: 0.3, view: [-34, 4], suits: ['blade', 'blunt'],
    joints: { 'R.shoulderPitch': -62, 'R.shoulderRoll': 24, 'R.elbow': -58, 'R.weaponPitch': -30, 'L.shoulderPitch': -38, 'L.shoulderRoll': 30, 'L.elbow': -82, 'R.hipPitch': 18, 'R.knee': 8, 'R.ankle': -26, 'L.hipPitch': -42, 'L.knee': 48, 'L.ankle': -6, hipRoll: 14, hipTwist: 14, waistPitch: 6, neckYaw: 16 },
    loop: (t) => ({ joints: { waistPitch: Math.sin(t * 1.6) * 1.2, elbow: Math.sin(t * 1.6 + 0.5) * 1.5 } }),
  },
  {
    id: 'aim', name: 'FIRING LINE', grounded: true, plant, attitude: [0, 24, 0], throttle: 0.3, view: [-32, 3], suits: ['gun'],
    joints: { 'R.shoulderPitch': -86, 'R.shoulderRoll': 6, 'R.elbow': -4, 'R.weaponPitch': 88, 'L.shoulderPitch': -58, 'L.shoulderRoll': 14, 'L.elbow': -32, 'L.weaponPitch': 88, 'R.hipPitch': 17, 'R.knee': 6, 'R.ankle': -23, 'L.hipPitch': -33, 'L.knee': 39, 'L.ankle': -6, hipRoll: 13, hipTwist: 16, waistYaw: -14, neckYaw: -10 },
    loop: (t) => ({ joints: { shoulderPitch: Math.sin(t * 0.9) * 0.8 } }),
  },
  {
    id: 'kneel', name: 'KNEEL', grounded: true, plant, attitude: [6, 12, 0], throttle: 0.15, view: [-30, 3],
    joints: { 'R.shoulderPitch': -30, 'R.shoulderRoll': 18, 'R.elbow': -70, 'L.shoulderPitch': 8, 'L.shoulderRoll': 26, 'L.elbow': -30, 'R.hipPitch': 2, 'R.knee': 94, 'R.ankle': 40, 'L.hipPitch': -104, 'L.knee': 104, 'L.ankle': 0, hipRoll: 8, neckPitch: -8, weaponPitch: 10 },
    loop: (t) => ({ joints: { waistPitch: Math.sin(t * 1.2) * 0.8 } }),
  },
  {
    id: 'walk', name: 'MARCH', grounded: true, attitude: [4, 0, 0], throttle: 0.4, view: [38, 4],
    joints: { shoulderRoll: 12, elbow: -34, hipRoll: 4, hipTwist: 4, weaponPitch: 30 },
    loop: (t) => {
      const a = t * 3.1, s = Math.sin(a), c = Math.cos(a);
      return {
        attitude: [0, 0, s * 1.6],
        joints: {
          'L.hipPitch': -6 + s * 27, 'R.hipPitch': -6 - s * 27, 'L.knee': 12 + Math.max(0, -c) * 46, 'R.knee': 12 + Math.max(0, c) * 46,
          'L.ankle': -4 - s * 13, 'R.ankle': -4 + s * 13, 'L.shoulderPitch': -s * 24, 'R.shoulderPitch': s * 24, waistYaw: s * 7,
        },
      };
    },
  },
  {
    id: 'strike', name: 'OVERHEAD', grounded: true, plant, attitude: [-4, -10, 0], throttle: 0.4, view: [-40, 3], suits: ['blade', 'blunt'],
    joints: { 'R.shoulderPitch': -158, 'R.shoulderRoll': 20, 'R.elbow': -62, 'R.weaponPitch': -36, 'L.shoulderPitch': -44, 'L.shoulderRoll': 34, 'L.elbow': -50, 'R.hipPitch': 28, 'R.knee': 12, 'R.ankle': -40, 'L.hipPitch': -30, 'L.knee': 36, 'L.ankle': -6, hipRoll: 13, hipTwist: 10, waistPitch: -8, waistYaw: 10, neckPitch: 8 },
    loop: (t) => {
      // Hold, cut, recover.
      const k = (t * 0.45) % 1, cut = k < 0.55 ? 0 : k < 0.64 ? (k - 0.55) / 0.09 : 1 - (k - 0.64) / 0.36;
      return { joints: { 'R.shoulderPitch': cut * 112, 'R.elbow': cut * 46, waistPitch: cut * 24, 'R.weaponPitch': cut * 46 } };
    },
  },
  {
    id: 'ascend', name: 'FULL BURN', grounded: false, height: 0.8, attitude: [38, -20, 6], throttle: 1, view: [-48, 2],
    joints: { shoulderPitch: 34, shoulderRoll: 26, elbow: -24, 'R.hipPitch': 8, 'L.hipPitch': 22, 'R.knee': 20, 'L.knee': 34, ankle: 46, hipRoll: 7, neckPitch: -30, weaponPitch: 70, waistPitch: -6 },
    loop: (t) => ({ height: Math.sin(t * 1.7) * 0.12, attitude: [Math.sin(t * 1.3) * 1.5, 0, Math.sin(t * 0.8) * 5], joints: { hipPitch: Math.sin(t * 2.1) * 2 } }),
  },
  {
    id: 'crucible', name: 'CRUCIBLE', grounded: false, height: 1, attitude: [0, 0, 0], throttle: 0.4, view: [10, 2], suits: ['wing', 'relic'],
    joints: { shoulderPitch: 0, shoulderRoll: 88, elbow: -4, hipPitch: 2, hipRoll: 3, knee: 8, ankle: 52, neckPitch: 18, grip: 8, wrist: -10 },
    loop: (t) => ({ height: Math.sin(t * 0.7) * 0.18, joints: { shoulderRoll: Math.sin(t * 0.7) * 2 } }),
  },
];

/**
 * What FIRE does with a blade in the right hand: four cuts that run into each other, each starting about where the last
 * one ended. Seven keys: ready, two of wind-up, the cut, two of follow-through, back. The way to the cut is short, and most
 * of the way around happens in a single step, which is what makes it snap.
 */
export const swings: Swing[] = [
  { // Down from the shoulder, to the other hip.
    time: 0.46, hit: 0.42,
    limb: { shoulderPitch: [-90, -164, -172, -58, -20, -16, -26], shoulderRoll: [22, 26, 24, 0, -18, -16, 4], elbow: [-50, -78, -84, -6, -4, -14, -28], weaponPitch: [0, -50, -58, 40, 72, 66, 34], wristTwist: [0, 10, 14, 20, 26, 20, 0] },
    body: { waistYaw: [0, -22, -30, 16, 36, 32, 8], waistPitch: [0, -10, -14, 16, 22, 16, 4] },
  },
  { // And straight back up and out, with the back of the hand.
    time: 0.42, hit: 0.4,
    limb: { shoulderPitch: [-20, -30, -34, -78, -118, -122, -80], shoulderRoll: [-18, -26, -28, 24, 74, 80, 44], elbow: [-10, -34, -40, -4, -10, -24, -34], weaponPitch: [66, 70, 72, 88, 70, 48, 24], wristTwist: [26, -40, -56, -66, -60, -36, 0] },
    body: { waistYaw: [30, 38, 40, -4, -30, -32, -14], waistPitch: [14, 16, 16, 0, -10, -10, -4] },
  },
  { // Flat, across from outside.
    time: 0.44, hit: 0.41,
    limb: { shoulderPitch: [-80, -76, -78, -84, -80, -66, -34], shoulderRoll: [60, 92, 100, 22, -26, -24, 8], elbow: [-40, -52, -44, -2, -8, -26, -30], weaponPitch: [30, 58, 62, 88, 86, 66, 30], wristTwist: [20, 74, 86, 76, 66, 40, 0] },
    body: { waistYaw: [-14, -36, -44, 20, 46, 36, 8], waistPitch: [0, 2, 2, 6, 8, 6, 0] },
  },
  { // The last one: a long breath, then all of it from over the head.
    time: 0.72, hit: 0.5,
    limb: { shoulderPitch: [-60, -150, -178, -176, -40, -14, -26], shoulderRoll: [16, 40, 18, 12, 0, 2, 12], elbow: [-40, -70, -92, -86, -2, -4, -28], weaponPitch: [20, -40, -66, -60, 66, 78, 30], wristTwist: [0, 0, 0, 0, 0, 0, 0] },
    body: { waistYaw: [10, -20, -26, -22, 14, 18, 0], waistPitch: [0, -14, -22, -20, 30, 34, 6] },
  },
];
