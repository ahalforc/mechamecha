import { definePart, range, strip, toggle } from '#engine';
import { SHELL, cap, slab, strut, toes } from '../_shape.ts';
import { leg } from '../_rig.ts';

export const clawForeleg = definePart({
  id: 'foreleg.claw', kind: 'foreleg', name: 'STRIKER',
  blurb: 'Four lit claws that go through hull plate like a thumb through wet paper.',
  tags: ['feline', 'canine', 'swift'],
  stats: { mass: 4, armor: 9, firepower: 9, mobility: 7 },
  params: { length: range('Length', 0.88, 1.2, 1), guard: range('Shoulder guard', 0.7, 1.4, 1), paw: range('Paw', 0.8, 1.35, 1), claw: range('Claws', 0.5, 1.6, 1), fin: toggle('Elbow fin', true) },
  build(b, p) {
    const g = p.guard, f = p.paw, x = 0.34;
    leg(b, 'fore', {
      pitch: 24, knee: -40, segs: [2.7, 2.7], sole: 0.8 * f, length: p.length,
      upper: (l) => {
        b.group({ at: [x, 0, 0] }, () => strut(b, l, 0.8, 1));
        slab(b, [[-1.0 * g, 0.7 * g], [-0.2, 1.55 * g], [1.0 * g, 1.1 * g], [1.25 * g, -0.1], [0.5, -l * 0.66], [-0.5, -l * 0.6], [-1.15 * g, -0.4]], x + 0.42, 0.55, { mat: 'primary', inner: 'secondary' });
        cap(b, 0.66, { at: [x + 0.72, 0.1, 0.05], depth: 0.4 });
      },
      lower: (l) => {
        cap(b, 0.52, { at: [x + 0.05, 0, 0], depth: 1.15 });
        b.group({ at: [x, 0, 0] }, () => {
          strut(b, l, 0.6, 0);
          b.loft(SHELL, [[-0.35, 0.8, 0.95, 0, 0.1], [-l * 0.42, 1.15, 1.3, 0, 0.12], [-l * 0.86, 0.84, 0.9, 0, 0.08]], { mat: 'primary' });
          b.prism([[0.52, -0.2], [0.9, -l * 0.4], [0.62, -l * 0.86], [0.3, -l * 0.5]], 0.62, { axis: 'x', mat: 'secondary', bevel: 0.12 });
          if (p.fin) b.prism([[-0.35, -0.1], [-1.25, 0.75], [-1.05, -0.35], [-0.5, -l * 0.5]], 0.22, { axis: 'x', mat: 'steel', bevel: 0.05, panel: 0 });
          strip(b, [0.1, l * 0.34], { at: [0.6, -l * 0.45, 0.1], rot: [0, 90, 0], mat: 'glow' });
        });
      },
      foot: () => b.group({ at: [x, 0, 0] }, () => {
        cap(b, 0.4 * f, { depth: 1.05 * f });
        b.loft(SHELL, [[-0.55 * f, 0.95 * f, 0.8 * f, 0, -0.3 * f], [0.2 * f, 1.4 * f, 1.0 * f, 0, -0.24 * f], [0.9 * f, 1.35 * f, 0.62 * f, 0, -0.42 * f]], { axis: 'z', mat: 'primary' });
        toes(b, 4, { at: [0, 0, 0.55 * f], spread: 12, width: 0.5 * f, r: 0.21 * f, len: 0.9 * f, sole: 0.8 * f, claw: 0.75 * p.claw, mat: 'white' });
        b.muzzle({ at: [0, -0.3, 0.8 * f], shot: 'slash', style: 'claw', len: 4.4 + 0.6 * p.claw, rate: 0.7, size: 2, color: 'glow' });
      }),
    });
  },
});
