import type { Pose } from '#engine';

/** Lunges bend the front leg until both feet are down, whatever legs are fitted. */
const plant: Pose['plant'] = { side: 'L', channels: { hipPitch: 1, knee: -1 } };

/** Joint channels: negative pitch swings a limb forward, positive roll moves it away from the body. Nothing here is quick. */
export const poses: Pose[] = [
  {
    id: 'watch', name: 'ON WATCH', grounded: true, throttle: 0.3, suits: [],
    joints: { shoulderPitch: 2, shoulderRoll: 17, elbow: -20, hipPitch: -5, knee: 11, ankle: -6, hipRoll: 7, hipTwist: 11, weaponPitch: 24, grip: 44 },
    loop: (t) => ({ joints: { shoulderPitch: Math.sin(t * 0.6) * 0.9, waistPitch: Math.sin(t * 0.6) * 0.4, neckYaw: Math.sin(t * 0.23) * 12 } }),
  },
  {
    id: 'advance', name: 'ADVANCE', grounded: true, attitude: [3, 0, 0], throttle: 0.5, view: [34, 0],
    joints: { shoulderRoll: 15, elbow: -30, hipRoll: 5, hipTwist: 5, weaponPitch: 30 },
    loop: (t) => {
      const a = t * 1.7, s = Math.sin(a), c = Math.cos(a);
      return {
        attitude: [0, 0, s * 2.2],
        joints: {
          'L.hipPitch': -6 + s * 22, 'R.hipPitch': -6 - s * 22, 'L.knee': 12 + Math.max(0, -c) * 38, 'R.knee': 12 + Math.max(0, c) * 38,
          'L.ankle': -4 - s * 11, 'R.ankle': -4 + s * 11, 'L.shoulderPitch': -s * 14, 'R.shoulderPitch': s * 14, waistYaw: s * 6,
        },
      };
    },
  },
  {
    id: 'broadside', name: 'FIRE MISSION', grounded: true, plant, attitude: [0, 22, 0], throttle: 0.3, view: [-32, 2], suits: ['gun'],
    joints: { 'R.shoulderPitch': -78, 'R.shoulderRoll': 10, 'R.elbow': -10, 'R.weaponPitch': 88, 'L.shoulderPitch': -50, 'L.shoulderRoll': 18, 'L.elbow': -40, 'L.weaponPitch': 88, 'R.hipPitch': 16, 'R.knee': 8, 'R.ankle': -24, 'L.hipPitch': -28, 'L.knee': 34, 'L.ankle': -6, hipRoll: 13, hipTwist: 14, waistYaw: -12, neckYaw: -8 },
    loop: (t) => ({ joints: { shoulderPitch: Math.sin(t * 0.5) * 0.6 } }),
  },
  {
    id: 'wall', name: 'SHIELD WALL', grounded: true, plant, attitude: [2, 24, 0], throttle: 0.25, view: [18, 2], suits: ['shield'],
    joints: { 'L.shoulderPitch': -34, 'L.shoulderRoll': 10, 'L.elbow': -16, 'L.wristTwist': -72, 'L.weaponPitch': 88, 'R.shoulderPitch': 14, 'R.shoulderRoll': 26, 'R.elbow': -50, 'R.weaponPitch': 60, 'R.hipPitch': 20, 'R.knee': 14, 'R.ankle': -34, 'L.hipPitch': -34, 'L.knee': 44, 'L.ankle': -10, hipRoll: 13, hipTwist: 14, waistYaw: 8 },
    loop: (t) => ({ joints: { waistPitch: Math.sin(t * 0.7) * 0.6 } }),
  },
  {
    id: 'raise', name: 'HAMMER HELD HIGH', grounded: true, plant, attitude: [-3, -10, 0], throttle: 0.4, view: [-62, 0], suits: ['blunt', 'blade'],
    joints: { 'R.shoulderPitch': -138, 'R.shoulderRoll': 44, 'R.elbow': -22, 'R.weaponPitch': 62, 'L.shoulderPitch': -44, 'L.shoulderRoll': 28, 'L.elbow': -56, 'R.hipPitch': 24, 'R.knee': 14, 'R.ankle': -38, 'L.hipPitch': -28, 'L.knee': 36, 'L.ankle': -8, hipRoll: 14, hipTwist: 10, waistPitch: -8, waistYaw: 8, neckPitch: 6 },
    loop: (t) => {
      // Hold, bring it down, and drag it up again.
      const k = (t * 0.22) % 1, cut = k < 0.5 ? 0 : k < 0.57 ? (k - 0.5) / 0.07 : 1 - (k - 0.57) / 0.43;
      return { joints: { 'R.shoulderPitch': cut * 92, 'R.shoulderRoll': cut * -34, 'R.elbow': cut * 12, waistPitch: cut * 22 } };
    },
  },
  {
    id: 'kneel', name: 'BOARDING', grounded: true, plant, attitude: [4, 14, 0], throttle: 0.1, view: [-30, 3],
    joints: { 'R.shoulderPitch': -10, 'R.shoulderRoll': 20, 'R.elbow': -40, 'L.shoulderPitch': -50, 'L.shoulderRoll': 20, 'L.elbow': -50, 'R.hipPitch': 2, 'R.knee': 92, 'R.ankle': 36, 'L.hipPitch': -96, 'L.knee': 98, 'L.ankle': 0, hipRoll: 9, neckPitch: 8, weaponPitch: 10, 'L.grip': 10 },
    loop: (t) => ({ joints: { waistPitch: Math.sin(t * 0.7) * 0.5 } }),
  },
  {
    id: 'landfall', name: 'LANDFALL', grounded: false, height: 1.4, attitude: [8, -14, 3], throttle: 1, view: [20, -8], suits: ['shield', 'blunt'],
    joints: { shoulderPitch: 10, shoulderRoll: 44, elbow: -34, 'R.hipPitch': -34, 'R.knee': 52, 'L.hipPitch': -10, 'L.knee': 44, ankle: 18, hipRoll: 14, neckPitch: 10, weaponPitch: 60 },
    loop: (t) => ({ height: Math.sin(t * 0.8) * 0.12, attitude: [Math.sin(t * 0.7) * 1, 0, Math.sin(t * 0.5) * 1], joints: { shoulderRoll: Math.sin(t * 0.8) * 2 } }),
  },
];
