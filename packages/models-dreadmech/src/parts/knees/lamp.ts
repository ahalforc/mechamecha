import { definePart, range } from '#engine';
import { slab } from '../_shapes.ts';

export const lampKnee = definePart({
  id: 'knee.lamp', kind: 'knee', name: 'HARBOUR LIGHTS', blurb: 'So that people on the ground see it coming, and can be somewhere else.',
  tags: ['bulwark', 'citadel', 'paladin'], stats: { sensors: 10, mass: 2 },
  params: { lamps: range('Lamps', 1, 4, 3, 1), size: range('Size', 0.7, 1.3, 1) },
  build(b, p) {
    b.group({ scale: p.size }, () => {
      slab(b, [0.8, 0.5, 0.3], { at: [0, 0.02, 0.08], mat: 'secondary', cut: 0.1 });
      b.row(p.lamps, [0.68 / p.lamps, 0, 0], () => { b.cyl(0.085, 0.12, { axis: 'z', at: [0, 0.04, 0.24], mat: 'dark', seg: 12, panel: 0 }); b.cyl(0.066, 0.02, { axis: 'z', at: [0, 0.04, 0.31], mat: 'light', seg: 12, panel: 0 }); });
      b.flare({ at: [0, 0.04, 0.36], r: 0.5, color: 'light' });
    });
  },
});
