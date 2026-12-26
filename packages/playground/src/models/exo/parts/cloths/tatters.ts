import { definePart, range } from '#engine';
import { drape } from '../_armour.ts';

export const tattersCloth = definePart({
  id: 'cloth.tatters', kind: 'cloth', name: 'TATTERS', blurb: 'It was a coat. Before that it was three coats.',
  tags: ['moroi', 'warden', 'strix'], stats: { mobility: 2 },
  params: { length: range('Length', 1, 3.6, 2.6), width: range('Width', 0.5, 1.4, 0.9), strips: range('Strips', 1, 3, 2, 1) },
  build(b, p) {
    const n = p.strips, w = p.width / n;
    for (let i = 0; i < n; i++) b.group({ at: [(i - (n - 1) / 2) * w * 0.96, 0, 0.02 * (i % 2)], rot: [0, 0, (i - (n - 1) / 2) * 7] }, () => drape(b, i ? `rag${i}` : 'train', { w: w * 1.1, hem: w * 1.4, len: p.length * (1 - (i % 2) * 0.16), n: 5, folds: 1.5, deep: 0.1, min: -95, max: 14, rest: -7, gain: 0.13, mat: i % 2 ? 'secondary' : 'tertiary', end: 'torn', flutter: 2.6 }));
  },
});
