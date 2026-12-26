import { definePart, range } from '#engine';
import { shell, sweep } from '../_shapes.ts';
import { hang, hips } from './_belt.ts';
import { waist } from './_waist.ts';

export const moroiBelt = definePart({
  id: 'belt.moroi', kind: 'belt', name: 'ILIUM', blurb: 'Bone on the outside, belt on the inside. It creaks when it is about to rain, and before that when it is about to fight.',
  tags: ['moroi'], stats: { mass: 1, armor: 5, mobility: 5 },
  params: { width: range('Hip width', 0.8, 1.2, 0.98), crest: range('Hip crest', 0, 1.6, 0.9), ribs: range('Ribs', 0, 4, 3, 1) },
  build(b, p) {
    const w = p.width;
    waist(b, () => {
      hips(b, w);
      b.mirror(() => {
        // Hip bone: rises at the side, comes to a hook in front.
        sweep(b, [[0.0, -0.62, 0.34, 0.05, 0.08], [0.24 * w, -0.32, 0.4, 0.06, 0.11], [0.5 * w, -0.06, 0.2, 0.07, 0.12], [0.58 * w, 0.02 + 0.1 * p.crest, -0.1, 0.05, 0.1], [0.44 * w, 0.06 + 0.26 * p.crest, -0.36, 0.01]], { mat: 'primary', seg: 8, steps: 4, up: [0, 1, 0.3] });
        for (let i = 0; i < p.ribs; i++) sweep(b, [[0.06, -0.18 - i * 0.14, -0.36, 0.03, 0.05], [0.4 * w, -0.14 - i * 0.15, -0.3, 0.035, 0.06], [0.56 * w, -0.22 - i * 0.16, -0.02, 0.03, 0.05], [0.5 * w, -0.34 - i * 0.16, 0.2, 0.006]], { mat: i % 2 ? 'secondary' : 'primary', seg: 7, steps: 3, up: [0, 1, 0] });
      });
      shell(b, 0.42 * w, 0.44 * w, 0.06, -0.1, { arc: 360, squash: 0.76, t: 0.05, mat: 'tertiary', panel: 0 });
      b.prism([[0, 0.12], [0.12, 0], [0.05, -0.28], [0, -0.42], [-0.05, -0.28], [-0.12, 0]], 0.08, { at: [0, -0.06, 0.37], mat: 'steel', bevel: 0.03, panel: 0 });
      hang(b, w, { family: 'moroi', tasset: 'tasset.scabbard', rear: 'cloth.tatters', frontAt: [0, -0.12, 0.4], rearAt: [0, -0.1, -0.42] });
    });
  },
});
