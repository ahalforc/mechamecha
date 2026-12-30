import { bolts, definePart, range, toggle, vent } from '#engine';
import { line, slab } from '../_shapes.ts';

export const bulwarkShoulder = definePart({
  id: 'shoulder.bulwark',
  kind: 'shoulder',
  name: 'SQUARE SHOULDER',
  blurb: 'A box. Rounds that hit it at the wrong angle go somewhere else.',
  tags: ['bulwark'],
  stats: { mass: 9, armor: 22 },
  params: { size: range('Size', 0.75, 1.35, 1), drop: range('Side plate', 0.5, 1.7, 1), lines: toggle('Edge lines', true) },
  build(b, p) {
    const d = p.drop;
    b.group({ scale: p.size }, () => {
      slab(b, [1.16, 0.74, 1.24], { at: [0.3, 0.32, 0], mat: 'primary', cut: 0.1, top: 0.9, low: 0.94 });
      b.box([0.9, 0.08, 0.96], { at: [0.3, 0.71, 0], mat: 'secondary', bevel: 0.02 });
      b.prism([[-0.6, 0.62], [0.6, 0.62], [0.66, 0.2], [0.44, -0.5 * d], [0.1, -0.72 * d], [-0.5, -0.56 * d], [-0.66, 0.1]], 0.16, { axis: 'x', at: [0.96, 0, 0], rot: [0, 0, 5], mat: 'primary', bevel: 0.06 });
      b.prism([[-0.4, 0.46], [0.42, 0.46], [0.46, 0.14], [0.28, -0.34 * d], [-0.32, -0.38 * d], [-0.46, 0.06]], 0.06, { axis: 'x', at: [1.05, 0, 0], rot: [0, 0, 5], mat: 'secondary', bevel: 0.02 });
      b.decal('number', [0.4, 0.4], { at: [1.09, 0.16, 0], rot: [0, 90, 0], mat: 'white' });
      vent(b, [0.5, 0.3], { at: [0.34, 0.34, 0.625], slats: 3 });
      bolts(b, [[-0.42, 0.26], [0.42, 0.26], [-0.42, -0.26], [0.42, -0.26]], 0.03, { at: [0.32, 0.32, 0.615] });
      if (p.lines) {
        line(b, [-0.16, 0.62], [0.76, 0.62], 0.62, { w: 0.045 });
        b.group({ at: [1.05, 0, 0], rot: [0, 90, 0] }, () => { line(b, [-0.56, 0.5], [-0.56, 0.16], 0, {}); line(b, [-0.56, 0.16], [-0.38, -0.42 * d], 0, {}); });
      }
    });
  },
});
