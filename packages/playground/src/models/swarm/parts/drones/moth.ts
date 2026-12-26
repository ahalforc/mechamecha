import { definePart, range } from '#engine';
import { flight } from './_flight.ts';

export const moth = definePart({
  id: 'drone.moth', kind: 'drone', name: 'MOTHS', blurb: 'Drawn to whatever glows brightest. Today that is you.',
  tags: ['insect', 'relic', 'gun'], stats: { drones: 11, firepower: 64, guard: 6, mass: 4, power: -20 },
  params: { count: range('Drones', 5, 16, 11), radius: range('Orbit', 3.6, 8, 5.6, 0.1), size: range('Size', 0.6, 1.6, 1.05), beat: range('Beat', 0.6, 5, 2.4, 0.1) },
  build(b, p) {
    flight(b, { n: p.count, r: p.radius, speed: 28, size: p.size, weave: 1.2 }, (i) => {
      b.sphere(0.14, { squash: [1, 1, 2.6], seg: 8, rows: 6, mat: 'secondary' });
      b.mirror((side) => {
        b.tube([[0.05, 0.08, 0.34], [0.16, 0.24, 0.54], [0.3, 0.26, 0.6]], 0.02, { mat: 'white', seg: 3 });
        b.joint(`wing${side}${i}`, { at: [0.06, 0.06, 0.06], axis: 'z', min: -80, max: 80, rest: 12, sway: [34, p.beat, (i * 0.17) % 1], hidden: true }, () => { b.prism([[0, 0.16], [0.6, 0.42], [0.74, 0.1], [0.3, -0.06], [0.46, -0.36], [0.1, -0.3]], 0.03, { axis: 'y', mat: 'primary', bevel: 0 }); b.cyl(0.09, 0.04, { at: [0.5, 0.01, 0.2], seg: 7, mat: 'glow' }); });
      });
      b.muzzle({ at: [0, 0, 0.42], shot: 'bolt', rate: 1.1, delay: (i * 0.29) % 0.9, size: 0.36 });
    });
  },
});
