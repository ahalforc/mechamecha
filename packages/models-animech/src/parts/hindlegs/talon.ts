import { definePart, range } from '#engine';
import { SHELL, cap, horn, strut } from '../_shape.ts';
import { leg } from '../_rig.ts';

export const talonHindleg = definePart({
  id: 'hindleg.talon', kind: 'hindleg', name: 'UNDERCARRIAGE',
  blurb: 'Landing gear that takes things with it when it leaves.',
  tags: ['saurian', 'winged'],
  stats: { mass: 3, armor: 5, firepower: 8, mobility: 7, thrust: 4 },
  params: { length: range('Length', 0.7, 1.1, 0.78), grip: range('Talons', 0.7, 1.6, 1.1), shin: range('Shin plate', 0.7, 1.4, 1) },
  build(b, p) {
    const g = p.grip, s = p.shin, x = 0.18;
    leg(b, 'hind', {
      pitch: -40, knee: 74, ankle: -34, segs: [1.9, 2.4, 1.0], sole: 0.5, length: p.length,
      upper: (l) => b.group({ at: [x, 0, 0] }, () => { strut(b, l, 0.6, 1); b.loft(SHELL, [[0.4, 0.75, 1.1], [-l * 0.4, 0.95, 1.35], [-l * 0.9, 0.6, 0.7]], { mat: 'primary' }); cap(b, 0.44, { at: [0.5, 0, 0], depth: 0.3 }); }),
      lower: (l) => b.group({ at: [x, 0, 0] }, () => {
        cap(b, 0.38, { depth: 0.85 });
        strut(b, l, 0.42, -1);
        b.prism([[0.1, 0.35], [0.62 * s, -0.1], [0.5 * s, -l * 0.7], [0.15, -l * 0.85]], 0.5 * s, { axis: 'x', mat: 'secondary', bevel: 0.1 });
      }),
      instep: (l) => b.group({ at: [x, 0, 0] }, () => { cap(b, 0.28, { depth: 0.6 }); b.loft(SHELL, [[0, 0.44, 0.5], [-l, 0.5, 0.52]], { mat: 'primary' }); }),
      foot: () => b.group({ at: [x, 0, 0] }, () => {
        b.sphere(0.34, { mat: 'joint', seg: 9, rows: 6, panel: 0 });
        for (const [turn, len] of [[-26, 1], [0, 1.15], [26, 1], [180, 0.8]] as const) b.group({ rot: [0, turn, 0] }, () => horn(b, [[0, -0.05, 0.1, 0.2], [0, 0.08, 0.6 * g * len, 0.18], [0, -0.15, 1.05 * g * len, 0.13], [0, -0.48, 1.35 * g * len, 0.03]], { mat: turn === 180 ? 'steel' : 'white', steps: 2, seg: 6 }));
        b.muzzle({ at: [0, 0, 0.8], shot: 'slash', style: 'talon', len: 3.6 + 0.6 * g, rate: 0.7, size: 1.8, color: 'glow' });
      }),
    });
  },
});
