import { definePart, range, toggle } from '#engine';
import { SHELL, cap, slab, strut, toes } from '../_shape.ts';
import { leg } from '../_rig.ts';

export const tyrantHindleg = definePart({
  id: 'hindleg.tyrant', kind: 'hindleg', name: 'EPICENTRE',
  blurb: 'Seismographs three valleys over have learned its walk by heart.',
  tags: ['saurian', 'tyrant'],
  stats: { mass: 13, armor: 24, firepower: 6, mobility: 8, thrust: 6 },
  params: { length: range('Length', 0.9, 1.3, 1.12), thigh: range('Thigh', 0.8, 1.35, 1), foot: range('Foot', 0.8, 1.35, 1), shield: toggle('Knee shield', true) },
  build(b, p) {
    const t = p.thigh, f = p.foot, x = 0.45;
    leg(b, 'hind', {
      pitch: -38, knee: 78, ankle: -62, segs: [3.1, 2.8, 1.9], sole: 0.85 * f, length: p.length,
      upper: (l) => b.group({ at: [x, 0, 0] }, () => {
        strut(b, l, 1.2, 1);
        b.loft(SHELL, [[0.8, 1.4 * t, 2.4 * t], [-l * 0.28, 1.9 * t, 3.0 * t, 0, -0.1], [-l * 0.85, 1.2, 1.5]], { mat: 'secondary' });
        slab(b, [[-1.8 * t, 0.4], [-0.6, 1.75 * t], [1.4 * t, 1.2 * t], [1.6 * t, -0.8], [0.9, -l * 0.8], [-0.4, -l * 0.68], [-1.7 * t, -1.2]], 0.86 * t, 0.55, { mat: 'primary', inner: 'tertiary' });
        cap(b, 0.86, { at: [0.86 * t + 0.4, 0, 0], depth: 0.45 });
      }),
      lower: (l) => b.group({ at: [x, 0, 0] }, () => {
        cap(b, 0.76, { depth: 1.75 });
        strut(b, l, 0.85, -1);
        b.loft(SHELL, [[-0.3, 1.2, 1.4], [-l * 0.35, 1.5, 1.85, 0, -0.2], [-l * 0.95, 0.9, 1.0]], { mat: 'primary' });
        if (p.shield) b.prism([[0.35, 0.95], [1.25, 0.35], [1.15, -l * 0.5], [0.6, -l * 0.7], [0.5, 0]], 0.95, { axis: 'x', mat: 'secondary', bevel: 0.18 });
      }),
      instep: (l) => b.group({ at: [x, 0, 0] }, () => {
        cap(b, 0.55, { depth: 1.35 });
        b.loft(SHELL, [[0.1, 0.95, 1.05], [-l * 0.5, 1.05, 1.15, 0, 0.05], [-l, 1.05, 1.05]], { mat: 'primary' });
        b.prism([[0.42, 0], [0.8, -l * 0.35], [0.66, -l * 0.95], [0.35, -l * 0.8]], 0.6, { axis: 'x', mat: 'tertiary', bevel: 0.1 });
      }),
      foot: () => b.group({ at: [x, 0, 0] }, () => {
        cap(b, 0.48 * f, { depth: 1.3 * f, mat: 'joint' });
        b.loft(SHELL, [[-0.6 * f, 1.0 * f, 0.7 * f, 0, -0.42 * f], [0.5 * f, 1.5 * f, 0.85 * f, 0, -0.38 * f]], { axis: 'z', mat: 'primary' });
        toes(b, 3, { at: [0, 0, 0.3 * f], spread: 23, width: 0.5 * f, r: 0.33 * f, len: 1.75 * f, sole: 0.85 * f, claw: 0.7, toe: 'primary', mat: 'white' });
        b.group({ rot: [0, 180, 0] }, () => toes(b, 1, { at: [0, 0, 0.3 * f], spread: 0, width: 0, r: 0.24 * f, len: 0.6 * f, sole: 0.85 * f, claw: 0.4, mat: 'white' }));
      }),
    });
  },
});
