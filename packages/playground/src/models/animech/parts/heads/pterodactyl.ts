import { barrel, definePart, range, toggle } from '#engine';
import { SHELL, cap, eye, slab } from '../_shape.ts';
import { bite, skull } from './_skull.ts';

export const pteroHead = definePart({
  id: 'head.pterodactyl', kind: 'head', name: 'POINTED REMARK',
  blurb: 'Most of it is beak. The rest of it is the rudder that keeps the beak pointed at you.',
  tags: ['winged', 'saurian'],
  stats: { mass: 2, armor: 4, firepower: 22, sensors: 28 },
  params: { size: range('Size', 0.8, 1.3, 1), beak: range('Beak', 0.75, 1.5, 1), crest: range('Crest', 0.3, 1.7, 1), gun: toggle('Chin gun', true) },
  build(b, p) {
    const k = p.beak, tip = 0.9 + 3.2 * k, c = p.crest;
    skull(b, {
      size: p.size, jaw: [0, -0.24, 0.05], gape: 40, open: 14,
      top: () => {
        b.loft(SHELL, [[-0.6, 0.9, 0.95], [0.3, 1.1, 1.05, 0, 0.02], [1.1, 0.66, 0.6]], { axis: 'z', mat: 'frame' });
        b.loft(SHELL, [[-0.65, 0.95, 0.55, 0, 0.42], [0.3, 1.2, 0.68, 0, 0.42], [1.1, 0.75, 0.5, 0, 0.24]], { axis: 'z', mat: 'primary' });
        // Beak: a steel blade with a painted ridge.
        b.loft(SHELL, [[0.8, 0.72, 0.56, 0, 0.06], [tip * 0.55, 0.42, 0.4, 0, -0.02], [tip, 0.06, 0.08, 0, -0.16]], { axis: 'z', mat: 'white' });
        b.prism([[0.7, 0.62], [tip * 0.62, 0.22], [tip * 0.6, 0.04], [0.8, 0.2]], 0.26, { axis: 'x', mat: 'tertiary', bevel: 0.06 });
        // Crest, straight back out of the forehead.
        slab(b, [[1.2, 0.45], [0.5, 0.95], [-1.6 * c, 1.35 + 0.75 * c], [-2.6 * c, 1.2 + 0.85 * c], [-1.1 * c, 0.75 + 0.2 * c], [-0.4, 0.4]], 0, 0.24, { mat: 'primary', inner: 'tertiary' });
        slab(b, [[0.1, 0.8], [-1.6 * c, 1.16 + 0.68 * c], [-1.3 * c, 0.9 + 0.5 * c], [-0.3, 0.6]], 0, 0.36, { mat: 'glow', panel: 0 });
        b.mirror(() => { eye(b, 0.32, [0.56, 0.3, 0.8], { turn: 54, tilt: 16 }); cap(b, 0.26, { at: [0.64, -0.24, 0.05], depth: 0.2 }); slab(b, [[0.2, 0.25], [-0.9, 0.4], [-1.3, 0.05], [-0.2, -0.35]], 0.52, 0.16, { mat: 'secondary', rot: [0, 10, 0] }); });
        bite(b, [0, -0.1, tip - 0.8], 4.4, 'beak');
      },
      low: () => {
        b.loft(SHELL, [[-0.2, 0.78, 0.45, 0, -0.06], [0.7, 0.5, 0.3, 0, -0.1], [tip * 0.55, 0.3, 0.2, 0, -0.06], [tip * 0.93, 0.05, 0.05, 0, 0.05]], { axis: 'z', mat: 'white' });
        if (p.gun) { b.box([0.34, 0.3, 0.7], { at: [0, -0.4, 0.35], mat: 'frame', bevel: 0.07 }); barrel(b, 0.08, 0.95, { at: [0, -0.42, 0.65], seg: 8, rings: 1 }); b.muzzle({ at: [0, -0.42, 1.6], shot: 'bolt', rate: 4, size: 0.5 }); }
      },
    });
  },
});
