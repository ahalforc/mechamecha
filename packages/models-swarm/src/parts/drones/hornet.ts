import { definePart, range } from '#engine';
import { flight } from './_flight.ts';

export const hornet = definePart({
  id: 'drone.hornet', kind: 'drone', name: 'HORNETS', blurb: 'Small, angry, and each carries two of something smaller and angrier.',
  tags: ['insect', 'machine', 'gun'], stats: { drones: 8, firepower: 88, mass: 9, power: -20 },
  params: { count: range('Drones', 4, 14, 8), radius: range('Orbit', 3.6, 8, 6.2, 0.1), size: range('Size', 0.6, 1.6, 1.15), speed: range('Speed', -90, 90, 32) },
  build(b, p) {
    flight(b, { n: p.count, r: p.radius, speed: p.speed, size: p.size }, (i) => {
      for (let k = 0; k < 4; k++) b.sphere(0.2 - Math.abs(k - 1) * 0.03, { at: [0, 0, 0.34 - k * 0.24], squash: [1, 0.9, 0.8], seg: 8, rows: 5, mat: k % 2 ? 'secondary' : 'primary' });
      b.cyl(0.05, 0.3, { r2: 0.005, axis: 'z', at: [0, 0, -0.62], rot: [0, 180, 0], seg: 5, mat: 'white' });
      b.mirror(() => { b.cyl(0.08, 0.5, { axis: 'z', at: [0.27, -0.1, 0.04], seg: 6, mat: 'joint' }); b.cyl(0.06, 0.03, { axis: 'z', at: [0.27, -0.1, 0.3], seg: 6, mat: 'hazard' }); b.prism([[0, 0.06], [0.8, 0.24], [0.74, -0.14], [0, -0.1]], 0.03, { axis: 'y', at: [0.06, 0.18, 0.04], rot: [0, 18, 20], mat: 'glass', bevel: 0 }); b.sphere(0.08, { at: [0.12, 0.06, 0.48], seg: 6, rows: 4, mat: 'glow' }); });
      b.muzzle({ at: [0.27, -0.1, 0.36], shot: 'homing', rate: 0.5, delay: (i * 0.41) % 2, size: 0.6 });
    });
  },
});
