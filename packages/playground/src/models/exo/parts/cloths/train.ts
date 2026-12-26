import { definePart, range } from '#engine';
import { drape } from '../_armour.ts';

export const trainCloth = definePart({
  id: 'cloth.train', kind: 'cloth', name: 'TRAIN', blurb: 'Enters a room some time after the wearer does.',
  tags: ['archon', 'gryphon', 'templar'], stats: { mobility: 1 },
  params: { length: range('Length', 1.4, 4.4, 3.3), width: range('Width', 0.6, 1.6, 0.95), hem: range('Hem', 0.8, 2, 1.5) },
  build(b, p) {
    b.box([p.width, 0.1, 0.08], { at: [0, 0.02, 0], mat: 'gold', bevel: 0.03, panel: 0 });
    drape(b, 'train', { w: p.width, hem: p.width * p.hem, len: p.length, n: 6, folds: 3, deep: 0.16, min: -95, max: 12, rest: -8, gain: 0.12, mat: 'white', trim: 'gold', band: 0.06, flutter: 2 });
  },
});
