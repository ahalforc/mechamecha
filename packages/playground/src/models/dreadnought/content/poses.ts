import type { Pose } from '#engine';

/** Ship attitudes. Positive pitch dips the bow, positive roll drops the starboard side. */
export const poses: Pose[] = [
  { id: 'drydock', name: 'DRY DOCK', grounded: false, joints: {}, throttle: 0, suits: [] },
  { id: 'cruise', name: 'CRUISE', grounded: false, joints: {}, throttle: 0.55, suits: [], loop: (t) => ({ height: Math.sin(t * 0.5) * 0.12, attitude: [Math.sin(t * 0.31) * 0.6, 0, Math.sin(t * 0.23) * 1.1] }) },
  { id: 'flank', name: 'FLANK SPEED', grounded: false, attitude: [-7, 0, -5], joints: {}, throttle: 1, suits: [], loop: (t) => ({ height: Math.sin(t * 2.2) * 0.05, attitude: [Math.sin(t * 1.7) * 0.4, 0, Math.sin(t * 1.1) * 0.6] }) },
  { id: 'broadside', name: 'BROADSIDE', grounded: false, attitude: [0, 0, 11], joints: { elevation: -12 }, bearing: 90, throttle: 0.3, suits: ['battery'], loop: (t) => ({ height: Math.sin(t * 0.5) * 0.1, attitude: [0, 0, Math.sin(t * 0.4) * 0.8] }) },
  { id: 'breach', name: 'BREACH', grounded: false, height: 1, attitude: [-24, 0, -7], joints: {}, throttle: 1, suits: [], loop: (t) => ({ attitude: [Math.sin(t * 0.8) * 1.4, 0, Math.sin(t * 0.6) * 1.6] }) },
  { id: 'dive', name: 'ORBITAL DROP', grounded: false, height: 1, attitude: [26, 0, 9], joints: {}, throttle: 0.8, loop: (t) => ({ attitude: [Math.sin(t * 2.6) * 0.7, 0, Math.sin(t * 1.9) * 0.9] }) },
];
