import { bolts, definePart, hatch, range, toggle } from '#engine';
import { haft, ladder, line, ports, slash } from '../_shapes.ts';

export const pavise = definePart({
  id: 'weapon.pavise',
  kind: 'weapon',
  name: 'PAVISE',
  blurb: 'A wall with a handle. Whole streets have hidden behind it.',
  tags: ['bulwark', 'paladin', 'citadel', 'shield'],
  stats: { mass: 28, armor: 60, firepower: 30, mobility: -6 },
  params: { height: range('Height', 0.8, 1.35, 1), width: range('Width', 0.8, 1.3, 1), wing: toggle('Second plate', true), lines: toggle('Edge lines', true) },
  build(b, p) {
    const h = p.height, w = p.width;
    haft(b, -0.6, 0.6, 0.11);
    b.box([0.5, 0.24, 0.24], { at: [0.34, 0, 0.42], mat: 'joint', bevel: 0.04, panel: 0 });
    b.box([0.5, 0.24, 0.24], { at: [0.34, 0, -0.42], mat: 'joint', bevel: 0.04, panel: 0 });
    // The plate stands across the forearm: its height runs along Z, its face looks out along +X.
    b.group({ at: [0.72, 0, 0], rot: [0, 90, 0] }, () => b.group({ rot: [0, 0, 90] }, () => {
      // In here +Y runs back up the arm and +Z looks out.
      const top = 2.5 * h, low = -3.3 * h;
      b.prism([[-0.5 * w, top], [0.42 * w, top], [0.96 * w, top - 0.8], [1.06 * w, 0.2], [0.8 * w, low + 1.0], [0.1 * w, low], [-0.36 * w, low + 0.2], [-0.92 * w, low + 1.6], [-1.02 * w, top - 1.1]], 0.26, { mat: 'primary', bevel: 0.09 });
      b.prism([[-0.36 * w, top - 0.3], [0.3 * w, top - 0.3], [0.72 * w, top - 0.94], [0.8 * w, 0.3], [0.36 * w, -0.3], [-0.5 * w, 0.1], [-0.78 * w, top - 1.2]], 0.12, { at: [0, 0, 0.13], mat: 'secondary', bevel: 0.03 });
      if (p.wing) b.prism([[0.7 * w, 0.9], [1.5 * w, 0.3], [1.56 * w, -0.3], [0.9 * w, low + 0.9], [0.5 * w, low + 1.2], [0.5 * w, 0.2]], 0.18, { at: [0, 0, 0.16], rot: [0, 10, 0], mat: 'primary', bevel: 0.07 });
      if (p.lines) {
        line(b, [0.42 * w, top - 0.07], [0.92 * w, top - 0.82], 0.14, { w: 0.07 });
        line(b, [0.92 * w, top - 0.82], [1.0 * w, 0.3], 0.14, { w: 0.07 });
        line(b, [-0.86 * w, low + 1.64], [-0.36 * w, low + 0.32], 0.14, { w: 0.07 });
        line(b, [-0.96 * w, top - 1.1], [-0.86 * w, low + 1.64], 0.14, { w: 0.05 });
      }
      b.decal('number', [0.9 * w, 0.9 * w], { at: [0, top - 1.3, 0.2], mat: 'white' });
      b.decal('emblem', [0.6 * w, 0.6 * w], { at: [0, 0.5, 0.2], mat: 'white' });
      hatch(b, [0.5, 0.4], { at: [-0.3 * w, -1.1 * h, 0.14], mat: 'secondary' });
      ports(b, 0.7, 6, { at: [0, top - 0.5, 0.2] });
      bolts(b, [[-0.7 * w, 0.4], [0.7 * w, 0.8], [-0.5 * w, -1.5 * h], [0.4 * w, -1.7 * h], [0.05, low + 0.5]], 0.06, { at: [0, 0, 0.15] });
      ladder(b, 1.8, { at: [0.3 * w, -1.6, -0.14], rot: [0, 180, 0] });
      b.shield({ at: [0, 0, 0.7], r: 2.6 * h, arc: 60 });
    }));
    slash(b, 3.3 * h, 'ram');
  },
});
