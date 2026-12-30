import { definePart, range } from '#engine';
import { gun } from '../_rig.ts';
import { slab } from '../_shapes.ts';

/** Forearm space: +X is out from the arm, -Y toward the fist. */
export const gatehouseGuns = definePart({
  id: 'battery.gatehouse',
  kind: 'battery',
  name: 'GATEHOUSE GUNS',
  blurb: 'Three barrels in a slot of the forearm. They warm up orange long before they fire.',
  tags: ['citadel', 'bulwark', 'gun'],
  stats: { mass: 7, firepower: 32 },
  params: { length: range('Length', 0.8, 1.7, 1.1), barrels: range('Barrels', 2, 4, 3, 1) },
  build(b, p) {
    b.group({ at: [0.2, 0, 0], rot: [90, 0, 0] }, () => {
      slab(b, [0.5, 0.94, 1.1], { at: [0, 0, -0.1], mat: 'primary', cut: 0.12 });
      b.box([0.42, 0.84, 0.16], { at: [0.02, 0, 0.42], mat: 'dark', bevel: 0.04, panel: 0 });
      const n = p.barrels;
      for (let i = 0; i < n; i++) {
        const y = (i - (n - 1) / 2) * (0.74 / n);
        gun(b, `recoil${i}`, [0.02, y, 0.3], 0.09, p.length, { shot: 'bolt', rate: 1.8, delay: i * 0.18, size: 2, brake: false, mat: 'gold' });
        b.torus(0.12, 0.022, { axis: 'z', at: [0.02, y, 0.52], mat: 'heat', seg: 12, tube: 4, panel: 0 });
      }
      b.box([0.2, 0.6, 0.5], { at: [0.22, 0, -0.2], mat: 'secondary', bevel: 0.05 });
    });
  },
});
