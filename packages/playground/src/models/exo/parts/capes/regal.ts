import { definePart, nozzle, range, toggle } from '#engine';
import { drape } from '../_armour.ts';

export const regalCape = definePart({
  id: 'cape.regal', kind: 'cape', name: 'ROYAL MANTLE', blurb: 'Velvet over a row of boosters. The velvet is fireproof. The first one was not.',
  tags: ['warden', 'templar', 'archon'], stats: { mass: 3, thrust: 34, mobility: 4, armor: 2 },
  params: { length: range('Length', 2.4, 6, 4.9), width: range('Shoulders', 1.2, 2.4, 1.9), hem: range('Hem', 1, 2.4, 1.6), folds: range('Folds', 2, 6, 4, 1), lined: toggle('Gold hem', true) },
  build(b, p) {
    const w = p.width;
    // Boosters sit under the cloth and blow out below it.
    b.prism([[-0.02, 0.44], [-0.2, 0.36], [-0.24, -0.3], [-0.02, -0.5]], 0.7, { axis: 'x', mat: 'frame', bevel: 0.05, panel: 0 });
    b.mirror(() => nozzle(b, 0.13, 0.24, { at: [0.2, -0.42, -0.14], rot: [-66, 0, 0], flame: 2, seg: 10 }));
    b.cyl(0.07, w, { axis: 'x', at: [0, 0.52, -0.22], mat: 'gold', seg: 10, bevel: 0.03, panel: 0 });
    b.mirror(() => { b.sphere(0.13, { at: [w / 2, 0.52, -0.2], mat: 'gold', seg: 10, rows: 6, panel: 0 }); b.tube([[w / 2 - 0.04, 0.52, -0.2], [w / 2 - 0.08, 0.6, 0.2], [w / 2 - 0.36, 0.5, 0.78]], 0.04, { mat: 'gold', seg: 6, panel: 0 }); });
    b.group({ at: [0, 0.5, -0.28], rot: [0, 180, 0] }, () => drape(b, 'cape', { w, hem: w * p.hem, len: p.length, n: 8, folds: p.folds, deep: 0.24, min: -100, max: 6, rest: -5, gain: 0.07, mat: 'tertiary', flutter: 1.5, ...(p.lined ? { trim: 'gold' as const, band: 0.08 } : {}) }));
  },
});
