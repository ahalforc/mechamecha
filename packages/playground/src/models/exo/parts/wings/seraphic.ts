import { definePart, nozzle, range, toggle } from '#engine';
import { sweep } from '../_shapes.ts';
import { plumage } from './_plumage.ts';

export const seraphicWing = definePart({
  id: 'wing.seraphic', kind: 'wing', name: 'SERAPHIC WINGS', blurb: 'Two hundred pearl feathers over a frame of gold. They hold still when everything else is moving.',
  tags: ['archon', 'gryphon'], stats: { mass: 2, thrust: 30, mobility: 8, sensors: 2 },
  params: { count: range('Feathers', 6, 14, 11, 1), length: range('Length', 1.6, 5, 3.6), arm: range('Bone', 0.8, 2.4, 1.6), rise: range('Rise', 0, 75, 52, 1), light: toggle('Lit quills', true) },
  build(b, p) {
    b.sphere(0.15, { mat: 'gold', seg: 12, rows: 7, panel: 0 });
    b.sphere(0.08, { at: [0.04, 0, 0.1], mat: 'energy', seg: 8, rows: 5, panel: 0 });
    plumage(b, {
      n: p.count, arm: p.arm, rise: p.rise, open: 46,
      bone: () => {
        sweep(b, [[-0.04, 0, 0, 0.12, 0.1], [p.arm * 0.3, 0.14, 0, 0.1, 0.09], [p.arm * 0.7, 0.12, -0.03, 0.075, 0.07], [p.arm * 1.1, -0.04, -0.06, 0.01]], { mat: 'gold', seg: 8, steps: 4 });
        sweep(b, [[p.arm * 0.24, 0.2, 0.02, 0.02], [p.arm * 0.4, 0.34, 0.02, 0.045], [p.arm * 0.44, 0.52, 0, 0.004]], { mat: 'gold', seg: 6, steps: 3 });
      },
      feather: (i, t) => {
        const l = p.length * (0.36 + 0.64 * Math.sin(0.2 + t * 1.45)), s = 0.78 + t * 0.2;
        b.blade([[0, -0.04, 0.04, 0.04], [l * 0.14, -0.12 * s, 0.12 * s, 0.05], [l * 0.75, -0.11 * s, 0.14 * s, 0.04], [l * 0.93, -0.05, 0.12 * s, 0.025], [l, 0.03, 0.06, 0.006]], { mat: 'white', panel: 0, flat: 0.3, ridge: 0.4 });
        b.blade([[-0.02, -0.05, 0.05, 0.05], [l * 0.1, -0.13 * s, 0.13 * s, 0.05], [l * 0.42, -0.09, 0.13 * s, 0.035], [l * 0.52, 0.02, 0.06, 0.006]], { at: [0, 0, 0.05], mat: 'primary', panel: 0, flat: 0.3 });
        b.blade([[-0.04, -0.05, 0.05, 0.05], [0.12, -0.12, 0.12, 0.06], [0.4 + t * 0.1, 0, 0.06, 0.006]], { at: [0, 0, 0.1], mat: i % 2 ? 'gold' : 'white', panel: 0 });
        if (p.light) b.box([0.028, l * 0.42, 0.02], { at: [0.015, l * 0.7, 0.028], taper: [0.2, 1], mat: 'glow', bevel: 0, panel: 0 });
      },
    });
    nozzle(b, 0.08, 0.16, { at: [0.16, -0.14, -0.1], rot: [-24, 0, 0], flame: 1.8, seg: 10 });
  },
});
