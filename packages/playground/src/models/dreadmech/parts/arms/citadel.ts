import { bolts, definePart, greeble, hub, piston, range } from '#engine';
import { armRig, hand } from '../_rig.ts';
import { ladder, ports, slab } from '../_shapes.ts';

export const citadelArm = definePart({
  id: 'arm.citadel',
  kind: 'arm',
  name: 'CITADEL',
  blurb: 'Laid like a wall, course by course. There is a corridor through the middle of it.',
  tags: ['citadel'],
  stats: { mass: 22, armor: 30, strength: 36, mobility: -3 },
  params: { length: range('Length', 0.85, 1.15, 1), bulk: range('Bulk', 0.8, 1.3, 1), rows: range('Rows of plates', 2, 5, 4, 1), fist: range('Fist', 1.2, 2.1, 1.65) },
  build(b, p) {
    const up = 1.66 * p.length, low = 1.96 * p.length, k = p.bulk, n = p.rows;
    armRig(b, {
      up, spread: 20, plate: 'shoulder.citadel', plateAt: [0.2, 0.2, 0],
      shoulder: () => { b.sphere(0.5 * k, { mat: 'joint', panel: 0 }); },
      upper: () => {
        b.cyl(0.4 * k, up, { at: [0, -up / 2, 0], mat: 'frame', seg: 14, panel: 0 });
        b.row(3, [0, -0.34 * p.length, 0], () => b.cyl(0.52 * k, 0.2, { at: [0, -0.86 * p.length, 0], mat: 'secondary', seg: 12, bevel: 0.05, panel: 0.6 }));
        for (const x of [-0.42, 0.42]) piston(b, [x * k, -0.4, 0.2], [x * k, -up, 0.22], 0.09);
      },
      fore: () => {
        hub(b, 0.5 * k, 1.0 * k, { cap: 'secondary' });
        b.box([0.84 * k, low - 0.4, 0.96 * k], { at: [0, -low / 2 - 0.06, 0], mat: 'frame', bevel: 0.08 });
        const h = (low - 0.5) / n;
        for (let r = 0; r < n; r++) {
          const y = -0.4 - (r + 0.5) * h, s = 1 + 0.1 * Math.sin(((r + 0.5) / n) * Math.PI);
          slab(b, [0.2, h * 1.02, 1.12 * k * s], { at: [0.52 * k * s, y, 0], rot: [0, 0, 4], mat: r % 2 ? 'primary' : 'white', cut: 0.06, bias: b.rand(-0.4, 0.4) });
          for (const z of [1, -1]) slab(b, [0.84 * k * s, h * 0.96, 0.2], { at: [0, y, 0.54 * k * s * z], rot: [-4 * z, 0, 0], mat: 'primary', cut: 0.06, bias: b.rand(-0.4, 0.4) });
          bolts(b, [[-0.4 * k, 0], [0.4 * k, 0]], 0.04, { at: [0.63 * k * s, y, 0], rot: [0, 90, 0] });
        }
        ports(b, 0.5 * k, 4, { at: [0, -0.4 - h * 0.5, 0.66 * k], h: 0.07 });
        greeble(b, [0.7 * k, low - 0.8], { at: [-0.42 * k, -low / 2 - 0.06, 0], rot: [0, -90, 0], unit: 0.2, height: 0.1 });
        ladder(b, low - 0.7, { at: [0.2 * k, -low + 0.3, -0.66 * k], rot: [0, 180, 0] });
        b.cyl(0.36 * k, 0.28, { at: [0, -low + 0.1, 0], mat: 'joint', seg: 14, panel: 0 });
        b.socket('battery', { at: [0.66 * k, -low * 0.52, 0], accepts: 'battery', label: 'Forearm battery' });
        b.group({ at: [0, -low, 0] }, () => hand(b, { size: p.fist, plate: 'primary' }));
      },
    });
  },
});
