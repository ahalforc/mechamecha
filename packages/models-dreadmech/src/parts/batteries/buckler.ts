import { bolts, definePart, range, toggle } from '#engine';
import { line, ports } from '../_shapes.ts';

export const bucklerBattery = definePart({
  id: 'battery.buckler',
  kind: 'battery',
  name: 'GATE',
  blurb: 'The outer gate of a fortress, hinges and all.',
  tags: ['bulwark', 'citadel', 'paladin', 'shield'],
  stats: { mass: 12, armor: 34, mobility: -2 },
  params: { height: range('Height', 0.7, 1.4, 1), width: range('Width', 0.7, 1.4, 1), field: toggle('Projector', true), lines: toggle('Edge lines', true) },
  build(b, p) {
    const h = p.height, w = p.width;
    b.box([0.3, 0.8, 0.5], { at: [0.14, 0, 0], mat: 'frame', bevel: 0.04 });
    b.group({ at: [0.4, 0, 0], rot: [0, 90, 0] }, () => {
      b.prism([[-0.5 * w, 1.3 * h], [0.5 * w, 1.3 * h], [0.92 * w, 0.8 * h], [0.92 * w, -0.8 * h], [0.4 * w, -1.5 * h], [-0.4 * w, -1.5 * h], [-0.92 * w, -0.8 * h], [-0.92 * w, 0.8 * h]], 0.2, { mat: 'primary', bevel: 0.07 });
      b.prism([[-0.34 * w, 1.0 * h], [0.34 * w, 1.0 * h], [0.62 * w, 0.6 * h], [0.62 * w, -0.6 * h], [0.26 * w, -1.1 * h], [-0.26 * w, -1.1 * h], [-0.62 * w, -0.6 * h], [-0.62 * w, 0.6 * h]], 0.1, { at: [0, 0, 0.1], mat: 'secondary', bevel: 0.03 });
      b.decal('emblem', [0.7 * w, 0.7 * w], { at: [0, 0.1, 0.16], mat: 'white' });
      bolts(b, [[-0.76 * w, 0.66 * h], [0.76 * w, 0.66 * h], [-0.76 * w, -0.66 * h], [0.76 * w, -0.66 * h]], 0.05, { at: [0, 0, 0.11] });
      ports(b, 0.5, 5, { at: [0, 0.74 * h, 0.16] });
      if (p.lines) { line(b, [-0.88 * w, -0.8 * h], [-0.4 * w, -1.44 * h], 0.11, { w: 0.06 }); line(b, [0.88 * w, -0.8 * h], [0.4 * w, -1.44 * h], 0.11, { w: 0.06 }); }
      if (p.field) b.shield({ at: [0, 0, 0.6], r: 2 * h, arc: 60 });
    });
  },
});
