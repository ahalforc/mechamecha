import { definePart, range, toggle } from '#engine';
import { drape } from '../_armour.ts';

export const stoleCloth = definePart({
  id: 'cloth.stole', kind: 'cloth', name: 'STOLE', blurb: 'White silk with gold in it. Blood does not stick. They tested that first.',
  tags: ['archon'], stats: { mobility: 2, sensors: 1 },
  params: { length: range('Length', 1.2, 4, 3), width: range('Width', 0.3, 0.8, 0.46), side: toggle('Side panels', true) },
  build(b, p) {
    drape(b, 'cloth', { w: p.width, hem: p.width * 1.1, len: p.length, n: 6, folds: 1, deep: 0.06, min: -85, max: 20, rest: -3, gain: 0.1, mat: 'white', trim: 'gold', band: 0.06, end: 'point', mark: (i, a, h) => { if (i % 2) b.prism([[0, 0.14], [0.1, 0], [0, -0.14], [-0.1, 0]], 0.1, { at: [0, -h / 2, 0], scale: [a / p.width, 1, 1], mat: 'gold', bevel: 0.01, panel: 0 }); } });
    if (p.side) b.mirror((s) => b.group({ at: [0.32, 0.04, -0.08], rot: [0, 30, 5] }, () => drape(b, `veil${s}`, { w: 0.42, hem: 0.7, len: p.length * 0.8, n: 5, folds: 2, deep: 0.1, min: -85, max: 30, rest: -2, gain: 0.12, mat: 'tertiary', flutter: 2 })));
  },
});
