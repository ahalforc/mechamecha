import { definePart, range } from '#engine';
import { slab } from '../_shapes.ts';

export const rocketBattery = definePart({
  id: 'battery.rockets',
  kind: 'battery',
  name: 'ORGAN PIPES',
  blurb: 'One row is a warning. Nobody has ever fired only one row.',
  tags: ['titan', 'paladin', 'gun'],
  stats: { mass: 8, firepower: 36 },
  params: { cols: range('Columns', 1, 3, 2, 1), rows: range('Rows', 2, 5, 3, 1) },
  build(b, p) {
    const c = p.cols, r = p.rows, s = 0.27;
    b.group({ at: [0.1 + (c * s) / 2, 0, 0], rot: [90, 0, 0] }, () => {
      slab(b, [c * s + 0.12, r * s + 0.14, 1.3], { mat: 'primary', cut: 0.1, top: 0.94, low: 0.9 });
      b.box([c * s + 0.18, r * s + 0.2, 0.2], { at: [0, 0, -0.34], mat: 'secondary', bevel: 0.03 });
      for (let i = 0; i < c; i++) for (let j = 0; j < r; j++) {
        const x = (i - (c - 1) / 2) * s, y = (j - (r - 1) / 2) * s;
        b.pipe(0.115, 0.09, 0.14, { axis: 'z', at: [x, y, 0.66], mat: 'joint', seg: 10, panel: 0 });
        b.cyl(0.08, 0.2, { r2: 0.02, axis: 'z', at: [x, y, 0.68], mat: 'hazard', seg: 8, panel: 0 });
        b.muzzle({ at: [x, y, 0.8], shot: 'missile', rate: 0.5, delay: (i + j * c) * 0.11, size: 1.4, color: 'heat' });
      }
    });
  },
});
