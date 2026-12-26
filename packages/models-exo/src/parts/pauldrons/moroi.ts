import { definePart, range } from '#engine';
import { sweep } from '../_shapes.ts';

export const moroiPauldron = definePart({
  id: 'pauldron.moroi', kind: 'pauldron', name: 'CLUTCH', blurb: 'Fingers of plate that hold the shoulder, not entirely gently.',
  tags: ['moroi'], stats: { mass: 1, armor: 5, mobility: 2 },
  params: { size: range('Size', 0.8, 1.5, 1.05), fingers: range('Fingers', 3, 7, 5, 1), reach: range('Reach', 0.5, 1.6, 1), spur: range('Spurs', 0, 1.6, 0.6) },
  build(b, p) {
    b.group({ scale: p.size }, () => {
      b.sphere(0.33, { squash: [1.05, 0.8, 1.1], at: [0.05, 0.02, 0], seg: 14, rows: 7, mat: 'frame', panel: 0 });
      for (let i = 0; i < p.fingers; i++) {
        const t = p.fingers > 1 ? i / (p.fingers - 1) - 0.5 : 0, z = t * 0.8, r = p.reach, c = Math.cos(t * 1.9);
        sweep(b, [[-0.2, 0.24, z * 0.5, 0.05, 0.06], [0.16, 0.36 * (0.7 + 0.3 * c), z * 0.86, 0.075, 0.07], [0.44, 0.12, z, 0.07, 0.065], [0.48, -0.24 * r, z * 1.02, 0.05], [0.36, -0.5 * r * (0.7 + 0.3 * c), z * 0.92, 0.006]], { mat: i % 2 ? 'secondary' : 'primary', seg: 7, steps: 4, up: [0, 0, 1] });
        if (p.spur > 0.05) sweep(b, [[0.36, 0.24, z * 0.95, 0.04], [0.52, 0.36 + 0.1 * p.spur, z * 1.05 - 0.04, 0.026], [0.56, 0.42 + 0.34 * p.spur, z * 1.1 - 0.12, 0.004]], { mat: 'steel', seg: 5, steps: 2 });
      }
    });
  },
});
