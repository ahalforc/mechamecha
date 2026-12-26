import { definePart, nozzle, range, type V2 } from '#engine';
import { sweep } from '../_shapes.ts';
import { film } from './_film.ts';
import { plumage } from './_plumage.ts';

export const mayflyWing = definePart({
  id: 'wing.mayfly', kind: 'wing', name: 'MAYFLY', blurb: 'Light held in shape by a wire. Good for one day, but what a day.',
  tags: ['moroi', 'strix', 'archon'], stats: { thrust: 20, mobility: 22 },
  params: { panes: range('Panes', 1, 4, 2, 1), length: range('Length', 1.4, 4.4, 3), width: range('Width', 0.6, 1.6, 1), rise: range('Rise', 0, 70, 40, 1) },
  build(b, p) {
    b.sphere(0.14, { mat: 'frame', seg: 10, rows: 6, panel: 0 });
    plumage(b, {
      n: p.panes, arm: 0.24, rise: p.rise, fold: 60, open: 20,
      bone: () => { b.sphere(0.13, { at: [0.14, 0, 0], squash: [1.6, 1, 1], mat: 'primary', seg: 10, rows: 6, panel: 0 }); },
      feather: (i, t) => {
        const l = p.length * (0.66 + t * 0.34), w = 0.42 * p.width * (1.1 - t * 0.2);
        const rim: V2[] = [[-0.05, 0.1], [-0.1 * w, l * 0.3], [-0.16 * w, l * 0.7], [0.06, l], [0.5 * w, l * 0.94], [w, l * 0.66], [w * 0.86, l * 0.34], [0.12, 0.08]];
        film(b, [[0, 0], ...rim], { at: [0, 0, 0.012 * i], veins: 6 });
        sweep(b, [[0, 0, 0, 0.04], [-0.1 * w - 0.01, l * 0.35, 0, 0.026], [-0.16 * w, l * 0.72, 0, 0.018], [0.08, l + 0.02, 0, 0.004]], { mat: 'secondary', seg: 5, steps: 3 });
        for (const [x, y] of [[w * 0.5, l * 0.5], [w * 0.24, l * 0.72]] as const) b.tube([[0, 0.06, 0], [x * 0.4, y * 0.5, 0], [x, y, 0]], 0.012, { mat: 'joint', seg: 4, panel: 0 });
      },
    });
    nozzle(b, 0.07, 0.14, { at: [0.1, -0.12, -0.1], rot: [-24, 0, 0], flame: 1.4, seg: 8 });
  },
});
