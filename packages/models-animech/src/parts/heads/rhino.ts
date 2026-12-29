import { barrel, definePart, range, toggle } from '#engine';
import { SHELL, cap, eye, horn, slab } from '../_shape.ts';
import { bite, skull } from './_skull.ts';

export const rhinoHead = definePart({
  id: 'head.rhino', kind: 'head', name: 'EXCLAMATION MARK',
  blurb: 'The horn vibrates at a pitch that makes bulkheads give up in advance.',
  tags: ['hulk'],
  stats: { mass: 11, armor: 32, firepower: 34, sensors: 6 },
  params: { size: range('Size', 0.85, 1.25, 1), horn: range('Horn', 0.6, 2, 1.15), second: range('Second horn', 0, 1.4, 0.8), lit: toggle('Lit horn', false), guns: toggle('Cheek guns', true) },
  build(b, p) {
    const h = p.horn, q = p.second;
    skull(b, {
      size: p.size, jaw: [0, -0.65, 0.3], gape: 30,
      top: () => {
        b.loft(SHELL, [[-1.0, 2.1, 2.1, 0, 0.1], [0.4, 2.4, 2.1, 0, 0.0], [1.8, 1.7, 1.4, 0, -0.2], [3.5, 1.2, 0.95, 0, -0.35]], { axis: 'z', mat: 'frame' });
        // One long wedge from the neck to the nose, low in the middle like a saddle.
        b.loft(SHELL, [[-1.2, 2.2, 1.0, 0, 0.95], [0.1, 2.35, 0.95, 0, 0.8], [1.5, 1.75, 0.8, 0, 0.32], [2.7, 1.55, 0.95, 0, 0.12], [3.7, 1.2, 0.85, 0, -0.08], [4.0, 0.85, 0.5, 0, -0.18]], { axis: 'z', mat: 'primary' });
        b.mirror(() => {
          slab(b, [[-0.8, 0.8], [0.9, 0.65], [1.8, 0.1], [1.6, -0.6], [0.2, -1.1], [-0.8, -0.7]], 1.08, 0.36, { mat: 'secondary', rot: [0, 7, 0] });
          b.prism([[1.4, 0.2], [3.6, -0.1], [3.8, -0.55], [2.8, -0.9], [1.4, -0.75]], 0.3, { axis: 'x', at: [0.66, 0, 0], rot: [0, -8, 0], mat: 'secondary', bevel: 0.1 });
          eye(b, 0.38, [1.02, 0.42, 1.55], { turn: 60, tilt: 14 });
          cap(b, 0.5, { at: [1.24, -0.45, 0.3], depth: 0.36 });
          // Trumpet ears.
          b.group({ at: [0.86, 1.25, -0.5], rot: [-8, 0, -24] }, () => { b.prism([[-0.3, 0], [0.3, 0], [0.36, 0.7], [0, 1.25], [-0.36, 0.7]], 0.26, { mat: 'primary', bevel: 0.08 }); b.prism([[-0.15, 0.15], [0.15, 0.15], [0.18, 0.65], [0, 0.95], [-0.18, 0.65]], 0.12, { at: [0, 0, 0.12], mat: 'tertiary', panel: 0, bevel: 0.03 }); });
          if (p.guns) { b.box([0.4, 0.5, 1.0], { at: [1.42, -0.75, 0.9], mat: 'frame', bevel: 0.09 }); barrel(b, 0.1, 1.1, { at: [1.42, -0.72, 1.35], seg: 8, rings: 1 }); b.muzzle({ at: [1.42, -0.72, 2.45], shot: 'shell', rate: 4, size: 0.5 }); }
        });
        // The horn on its shock mount.
        b.cyl(0.56, 0.4, { at: [0, 0.32, 3.15], rot: [14, 0, 0], seg: 14, bevel: 0.08, mat: 'joint', panel: 0 });
        horn(b, [[0, 0.3, 3.1, 0.5], [0, 0.95 * h + 0.2, 3.35 + 0.3 * h, 0.38], [0, 2.0 * h, 3.4 + 0.5 * h, 0.22], [0, 3.05 * h, 3.0 + 0.35 * h, 0.03]], { mat: p.lit ? 'energy' : 'steel', steps: 3, seg: 9, flat: 0.8 });
        if (!p.lit) b.torus(0.42, 0.07, { at: [0, 0.75 * h, 3.4], rot: [12, 0, 0], mat: 'heat', seg: 14, tube: 5, panel: 0 });
        if (q > 0.05) horn(b, [[0, 0.45, 1.9, 0.38], [0, 0.6 + 0.7 * q, 2.05, 0.26], [0, 0.6 + 1.6 * q, 1.85, 0.03]], { mat: 'white', steps: 3, seg: 8, flat: 0.8 });
        bite(b, [0, 0.4, 3.2], 5.4 + h, 'horn');
      },
      low: () => b.loft(SHELL, [[-0.4, 1.7, 0.9, 0, -0.1], [1.4, 1.3, 0.65, 0, -0.25], [2.9, 0.95, 0.45, 0, -0.12], [3.2, 0.6, 0.3, 0, -0.06]], { axis: 'z', mat: 'secondary' }),
    });
  },
});
