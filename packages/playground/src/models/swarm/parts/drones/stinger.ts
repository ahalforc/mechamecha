import { definePart, ngon, range } from '#engine';
import { flight } from './_flight.ts';

export const stinger = definePart({
  id: 'drone.stinger', kind: 'drone', name: 'STINGERS', blurb: 'One needle of light each. Forty needles are a wall.',
  tags: ['machine', 'insect', 'gun'], stats: { drones: 12, firepower: 70, mass: 6, power: -26 },
  params: { count: range('Drones', 6, 18, 12), radius: range('Orbit', 3.6, 8, 5.4, 0.1), size: range('Size', 0.6, 1.5, 1), speed: range('Speed', -90, 90, 38) },
  build(b, p) {
    flight(b, { n: p.count, r: p.radius, speed: p.speed, size: p.size }, (i) => {
      b.loft(ngon(6, 0), [[-0.5, 0.2, 0.16], [-0.2, 0.42, 0.32], [0.2, 0.34, 0.26], [0.5, 0.12, 0.1]], { axis: 'z', mat: 'primary', crease: 0 });
      b.cyl(0.05, 0.5, { axis: 'z', at: [0, -0.06, 0.6], seg: 5, mat: 'gold' });
      b.mirror(() => b.prism([[-0.4, 0], [0.24, 0], [-0.2, 0.52], [-0.5, 0.56]], 0.05, { axis: 'x', at: [0.12, 0.04, 0], rot: [0, 0, -62], mat: 'secondary', bevel: 0 }));
      b.box([0.14, 0.05, 0.16], { at: [0, 0.14, 0.24], mat: 'glow', bevel: 0 });
      b.box([0.16, 0.12, 0.04], { at: [0, 0, -0.52], mat: 'heat', bevel: 0 });
      b.muzzle({ at: [0, -0.06, 0.86], shot: 'beam', rate: 0.9, delay: (i * 0.31) % 1.1, size: 0.34 });
    });
  },
});
