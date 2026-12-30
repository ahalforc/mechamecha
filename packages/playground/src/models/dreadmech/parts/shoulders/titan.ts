import { bolts, definePart, hatch, range, toggle } from '#engine';
import { ladder, ports, slab } from '../_shapes.ts';

export const titanShoulder = definePart({
  id: 'shoulder.titan',
  kind: 'shoulder',
  name: 'CARGO BLOCKS',
  blurb: 'Three blocks on a frame, and two crane masts behind them that nobody took off.',
  tags: ['titan'],
  stats: { mass: 12, armor: 26, mobility: -2 },
  params: { size: range('Size', 0.75, 1.35, 1), flare: range('Flare', -10, 30, 12, 1), masts: range('Masts', 0, 3, 2, 1), reach: range('Mast length', 0.6, 1.6, 1), marks: toggle('Hazard marks', true) },
  build(b, p) {
    const k = p.size;
    b.group({ rot: [0, 0, p.flare], scale: k }, () => {
      b.box([1.0, 0.5, 1.1], { at: [0.3, 0.3, 0], mat: 'frame', bevel: 0.08 });
      slab(b, [1.28, 0.62, 1.5], { at: [0.44, 0.56, 0], rot: [0, 0, -8], mat: 'primary', cut: 0.18 });
      slab(b, [0.42, 1.0, 1.34], { at: [1.02, 0.12, 0], rot: [0, 0, 10], mat: 'primary', cut: 0.18 });
      slab(b, [0.6, 0.3, 0.9], { at: [0.34, 0.92, 0.06], rot: [0, 0, -8], mat: 'secondary', cut: 0.08 });
      hatch(b, [0.5, 0.44], { at: [1.26, 0.16, 0.16], rot: [0, 90, 0], mat: 'primary' });
      bolts(b, [[-0.52, 0.3], [0.52, 0.3], [-0.52, -0.3], [0.52, -0.3]], 0.04, { at: [1.24, 0.12, 0], rot: [0, 90, 0] });
      if (p.marks) b.decal('stripes', [1.0, 0.16], { at: [1.235, -0.22, 0], rot: [0, 90, 0], mat: 'hazard' });
      ports(b, 0.5, 5, { at: [0.5, 0.54, 0.77] });
      ladder(b, 0.8, { at: [1.24, -0.26, -0.44], rot: [0, 90, 10] });
      for (let i = 0; i < p.masts; i++) {
        const l = 1.5 * p.reach - i * 0.3, z = -0.62 - i * 0.24;
        b.group({ at: [0.3, 0.92 - i * 0.18, z], rot: [i * 6, 0, 16 - i * 14] }, () => {
          b.cyl(0.1, l, { axis: 'x', at: [l / 2 - 0.4, 0, 0], mat: 'dark', seg: 10, bevel: 0.02, panel: 0 });
          b.box([0.36, 0.24, 0.26], { at: [l - 0.4, 0, 0], mat: 'joint', bevel: 0.04, panel: 0 });
          b.box([0.14, 0.1, 0.42], { at: [l * 0.45, 0, 0], mat: 'joint', bevel: 0.03, panel: 0 });
          b.cyl(0.13, 0.1, { axis: 'x', at: [l - 0.18, 0, 0], mat: 'dark', seg: 10, panel: 0 });
        });
      }
    });
  },
});
