import { definePart, range } from '#engine';
import { flight } from './_flight.ts';

export const mantis = definePart({
  id: 'drone.mantis', kind: 'drone', name: 'SAWFLIES', blurb: 'Mostly saw. A little fly.',
  tags: ['insect', 'machine', 'saw'], stats: { drones: 8, firepower: 96, mass: 10, power: -24 },
  params: { count: range('Drones', 4, 13, 8), radius: range('Orbit', 3.6, 8, 5.8, 0.1), size: range('Size', 0.6, 1.6, 1.1), teeth: range('Teeth', 5, 12, 8) },
  build(b, p) {
    flight(b, { n: p.count, r: p.radius, speed: 30, size: p.size }, (i) => {
      b.sphere(0.24, { squash: [1, 0.8, 1.5], at: [0, 0.14, -0.1], seg: 9, rows: 6, mat: 'primary' });
      b.mirror(() => { b.sphere(0.09, { at: [0.12, 0.2, 0.22], seg: 6, rows: 4, mat: 'glow' }); b.prism([[0, 0.04], [0.66, 0.2], [0.6, -0.12]], 0.03, { axis: 'y', at: [0.1, 0.3, -0.16], rot: [0, 24, 12], mat: 'glass', bevel: 0 }); });
      b.joint(`saw${i}`, { at: [0, -0.08, 0.16], axis: 'y', min: -180, max: 180, spin: 700, fireSpin: 900, hidden: true }, () => {
        b.cyl(0.4, 0.05, { seg: 12, mat: 'steel' });
        b.radial(p.teeth, () => b.prism([[-0.09, 0], [0.09, 0], [0.13, 0.2]], 0.04, { axis: 'y', at: [0, 0, 0.36], rot: [0, 0, 0], mat: 'white', bevel: 0 }));
        b.cyl(0.12, 0.08, { seg: 8, mat: 'hazard' });
      });
      b.muzzle({ at: [0, 0, 0.3], shot: 'slash', rate: 0.6, delay: (i * 0.31) % 1.6, size: 0.6, len: 0.9 });
    });
  },
});
