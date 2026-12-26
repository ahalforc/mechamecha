import { definePart, range } from '#engine';
import { flight } from './_flight.ts';

export const arc = definePart({
  id: 'drone.arc', kind: 'drone', name: 'ARC MITES', blurb: 'Two of them make a spark. A ring of them makes weather.',
  tags: ['machine', 'relic', 'gun'], stats: { drones: 10, firepower: 78, mass: 5, power: -36 },
  params: { count: range('Drones', 5, 16, 10), radius: range('Orbit', 3.6, 8, 5.2, 0.1), size: range('Size', 0.6, 1.6, 1), prongs: range('Prongs', 2, 5, 3) },
  build(b, p) {
    flight(b, { n: p.count, r: p.radius, speed: -34, size: p.size, weave: 1 }, (i) => {
      b.sphere(0.2, { seg: 9, rows: 6, mat: 'energy' });
      b.torus(0.32, 0.06, { axis: 'z', seg: 12, tube: 4, mat: 'primary' });
      b.joint(`prong${i}`, { axis: 'z', min: -180, max: 180, spin: 200, hidden: true }, () => b.radial(p.prongs, () => { b.tube([[0, 0.34, -0.16], [0, 0.42, 0.2], [0, 0.2, 0.56]], 0.045, { mat: 'steel', seg: 4 }); b.sphere(0.06, { at: [0, 0.18, 0.58], seg: 5, rows: 4, mat: 'glow' }); }, { axis: 'z' }));
      b.box([0.16, 0.16, 0.24], { at: [0, 0, -0.3], mat: 'secondary', bevel: 0.03 });
      b.muzzle({ at: [0, 0, 0.62], shot: 'pulse', rate: 0.7, delay: (i * 0.27) % 1.4, size: 0.4 });
    });
  },
});
