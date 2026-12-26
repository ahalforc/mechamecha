import { definePart, nozzle, range, toggle } from '#engine';
import { drape, tuft } from '../_armour.ts';

export const wolfCape = definePart({
  id: 'cape.wolf', kind: 'cape', name: 'WINTER PELT', blurb: 'White fur, black cloth, and a story about the wolf that gets longer every year.',
  tags: ['moroi', 'warden'], stats: { mass: 2, thrust: 32, mobility: 8, armor: 1 },
  params: { length: range('Length', 1.6, 5.6, 3.8), width: range('Shoulders', 1.2, 2.2, 1.6), fur: range('Fur', 10, 40, 26, 1), long: range('Fur length', 0.5, 1.8, 1), torn: toggle('Torn', true) },
  build(b, p) {
    const w = p.width;
    b.prism([[-0.02, 0.44], [-0.18, 0.36], [-0.22, -0.3], [-0.02, -0.5]], 0.6, { axis: 'x', mat: 'frame', bevel: 0.05, panel: 0 });
    b.mirror(() => nozzle(b, 0.12, 0.22, { at: [0.18, -0.42, -0.12], rot: [-66, 0, 0], flame: 1.9, seg: 10 }));
    // The collar runs over both shoulders and around the back of the neck.
    for (const [r, y, s] of [[1, 0.44, 1], [0.8, 0.6, 0.85], [0.62, 0.7, 0.7]] as const) tuft(b, Array.from({ length: p.fur }, (_, i) => { const a = (i / (p.fur - 1) - 0.5) * 3.9; return [Math.sin(a) * (w / 2 + 0.12) * r, y - Math.abs(a) * 0.05, 0.36 - Math.cos(a) * 0.62 * r] as const; }), (t) => {
      const a = (t - 0.5) * 3.9, l = 0.36 * p.long * s * b.rand(0.8, 1.25);
      return [Math.sin(a) * l + b.rand(-0.05, 0.05), -l * 0.5, -Math.cos(a) * l * 0.8];
    }, { r: 0.075, mat: 'white', alt: 'tertiary', every: 9 });
    b.group({ at: [0, 0.44, -0.3], rot: [0, 180, 0] }, () => drape(b, 'cape', { w: w * 0.9, hem: w * 1.35, len: p.length, n: 7, folds: 3, deep: 0.2, min: -100, max: 6, rest: -5, gain: 0.08, mat: 'secondary', flutter: 2, end: p.torn ? 'torn' : 'straight' }));
  },
});
