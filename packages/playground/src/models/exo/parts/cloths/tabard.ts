import { definePart, range, toggle } from '#engine';
import { drape } from '../_armour.ts';

export const tabardCloth = definePart({
  id: 'cloth.tabard', kind: 'cloth', name: 'TABARD', blurb: 'Colours, so that people know who did it.',
  tags: ['templar', 'warden', 'gryphon'], stats: { mobility: 1 },
  params: { length: range('Length', 1, 3.6, 2.3), width: range('Width', 0.4, 1.1, 0.72), trim: toggle('Trim', true), stripe: toggle('Stripes', false), mark: toggle('Emblem', true) },
  build(b, p) {
    const w = p.width;
    b.box([w + 0.08, 0.1, 0.1], { at: [0, 0.03, 0.02], mat: 'gold', bevel: 0.03, panel: 0 });
    drape(b, 'cloth', {
      w, hem: w * 1.12, len: p.length, n: 5, folds: 1.5, deep: 0.07, min: -85, max: 20, rest: -4, gain: 0.1, ...(p.trim ? { trim: 'gold' as const } : {}),
      mark: (i, a, h) => {
        if (p.stripe) b.mirror(() => b.box([a * 0.16, h * 1.02, 0.09], { at: [a * 0.26, -h / 2, 0], mat: 'white', bevel: 0, panel: 0 }));
        if (p.mark && i === 1) b.decal('emblem', [a * 0.72, a * 0.72], { at: [0, -h * 0.6, 0.075], mat: 'white' });
      },
    });
  },
});
