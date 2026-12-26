import { choice, definePart, nozzle, range, strip } from '#engine';
import { drape } from '../_armour.ts';

export const halfCape = definePart({
  id: 'cape.half', kind: 'cape', name: 'HALF CLOAK', blurb: 'Worn over one shoulder, so that nobody can see which hand is busy.',
  tags: ['gryphon', 'strix', 'templar'], stats: { mass: 2, thrust: 38, mobility: 9 },
  params: { length: range('Length', 1.6, 5, 3.4), width: range('Width', 0.7, 1.6, 1.1), side: choice('Shoulder', ['left', 'right'], 'left'), nozzles: range('Nozzles', 1, 3, 2, 1) },
  build(b, p) {
    const s = p.side === 'left' ? 1 : -1;
    b.prism([[-0.02, 0.46], [-0.24, 0.36], [-0.3, -0.24], [-0.02, -0.56]], 0.66, { axis: 'x', mat: 'primary', bevel: 0.06, panel: 0 });
    b.prism([[-0.2, 0.3], [-0.36, 0.2], [-0.36, -0.2], [-0.24, -0.34]], 0.3, { axis: 'x', mat: 'secondary', bevel: 0.04, panel: 0 });
    strip(b, [0.18, 0.03], { at: [0, 0.02, -0.37], rot: [0, 180, 0] });
    b.row(p.nozzles, [0.26, 0, 0], () => nozzle(b, 0.12, 0.24, { at: [0, -0.46, -0.2], rot: [-64, 0, 0], flame: 2.1, seg: 10 }));
    b.torus(0.17, 0.04, { axis: 'z', at: [0.62 * s, 0.5, 0.72], rot: [-24, 0, 0], mat: 'gold', seg: 16, tube: 5, panel: 0 });
    b.tube([[0.62 * s, 0.56, 0.7], [0.72 * s, 0.68, 0.2], [0.6 * s, 0.56, -0.32]], 0.05, { mat: 'tertiary', seg: 6, panel: 0 });
    b.group({ at: [0.55 * s, 0.52, -0.34], rot: [0, 180 + 12 * s, 0] }, () => drape(b, 'cape', { w: p.width, hem: p.width * 1.5, len: p.length, n: 7, folds: 3, deep: 0.18, min: -100, max: 6, rest: -5, gain: 0.08, mat: 'tertiary', trim: 'gold', band: 0.06, flutter: 2 }));
  },
});
