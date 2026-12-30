import { definePart, hub, piston, range, toggle } from '#engine';
import { elevate, turret } from '../_rig.ts';
import { ladder, rail, slab } from '../_shapes.ts';

export const siegeMortar = definePart({
  id: 'turret.mortar',
  kind: 'turret',
  name: 'SIEGE MORTAR',
  blurb: 'Fires so slowly that the crew has time to paint something on every shell.',
  tags: ['titan', 'gun'],
  stats: { mass: 20, firepower: 66, mobility: -5 },
  params: { bore: range('Bore', 0.75, 1.35, 1), length: range('Tube', 0.8, 1.8, 1.2), rest: range('Resting elevation', 10, 60, 38, 1), crew: toggle('Gangways', true) },
  build(b, p) {
    const r = 0.4 * p.bore, L = p.length;
    turret(b, { r: 0.52 }, () => {
      b.mirror(() => { b.prism([[-0.5, 0.04], [0.5, 0.04], [0.3, 0.62], [0.06, 0.78], [-0.18, 0.62]], 0.16, { axis: 'x', at: [r + 0.14, 0, 0], mat: 'primary', bevel: 0.05 }); piston(b, [r + 0.02, 0.1, 0.42], [r * 0.7, 0.6, 0.5], 0.06); });
      if (p.crew) rail(b, [[-0.5, 0.06, -0.56], [0.5, 0.06, -0.56]], {});
      elevate(b, [0, 0.58, 0.02], -p.rest, () => {
        hub(b, 0.2, r * 2 + 0.34, { cap: 'gold' });
        b.joint('recoil', { slide: 'z', min: -0.8, max: 0.1, rest: 0, recoil: -0.55, hidden: true }, () => {
          b.cyl(r * 0.98, 0.7, { axis: 'z', at: [0, 0, -0.1], mat: 'secondary', seg: 18, bevel: 0.14 });
          b.pipe(r * 0.9, r * 0.66, L, { axis: 'z', at: [0, 0, 0.2 + L / 2], mat: 'steel', seg: 18, panel: 0.6 });
          b.pipe(r * 1.08, r * 0.7, 0.2, { axis: 'z', at: [0, 0, 0.14 + L], mat: 'primary', seg: 18, panel: 0 });
          b.pipe(r * 1.04, r * 0.8, 0.12, { axis: 'z', at: [0, 0, 0.3 + L * 0.4], mat: 'joint', seg: 18, panel: 0 });
          b.cyl(r * 0.68, 0.02, { axis: 'z', at: [0, 0, L * 0.9], mat: 'dark', seg: 16, panel: 0 });
          b.decal('warning', [0.3, 0.3], { at: [0, r * 0.93, 0.1 + L * 0.7], rot: [-90, 0, 0], mat: 'hazard' });
          b.muzzle({ at: [0, 0, 0.3 + L], shot: 'shell', rate: 0.3, size: 5, color: 'heat' });
        });
      });
      slab(b, [0.3, 0.34, 0.4], { at: [r + 0.4, 0.2, -0.3], mat: 'secondary' });
      ladder(b, 0.5, { at: [0, 0.04, -0.52], rot: [0, 180, 0] });
    });
  },
});
