import type { Pose } from '#engine';

/** How the swarm holds itself. `spread` moves every flight away from the core, `tilt` leans its ring. Positive pitch dips the nose. */
export const poses: Pose[] = [
  { id: 'hover', name: 'HOVER', grounded: false, joints: {}, throttle: 0.25, suits: [], loop: (t) => ({ height: Math.sin(t * 0.9) * 0.16, attitude: [Math.sin(t * 0.6) * 1.4, 0, Math.sin(t * 0.47) * 2] }) },
  { id: 'dormant', name: 'DORMANT', grounded: false, joints: { spread: -2 }, throttle: 0, suits: [], loop: (t) => ({ height: Math.sin(t * 0.4) * 0.06 }) },
  { id: 'cruise', name: 'CRUISE', grounded: false, attitude: [9, 0, 0], joints: { spread: 0.6, tilt: 12 }, throttle: 0.8, suits: [], loop: (t) => ({ height: Math.sin(t * 1.3) * 0.1, attitude: [Math.sin(t * 1.1) * 1, 0, Math.sin(t * 0.8) * 3] }) },
  { id: 'bank', name: 'HARD BANK', grounded: false, attitude: [-8, 0, -32], joints: { spread: 1.4, tilt: -20 }, throttle: 1, suits: [], loop: (t) => ({ attitude: [Math.sin(t * 1.9) * 1.2, 0, Math.sin(t * 1.4) * 2.4] }) },
  { id: 'storm', name: 'STORM', grounded: false, attitude: [-6, 0, 0], joints: { spread: 3.4 }, throttle: 0.6, suits: ['drone'], loop: (t) => ({ height: Math.sin(t * 1.2) * 0.2, joints: { tilt: Math.sin(t * 0.7) * 24 } }) },
  { id: 'offer', name: 'OPEN HEART', grounded: false, height: 0.8, attitude: [-16, 0, 0], joints: { spread: 5, open: 70 }, throttle: 0.3, loop: (t) => ({ height: Math.sin(t * 0.6) * 0.2 }) },
];
