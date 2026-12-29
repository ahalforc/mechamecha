import { definePart, range, toggle } from '#engine';
import { SHELL, cap, eye, slab } from '../_shape.ts';
import { bite, skull, teeth } from './_skull.ts';

export const raptorHead = definePart({
  id: 'head.raptor', kind: 'head', name: 'CLEVER QUESTION',
  blurb: 'Has worked out how doors work. Has worked out how hangars work. Is looking at you.',
  tags: ['saurian', 'swift'],
  stats: { mass: 2, armor: 4, firepower: 16, sensors: 26 },
  params: { size: range('Size', 0.8, 1.3, 1), snout: range('Snout', 0.75, 1.4, 1), crest: range('Crest', 0, 1.6, 1), teeth: range('Teeth', 4, 9, 7), visor: toggle('Visor', false) },
  build(b, p) {
    const s = p.snout, tip = 0.9 + 2.0 * s, c = p.crest;
    skull(b, {
      size: p.size, jaw: [0, -0.28, 0.0], gape: 50, open: 20,
      top: () => {
        b.loft(SHELL, [[-0.6, 0.95, 1.05], [0.3, 1.15, 1.1, 0, 0.05], [1.2, 0.78, 0.7, 0, 0.02], [tip, 0.42, 0.36, 0, -0.05]], { axis: 'z', mat: 'frame' });
        b.loft(SHELL, [[-0.7, 1.0, 0.5, 0, 0.5], [0.3, 1.25, 0.6, 0, 0.5], [1.1, 0.9, 0.5, 0, 0.32], [tip - 0.3, 0.56, 0.4, 0, 0.14], [tip + 0.08, 0.36, 0.26, 0, 0.02]], { axis: 'z', mat: 'primary' });
        if (c > 0.05) { b.prism([[0.9, 0.5], [0.3, 0.85 + 0.25 * c], [-1.5 * c - 0.4, 0.95 + 0.7 * c], [-0.7, 0.4]], 0.2, { axis: 'x', mat: 'tertiary', bevel: 0.06 }); b.mirror(() => slab(b, [[0.3, 0.55], [-0.2, 0.75], [-1.2 * c - 0.4, 0.55 + 0.35 * c], [-0.5, 0.25]], 0.48, 0.14, { mat: 'secondary', rot: [0, 14, 0] })); }
        b.mirror(() => {
          b.prism([[0.7, 0.25], [tip - 0.05, 0.02], [tip - 0.1, -0.2], [0.7, -0.24]], 0.16, { axis: 'x', at: [0.32, 0, 0], rot: [0, -8, 0], mat: 'secondary', bevel: 0.05 });
          if (!p.visor) eye(b, 0.34, [0.55, 0.32, 0.86], { turn: 52, tilt: 20 });
          cap(b, 0.27, { at: [0.66, -0.26, 0], depth: 0.2 });
        });
        if (p.visor) { b.prism([[-0.62, 0.42], [0.62, 0.42], [0.5, 0.16], [0, 0.1], [-0.5, 0.16]], 0.7, { at: [0, 0, 0.72], mat: 'glow', bevel: 0.08, panel: 0 }); b.flare({ at: [0, 0.3, 1.15], r: 0.7, color: 'glow' }); }
        teeth(b, p.teeth, [0.2, -0.13, tip - 0.1], [0.42, -0.2, 0.75], 0.28);
        bite(b, [0, -0.2, tip - 0.3], 3.8);
      },
      low: () => {
        b.loft(SHELL, [[-0.25, 0.85, 0.5, 0, -0.08], [0.8, 0.62, 0.34, 0, -0.16], [tip - 0.05, 0.3, 0.2, 0, -0.06]], { axis: 'z', mat: 'secondary' });
        teeth(b, p.teeth - 1, [0.13, 0.0, tip - 0.2], [0.3, 0.0, 0.8], 0.22, true);
      },
    });
  },
});
