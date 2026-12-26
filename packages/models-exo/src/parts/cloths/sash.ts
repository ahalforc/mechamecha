import { definePart, range } from '#engine';
import { drape } from '../_armour.ts';

export const sashCloth = definePart({
  id: 'cloth.sash', kind: 'cloth', name: 'SASH', blurb: 'Two ends of one long story, tied at the waist.',
  tags: ['gryphon', 'moroi', 'strix'], stats: { mobility: 2 },
  params: { length: range('Length', 0.8, 3, 1.9), width: range('Width', 0.2, 0.5, 0.32), spread: range('Spread', 0, 24, 9, 1) },
  build(b, p) {
    b.sphere(0.13, { squash: [1.3, 1, 0.8], mat: 'tertiary', seg: 10, rows: 6, panel: 0 });
    b.torus(0.1, 0.03, { axis: 'z', at: [0, 0, 0.06], mat: 'gold', seg: 12, tube: 4, panel: 0 });
    for (const [name, s, l] of [['cloth', 1, 1], ['clothB', -1, 0.78]] as const) b.group({ at: [0.05 * s, 0, 0.02], rot: [0, 0, p.spread * s] }, () => drape(b, name, { w: p.width, hem: p.width * 1.25, len: p.length * l, n: 5, folds: 1, deep: 0.08, min: -85, max: 20, rest: -4, gain: 0.12, trim: 'gold', band: 0.04, flutter: 2.4 }));
  },
});
