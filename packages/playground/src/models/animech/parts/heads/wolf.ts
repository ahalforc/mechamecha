import { antenna, definePart, range, toggle } from '#engine';
import { SHELL, cap, eye, slab } from '../_shape.ts';
import { bite, fangs, skull, teeth } from './_skull.ts';

export const wolfHead = definePart({
  id: 'head.wolf', kind: 'head', name: 'LONG HOWL',
  blurb: 'Hears a hatch close from forty kilometres away. Tells the others.',
  tags: ['canine', 'feline'],
  stats: { mass: 3.5, armor: 7, firepower: 16, sensors: 34 },
  params: { size: range('Size', 0.8, 1.25, 1), snout: range('Snout', 0.75, 1.4, 1), ears: range('Ears', 0.5, 1.7, 1), fang: range('Fangs', 0.6, 2, 1), canopy: toggle('Canopy', true) },
  build(b, p) {
    const s = p.snout, tip = 1.3 + 1.85 * s, e = p.ears;
    skull(b, {
      size: p.size, jaw: [0, -0.3, 0.1],
      top: () => {
        b.loft(SHELL, [[-0.8, 1.3, 1.4], [0.3, 1.65, 1.55, 0, 0.05], [1.2, 1.05, 0.95, 0, 0.05], [tip - 0.2, 0.56, 0.42]], { axis: 'z', mat: 'frame' });
        b.loft(SHELL, [[-0.95, 1.4, 0.65, 0, 0.75], [0.2, 1.8, 0.85, 0, 0.78], [1.15, 1.1, 0.6, 0, 0.55], [1.6, 0.8, 0.4, 0, 0.42]], { axis: 'z', mat: 'primary' });
        b.prism([[1.0, 0.72], [1.2, 0.2], [tip, 0.05], [tip + 0.06, 0.32], [1.9, 0.56]], 0.56, { axis: 'x', mat: 'primary', bevel: 0.12 });
        b.box([0.4, 0.26, 0.28], { at: [0, 0.22, tip], mat: 'dark', bevel: 0.08 });
        b.mirror((side) => {
          b.prism([[0.8, 0.4], [tip - 0.1, 0.16], [tip - 0.15, -0.16], [0.9, -0.28]], 0.26, { axis: 'x', at: [0.36, 0, 0], rot: [0, -8, 0], mat: 'white', bevel: 0.09 });
          eye(b, 0.36, [0.62, 0.42, 1.14], { turn: 38, tilt: 24 });
          cap(b, 0.32, { at: [0.92, -0.3, 0.1], depth: 0.24 });
          // Two cheek plates, swept back like fur.
          slab(b, [[0.7, 0.3], [0, 0.65], [-1.6, 0.4], [-0.9, 0.05], [0.2, -0.3]], 0.86, 0.2, { mat: 'secondary', rot: [0, 12, 0] });
          slab(b, [[0.6, -0.25], [-0.2, 0.0], [-1.5, -0.6], [-0.6, -0.85], [0.2, -0.75]], 0.8, 0.2, { mat: 'white', rot: [0, 12, 0] });
          b.joint(`ear${side}`, { at: [0.62, 0.95, -0.25], axis: 'x', min: -30, max: 40, rest: 0, sway: [5, 0.23, 0.3], label: `Ear ${side === 'L' ? 'left' : 'right'}` }, () => b.group({ rot: [-12, 0, -14] }, () => {
            b.prism([[-0.32, -0.1], [0.32, -0.1], [0.16, 0.9 * e], [-0.02, 1.55 * e], [-0.26, 0.8 * e]], 0.3, { mat: 'primary', bevel: 0.08 });
            b.prism([[-0.16, 0.1], [0.18, 0.1], [0.08, 0.8 * e], [-0.02, 1.15 * e], [-0.12, 0.7 * e]], 0.12, { at: [0, 0, 0.14], mat: 'tertiary', bevel: 0.03, panel: 0 });
          }));
        });
        if (p.canopy) b.loft(SHELL, [[0.25, 0.72, 0.3, 0, 1.12], [0.85, 0.72, 0.36, 0, 0.95], [1.4, 0.42, 0.24, 0, 0.7]], { axis: 'z', mat: 'glass', panel: 0 });
        antenna(b, 1.5, 0.035, { at: [-0.55, 1.0, -0.7], rot: [-40, 0, 8] });
        fangs(b, [0.26, -0.08, tip - 0.35], 0.62 * p.fang, 0.13);
        teeth(b, 6, [0.28, -0.14, tip - 0.65], [0.5, -0.22, 0.95], 0.27);
        bite(b, [0, -0.25, tip - 0.4], 4.4);
      },
      low: () => {
        b.loft(SHELL, [[-0.3, 1.15, 0.6, 0, -0.12], [0.8, 0.85, 0.42, 0, -0.22], [tip - 0.55, 0.42, 0.26, 0, -0.08]], { axis: 'z', mat: 'secondary' });
        fangs(b, [0.17, 0.0, tip - 0.75], -0.45, 0.11);
        teeth(b, 5, [0.2, -0.02, tip - 1.0], [0.4, -0.04, 0.75], 0.22, true);
      },
    });
  },
});
