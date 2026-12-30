import { bolts, definePart, hub, piston, range, toggle } from '#engine';
import { legRig } from '../_rig.ts';
import { ladder, line, slab } from '../_shapes.ts';

export const bulwarkLeg = definePart({
  id: 'leg.bulwark',
  kind: 'leg',
  name: 'BULWARK',
  blurb: 'Long and square, with an open knee. It covers a city block in two steps.',
  tags: ['bulwark'],
  stats: { mass: 23, armor: 26, mobility: 4 },
  params: { length: range('Length', 0.9, 1.3, 1.1), bulk: range('Bulk', 0.8, 1.25, 1), lines: toggle('Edge lines', true) },
  build(b, p) {
    const up = 2.0 * p.length, low = 2.25 * p.length, k = p.bulk;
    legRig(b, {
      up, low, spread: 9, turnout: 10,
      hip: () => b.cyl(0.42 * k, 0.7 * k, { axis: 'x', mat: 'joint', seg: 16, bevel: 0.06, panel: 0 }),
      thigh: () => {
        b.box([0.6 * k, up - 0.3, 0.64 * k], { at: [0, -up / 2, 0], mat: 'frame', bevel: 0.06 });
        b.prism([[-0.5 * k, 0.1], [0.46 * k, 0.16], [0.62 * k, -0.3], [0.56 * k, -up + 0.6], [0.3 * k, -up + 0.34], [-0.38 * k, -up + 0.42], [-0.6 * k, -0.5]], 0.86 * k, { axis: 'x', at: [0.04, 0, 0], mat: 'primary', bevel: 0.09 });
        b.prism([[-0.36 * k, -0.2], [0.36 * k, -0.16], [0.4 * k, -up + 0.8], [-0.3 * k, -up + 0.8]], 0.12, { axis: 'x', at: [0.5 * k, 0, 0], mat: 'secondary', bevel: 0.04 });
        if (p.lines) { line(b, [-0.3 * k, -0.24], [-0.24 * k, -up + 0.66], 0.6 * k, {}); line(b, [0.38 * k, -0.24], [0.32 * k, -up + 0.66], 0.6 * k, {}); }
        b.decal('code', [0.4, 0.13], { at: [0.565 * k, -0.7, 0], rot: [0, 90, 0], mat: 'white' });
        for (const x of [-0.24, 0.24]) piston(b, [x * k, -up + 0.7, -0.4 * k], [x * k, -up - 0.3, -0.36 * k], 0.09);
      },
      shin: () => {
        hub(b, 0.4 * k, 0.94 * k, { cap: 'secondary' });
        b.cyl(0.22 * k, 1.1 * k, { axis: 'x', mat: 'trim', seg: 12, bevel: 0.03, panel: 0 });
        b.socket('knee', { at: [0, 0.02, 0.42 * k], accepts: 'knee', label: 'Knee mount' });
        b.box([0.5 * k, low - 0.3, 0.54 * k], { at: [0, -low / 2, 0], mat: 'frame', bevel: 0.05 });
        b.prism([[-0.4 * k, -0.34], [0.44 * k, -0.24], [0.66 * k, -0.7], [0.46 * k, -low + 0.3], [-0.4 * k, -low + 0.24], [-0.64 * k, -1.0]], 0.82 * k, { axis: 'x', at: [0.02, 0, 0], mat: 'primary', bevel: 0.09 });
        slab(b, [0.5 * k, low - 1.1, 0.16], { at: [0.02, -low / 2 - 0.1, 0.62 * k], rot: [5, 0, 0], mat: 'secondary', cut: 0.12 });
        if (p.lines) b.group({ at: [0.44 * k, 0, 0], rot: [0, 90, 0] }, () => { line(b, [-0.54 * k, -0.74], [-0.38 * k, -low + 0.4], 0, {}); line(b, [0.54 * k, -1.04], [0.34 * k, -low + 0.4], 0, {}); });
        bolts(b, [[-0.3, -0.7], [0.3, -0.8], [-0.24, -1.5], [0.24, -1.5]], 0.045, { at: [0.44 * k, 0, 0], rot: [0, 90, 0] });
        ladder(b, low - 1.0, { at: [0.0, -low + 0.4, -0.58 * k], rot: [0, 180, 0] });
      },
      foot: () => {
        b.sphere(0.3 * k, { mat: 'joint', panel: 0 });
        b.prism([[-0.6, -0.5], [0.9, -0.5], [1.0, -0.38], [0.4, -0.02], [-0.3, 0.08], [-0.66, -0.16]], 0.7 * k, { axis: 'x', mat: 'primary', bevel: 0.08 });
        b.mirror(() => { b.prism([[0.3, -0.5], [1.16, -0.5], [1.2, -0.4], [0.7, -0.14], [0.3, -0.1]], 0.3 * k, { axis: 'x', at: [0.36 * k, 0, 0], rot: [0, 12, 0], mat: 'secondary', bevel: 0.06 }); if (p.lines) b.box([0.04, 0.05, 0.6], { at: [0.36 * k, -0.02, 0.0], rot: [16, 0, 0], mat: 'trim', bevel: 0, panel: 0 }); });
      },
    });
  },
});
