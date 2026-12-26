import { definePart, ngon, range } from '#engine';
import { flight } from './_flight.ts';

export const mirror = definePart({
  id: 'drone.mirror', kind: 'drone', name: 'MIRRORS', blurb: 'They never leave her side. That is the whole job.',
  tags: ['relic', 'machine', 'guard'], stats: { drones: 8, guard: 40, armor: 10, mass: 9, power: -22 },
  params: { count: range('Drones', 4, 14, 8), radius: range('Orbit', 3, 7, 4.2, 0.1), size: range('Size', 0.6, 1.8, 1.15), speed: range('Speed', -60, 60, 18) },
  build(b, p) {
    const way = p.speed < 0 ? -1 : 1;
    flight(b, { n: p.count, r: p.radius, speed: p.speed, size: p.size, weave: 1.1 }, () => b.group({ rot: [0, -90 * way, 0] }, () => {
      b.loft(ngon(6, 0), [[-0.02, 1.2, 1.2], [0.06, 1.28, 1.28], [0.14, 0.9, 0.9]], { axis: 'z', mat: 'glass', crease: 0 });
      b.loft(ngon(6, 0), [[-0.1, 0.7, 0.7], [-0.02, 1.34, 1.34], [0.03, 1.34, 1.34]], { axis: 'z', mat: 'primary', crease: 0 });
      b.radial(6, () => b.box([0.1, 0.16, 0.1], { at: [0, 0.6, 0.04], mat: 'gold', bevel: 0 }), { axis: 'z' });
      b.loft(ngon(6, 0), [[0.13, 0.36, 0.36], [0.17, 0.3, 0.3]], { axis: 'z', mat: 'glow', crease: 0 });
      b.cyl(0.14, 0.3, { axis: 'z', at: [0, 0, -0.2], seg: 6, mat: 'joint' });
    }));
  },
});
