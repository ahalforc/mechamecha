import { definePart, range, toggle } from '#engine';
import { lame } from '../_armour.ts';

export const gryphonPauldron = definePart({
  id: 'pauldron.gryphon', kind: 'pauldron', name: 'WING SHOULDER', blurb: 'Three rows of marble feathers under a cap of green enamel. Rain runs straight off.',
  tags: ['gryphon', 'archon'], stats: { mass: 1, armor: 7, mobility: 1 },
  params: { size: range('Size', 0.8, 1.5, 1.08), rows: range('Rows', 1, 4, 3, 1), length: range('Feather length', 0.6, 1.8, 1), crest: toggle('Beak', true) },
  build(b, p) {
    b.group({ scale: p.size, at: [0.03, 0.02, 0] }, () => {
      for (let j = p.rows - 1; j >= 0; j--) {
        const n = 6 - (j % 2), l = p.length * (0.32 + j * 0.03);
        for (let i = 0; i < n; i++) {
          const a = ((i + 0.5) / n - 0.5) * 190 * (Math.PI / 180), r = 0.44 - j * 0.015;
          b.group({ at: [0.05 + Math.cos(a) * r, 0.08 - j * 0.19, Math.sin(a) * r * 1.06], rot: [0, 90 - (a * 180) / Math.PI, 0] }, () => b.group({ rot: [-8 - j * 2, 0, 0] }, () => b.prism([[-0.12, 0.06], [0.12, 0.06], [0.13, -l * 0.5], [0, -l], [-0.13, -l * 0.5]], 0.05, { mat: j % 2 ? 'steel' : 'white', bevel: 0.02, panel: 0 })));
        }
      }
      b.sphere(0.45, { squash: [1, 0.72, 1.08], at: [0.05, 0.06, 0], seg: 18, rows: 9, mat: 'primary', panel: 0 });
      lame(b, 0.45, 0.48, 0.12, -0.02, { arc: 220, turn: 90, squash: 1.08, t: 0.06, at: [0.05, 0.03, 0], mat: 'white', rim: 0.05 });
      if (p.crest) b.prism([[-0.16, 0.32], [0.08, 0.46], [0.42, 0.36], [0.6, 0.06], [0.44, 0.1], [0.2, 0.28]], 0.16, { mat: 'gold', bevel: 0.05, panel: 0 });
    });
  },
});
