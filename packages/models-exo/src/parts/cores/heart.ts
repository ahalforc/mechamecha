import { definePart, hose, range } from '#engine';
import { sweep } from '../_shapes.ts';

export const heartCore = definePart({
  id: 'core.heart', kind: 'core', name: 'SECOND HEART', blurb: 'It beats a little out of step with the first one. You get used to it.',
  tags: ['moroi'], stats: { output: 115, mobility: 5, mass: 1 },
  params: { size: range('Size', 0.7, 1.5, 1), claws: range('Claws', 0, 8, 6, 1), veins: range('Veins', 0, 5, 3, 1) },
  build(b, p) {
    b.group({ scale: p.size }, () => {
      b.joint('beat', { slide: 'z', min: -0.1, max: 0.1, sway: [0.018, 1.1, 0], hidden: true }, () => {
        b.sphere(0.13, { at: [0.03, 0.02, 0.03], mat: 'energy', seg: 10, rows: 7, panel: 0 });
        b.sphere(0.1, { at: [-0.06, 0.05, 0.02], mat: 'energy', seg: 10, rows: 7, panel: 0 });
        b.flare({ at: [0, 0, 0.18], r: 0.32, color: 'energy', blink: 1.1 });
      });
      b.radial(p.claws, () => sweep(b, [[0, 0.26, -0.06, 0.04], [0, 0.23, 0.08, 0.03], [0, 0.1, 0.15, 0.004]], { mat: 'steel', seg: 5, steps: 3 }), { axis: 'z', start: 12 });
      for (let i = 0; i < p.veins; i++) b.mirror(() => hose(b, [0.12, -0.06 + i * 0.07, 0.02], [0.36, -0.12 + i * 0.13, -0.1], [0.04, 0.03, 0.06], 0.02, 'joint'));
    });
  },
});
