import { definePart, range, strip, toggle } from '#engine';
import { shell, sweep } from '../_shapes.ts';
import { hang, hips } from './_belt.ts';
import { waist } from './_waist.ts';

export const strixBelt = definePart({
  id: 'belt.strix', kind: 'belt', name: 'HINGE', blurb: 'Turns further than a waist does. Nobody who has seen it likes to talk about it.',
  tags: ['strix'], stats: { mass: 1, armor: 3, mobility: 9 },
  params: { width: range('Hip width', 0.8, 1.2, 0.95), fins: range('Hip fins', 0, 2, 1), lit: toggle('Pin lights', true) },
  build(b, p) {
    const w = p.width;
    waist(b, () => {
      hips(b, w);
      b.mirror((s) => {
        b.group({ at: [0.02, -0.26, 0.33], rot: [4, 32, 0] }, () => b.prism([[0, 0.12], [0.24 * w, 0.24], [0.52 * w, 0.4], [0.5 * w, 0.12], [0.2, -0.2], [0, -0.58]], 0.08, { mat: 'primary', bevel: 0.03, panel: 0 }));
        b.group({ at: [0.22 * w, -0.3, -0.31], rot: [0, 160, 0] }, () => b.prism([[-0.24, 0.24], [0.2, 0.28], [0.2, -0.06], [0.06, -0.42], [-0.2, -0.1]], 0.08, { mat: 'white', bevel: 0.03, panel: 0 }));
        if (p.fins > 0.05) for (let i = 0; i < 2; i++) sweep(b, [[0.46 * w, -0.02 - i * 0.16, 0.22, 0.02, 0.05], [0.6 * w, -0.06 - i * 0.18, -0.06, 0.035, 0.11], [0.62 * w, -0.16 - i * 0.2, -0.34, 0.03, 0.1], [0.56 * w, -0.2 - i * 0.22 - 0.2 * p.fins, -0.4 - 0.5 * p.fins, 0.005]], { mat: i ? 'secondary' : 'primary', seg: 6, steps: 4, up: [0, 1, 0] });
        if (s === 'R') sweep(b, [[0.06, -0.5, 0.42, 0.008], [0.2, -0.24, 0.45, 0.02], [0.46 * w, 0.02, 0.24, 0.006]], { mat: 'hazard', seg: 5, steps: 3 });
        if (p.lit) for (let i = 0; i < 3; i++) strip(b, [0.04, 0.04], { at: [0.36 * w + i * 0.045, -0.12 + i * 0.05, 0.33 - i * 0.055], rot: [0, 42 + i * 6, 0] });
      });
      shell(b, 0.41 * w, 0.44 * w, 0.08, -0.06, { arc: 360, squash: 0.76, t: 0.04, mat: 'frame', panel: 0 });
      hang(b, w, { family: 'strix', frontAt: [0, -0.12, 0.4], rearAt: [0, -0.08, -0.38] });
    });
  },
});
