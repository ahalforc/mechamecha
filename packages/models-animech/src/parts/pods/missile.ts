import { definePart, range } from '#engine';
import { SHELL } from '../_shape.ts';

export const missilePod = definePart({
  id: 'pod.missile', kind: 'pod', name: 'SADDLEBAG',
  blurb: 'Eight short answers to one long question.',
  tags: ['hulk', 'canine', 'saurian'],
  stats: { mass: 4, armor: 3, firepower: 20 },
  params: { tubes: range('Rows', 2, 4, 3), length: range('Length', 0.8, 1.5, 1) },
  build(b, p) {
    const n = p.tubes, h = n * 0.42 + 0.22, l = 1.7 * p.length;
    b.box([0.5, 0.5, 0.7], { at: [0.1, 0, 0], mat: 'joint', bevel: 0.1 });
    b.group({ at: [0.72, 0, 0], rot: [-7, 4, 0] }, () => {
      b.loft(SHELL, [[-l * 0.62, 0.8, h * 0.8], [-l * 0.3, 1.05, h * 1.1], [l * 0.5, 1.05, h * 1.1]], { axis: 'z', mat: 'primary' });
      b.box([1.12, h * 1.14, 0.3], { at: [0, 0, l * 0.36], mat: 'tertiary', bevel: 0.07 });
      for (let i = 0; i < n; i++) for (const x of [-0.24, 0.24]) { b.pipe(0.19, 0.14, 0.16, { axis: 'z', at: [x, (i - (n - 1) / 2) * 0.42, l * 0.52], seg: 9, mat: 'dark', panel: 0 }); b.cyl(0.12, 0.28, { r2: 0.02, axis: 'z', at: [x, (i - (n - 1) / 2) * 0.42, l * 0.54], seg: 7, mat: 'white', panel: 0 }); }
      b.muzzle({ at: [0, 0, l * 0.66], shot: 'missile', rate: n, size: 0.62 });
    });
  },
});
