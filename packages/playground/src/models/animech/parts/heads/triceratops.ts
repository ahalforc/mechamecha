import { definePart, lens, range, toggle } from '#engine';
import { SHELL, cap, eye, horn, slab } from '../_shape.ts';
import { bite, skull } from './_skull.ts';

export const trikeHead = definePart({
  id: 'head.triceratops', kind: 'head', name: 'THREE REASONS',
  blurb: 'A door with three spears in it. The door comes to you.',
  tags: ['hulk', 'saurian'],
  stats: { mass: 14, armor: 44, firepower: 36, sensors: 8 },
  params: { size: range('Size', 0.85, 1.25, 1), frill: range('Frill', 0.7, 1.4, 1), horns: range('Brow horns', 0.6, 1.8, 1.1), nose: range('Nose horn', 0.3, 1.5, 0.8), studs: range('Frill spikes', 0, 7, 5), beam: toggle('Brow cannon', true) },
  build(b, p) {
    const f = p.frill, h = p.horns, n = p.nose;
    skull(b, {
      size: p.size, jaw: [0, -0.7, 0.4], gape: 32,
      top: () => {
        b.loft(SHELL, [[-0.7, 1.9, 1.9, 0, 0.0], [0.6, 2.2, 1.9, 0, 0.0], [1.9, 1.4, 1.3, 0, -0.2], [3.0, 0.7, 0.8, 0, -0.35]], { axis: 'z', mat: 'frame' });
        b.loft(SHELL, [[-0.4, 2.1, 0.8, 0, 0.8], [0.8, 2.2, 0.9, 0, 0.7], [2.0, 1.45, 0.85, 0, 0.3], [2.7, 0.95, 0.7, 0, 0.02]], { axis: 'z', mat: 'primary' });
        // The beak.
        b.prism([[2.3, 0.35], [2.4, -0.6], [3.15, -0.95], [3.45, -0.5], [3.05, 0.1]], 0.7, { axis: 'x', mat: 'steel', bevel: 0.18 });
        // The frill leans back over the shoulders, in three pieces a side with the seams lit.
        b.group({ at: [0, 0.35, -0.45], rot: [-34, 0, 0], scale: f }, () => {
          b.prism([[-0.85, 0], [0.85, 0], [1.0, 2.2], [0.55, 3.0], [-0.55, 3.0], [-1.0, 2.2]], 0.34, { mat: 'primary', bevel: 0.13 });
          b.prism([[-0.45, 0.5], [0.45, 0.5], [0.55, 2.0], [0.28, 2.5], [-0.28, 2.5], [-0.55, 2.0]], 0.46, { mat: 'tertiary', bevel: 0.07 });
          b.mirror(() => {
            b.prism([[0.95, -0.2], [1.6, -0.3], [2.75, 1.0], [2.3, 2.45], [1.15, 2.35]], 0.32, { rot: [0, 12, 0], mat: 'secondary', bevel: 0.12 });
            b.prism([[0.75, -0.35], [1.5, -0.55], [2.45, -0.9], [2.85, 0.65], [1.7, -0.35]], 0.32, { rot: [0, 16, 0], mat: 'primary', bevel: 0.12 });
            b.prism([[0.88, 0], [0.98, 0], [1.16, 2.3], [1.06, 2.3]], 0.44, { mat: 'glow', panel: 0, bevel: 0.02 });
            for (let i = 0; i < p.studs; i++) { const a = (-0.25 + (i / Math.max(1, p.studs - 1)) * 1.35), x = Math.cos(a) * 2.75, y = 1.0 + Math.sin(a) * 1.95; horn(b, [[x * 0.95, y * 0.97, -0.45 * Math.cos(a), 0.22], [x * 1.12, y + Math.sin(a) * 0.45, -0.55 * Math.cos(a), 0.02]], { mat: 'white', seg: 6 }); }
          });
        });
        b.mirror(() => {
          slab(b, [[-0.6, 0.4], [0.9, 0.35], [1.9, -0.15], [1.7, -0.75], [0.2, -1.1], [-0.7, -0.7]], 1.0, 0.32, { mat: 'secondary', rot: [0, 8, 0] });
          horn(b, [[1.25, -0.6, 0.2, 0.3], [1.9, -1.0, -0.15, 0.03]], { mat: 'white', seg: 7 });
          eye(b, 0.36, [0.98, 0.42, 1.35], { turn: 58, tilt: 12 });
          cap(b, 0.44, { at: [1.16, -0.45, 0.4], depth: 0.32 });
          b.cyl(0.42, 0.4, { at: [0.72, 1.0, 0.95], rot: [38, 0, 0], seg: 12, bevel: 0.08, mat: 'joint', panel: 0 });
          horn(b, [[0.72, 1.0, 0.95, 0.36], [0.84, 1.35 + 0.15 * h, 0.95 + 1.3 * h, 0.28], [0.9, 1.5 + 0.35 * h, 0.95 + 2.5 * h, 0.16], [0.86, 1.6 + 0.75 * h, 0.95 + 3.6 * h, 0.02]], { mat: 'white', steps: 3, seg: 9 });
        });
        horn(b, [[0, 0.35, 2.45, 0.3], [0, 0.6 + 0.5 * n, 2.75, 0.2], [0, 0.6 + 1.3 * n, 2.8 + 0.25 * n, 0.02]], { mat: 'white', steps: 2, seg: 8 });
        if (p.beam) { b.cyl(0.36, 0.5, { axis: 'z', at: [0, 1.1, 0.8], rot: [-8, 0, 0], seg: 14, bevel: 0.07, mat: 'frame' }); lens(b, 0.27, { at: [0, 1.13, 1.06], rot: [-8, 0, 0], color: 'energy' }); b.muzzle({ at: [0, 1.15, 1.3], shot: 'beam', rate: 0.35, size: 1.8 }); }
        bite(b, [0, 0.6, 2.4], 6.0 + h, 'horn');
      },
      low: () => {
        b.loft(SHELL, [[-0.4, 1.5, 0.8, 0, -0.1], [1.0, 1.05, 0.6, 0, -0.2], [2.2, 0.55, 0.4, 0, -0.1]], { axis: 'z', mat: 'secondary' });
        b.prism([[1.8, -0.1], [2.5, 0.05], [2.35, -0.4], [1.7, -0.45]], 0.5, { axis: 'x', mat: 'steel', bevel: 0.1 });
      },
    });
  },
});
