import { definePart, range } from '#engine';
import { flight } from './_flight.ts';

export const lancer = definePart({
  id: 'drone.lancer', kind: 'drone', name: 'LANCERS', blurb: 'No gun, no brakes. They go through, turn around and go through again.',
  tags: ['machine', 'relic', 'lance'], stats: { drones: 10, firepower: 84, mass: 8, power: -18 },
  params: { count: range('Drones', 5, 16, 10), radius: range('Orbit', 3.6, 8, 6, 0.1), size: range('Size', 0.6, 1.5, 1), speed: range('Speed', -90, 90, -46) },
  build(b, p) {
    flight(b, { n: p.count, r: p.radius, speed: p.speed, size: p.size, weave: 0.5 }, (i) => {
      b.blade([[0, 0.12, 0.12, 0.14], [0.5, 0.17, 0.17, 0.12], [1.3, 0.005, 0.005, 0.01]], { rot: [90, 0, 0], at: [0, 0, -0.1], mat: 'white' });
      b.cyl(0.16, 0.5, { r2: 0.1, axis: 'z', at: [0, 0, -0.3], rot: [0, 180, 0], seg: 6, mat: 'primary' });
      b.radial(3, () => b.prism([[-0.62, 0.05], [-0.1, 0.05], [-0.5, 0.42], [-0.8, 0.44]], 0.04, { axis: 'x', mat: 'secondary', bevel: 0 }), { axis: 'z' });
      b.torus(0.2, 0.035, { axis: 'z', at: [0, 0, 0.06], seg: 10, tube: 3, mat: 'glow' });
      b.cyl(0.08, 0.04, { axis: 'z', at: [0, 0, -0.56], seg: 6, mat: 'heat' });
      b.muzzle({ at: [0, 0, 0.2], shot: 'slash', rate: 0.7, delay: (i * 0.23) % 1.4, size: 0.5, len: 1.1 });
    });
  },
});
