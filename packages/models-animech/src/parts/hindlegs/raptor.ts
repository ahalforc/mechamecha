import { definePart, range, toggle } from '#engine';
import { SHELL, cap, horn, slab, strut, toes } from '../_shape.ts';
import { leg } from '../_rig.ts';

export const raptorHindleg = definePart({
  id: 'hindleg.raptor', kind: 'hindleg', name: 'SICKLE STEP',
  blurb: 'Walks on two toes. The third one is kept off the ground, and kept sharp.',
  tags: ['saurian', 'swift'],
  stats: { mass: 5, armor: 8, firepower: 14, mobility: 13, thrust: 5 },
  params: { length: range('Length', 0.85, 1.25, 1), thigh: range('Thigh', 0.75, 1.35, 1), sickle: range('Sickle claw', 0.4, 1.8, 1), vane: toggle('Calf vane', true) },
  build(b, p) {
    const t = p.thigh, c = p.sickle, x = 0.28;
    leg(b, 'hind', {
      pitch: -48, knee: 96, ankle: -78, segs: [2.7, 3.0, 2.3], sole: 0.55, length: p.length,
      upper: (l) => b.group({ at: [x, 0, 0] }, () => {
        strut(b, l, 0.8, 1);
        b.loft(SHELL, [[0.5, 0.95 * t, 1.6 * t], [-l * 0.3, 1.25 * t, 2.0 * t, 0, -0.1], [-l * 0.85, 0.75, 0.95]], { mat: 'secondary' });
        slab(b, [[-1.2 * t, 0.4], [-0.3, 1.15 * t], [1.0 * t, 0.7 * t], [1.0 * t, -0.8], [0.55, -l * 0.8], [-0.3, -l * 0.65], [-1.1 * t, -0.8]], 0.55 * t, 0.36, { mat: 'primary', inner: 'tertiary' });
        cap(b, 0.6, { at: [0.55 * t + 0.26, 0, 0], depth: 0.34 });
      }),
      lower: (l) => b.group({ at: [x, 0, 0] }, () => {
        cap(b, 0.48, { depth: 1.05 });
        strut(b, l, 0.5, -1);
        b.loft(SHELL, [[-0.2, 0.7, 0.9], [-l * 0.3, 0.9, 1.15, 0, -0.14], [-l * 0.92, 0.46, 0.52]], { mat: 'primary' });
        if (p.vane) b.prism([[-0.4, -0.2], [-1.5, 0.5], [-1.2, -0.6], [-0.4, -l * 0.62]], 0.16, { axis: 'x', mat: 'tertiary', bevel: 0.04, panel: 0 });
      }),
      instep: (l) => b.group({ at: [x, 0, 0] }, () => { cap(b, 0.34, { depth: 0.8 }); b.loft(SHELL, [[0.1, 0.52, 0.6], [-l * 0.55, 0.5, 0.6, 0, 0.04], [-l, 0.62, 0.6]], { mat: 'primary' }); }),
      foot: () => b.group({ at: [x, 0, 0] }, () => {
        cap(b, 0.32, { depth: 0.84, mat: 'joint' });
        toes(b, 2, { at: [0.16, 0, 0.1], spread: 12, width: 0.24, r: 0.2, len: 1.5, sole: 0.55, claw: 0.55, toe: 'primary' });
        horn(b, [[0, -0.25, -0.1, 0.2], [0, -0.42, -0.7, 0.13], [0, -0.54, -1.0, 0.03]], { mat: 'steel', seg: 6 });
        // Held up, inside of the foot.
        horn(b, [[-0.36, 0.05, 0.25, 0.24], [-0.42, 0.42 + 0.35 * c, 0.75, 0.22], [-0.42, 0.75 * c, 1.0 + 0.5 * c, 0.13], [-0.42, 0.02, 1.1 + 0.85 * c, 0.02]], { mat: 'white', steps: 3, flat: 0.55 });
        b.muzzle({ at: [-0.4, 0, 0.9], shot: 'slash', style: 'talon', len: 4.4 + 0.7 * c, rate: 0.7, size: 2, color: 'glow' });
      }),
    });
  },
});
