import { definePart, range } from '#engine';
import { shell } from '../_shapes.ts';
import { hang, hips } from './_belt.ts';
import { waist } from './_waist.ts';

export const templarBelt = definePart({
  id: 'belt.templar', kind: 'belt', name: 'FAULD', blurb: 'Hoops of steel to the top of the thigh. Sitting down is a decision.',
  tags: ['templar'], stats: { mass: 3, armor: 9 },
  params: { width: range('Hip width', 0.85, 1.25, 1.06), hoops: range('Hoops', 1, 4, 3, 1), flare: range('Flare', 0, 1.6, 1) },
  build(b, p) {
    const w = p.width;
    waist(b, () => {
      hips(b, w);
      for (let i = 0; i < p.hoops; i++) shell(b, (0.54 + i * 0.05 * p.flare) * w, (0.6 + i * 0.06 * p.flare) * w, 0.04 - i * 0.16, -0.18 - i * 0.16, { arc: 360, squash: 0.78, t: 0.05, mat: i % 2 ? 'steel' : 'primary', panel: 0 });
      shell(b, 0.565 * w, 0.565 * w, 0.06, -0.08, { arc: 360, squash: 0.8, t: 0.06, mat: 'tertiary', panel: 0 });
      b.box([0.3, 0.22, 0.08], { at: [0, -0.02, 0.47 * w], mat: 'gold', bevel: 0.04, panel: 0 });
      b.box([0.16, 0.1, 0.1], { at: [0, -0.02, 0.47 * w], mat: 'dark', bevel: 0.02, panel: 0 });
      hang(b, w, { family: 'templar', tasset: 'tasset.plate', front: 'cloth.tabard', frontAt: [0, -0.06, 0.53 * w], rearAt: [0, -0.06, -0.53 * w], sideAt: [0.62 * w, -0.2, 0] });
    });
  },
});
