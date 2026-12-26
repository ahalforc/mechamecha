import { definePart, nozzle, range, strip, toggle } from '#engine';
import { lame } from '../_armour.ts';
import { shinHose, shoe, thighHose } from './_hose.ts';
import { legRig } from './_rig.ts';

export const wardenLeg = definePart({
  id: 'leg.warden', kind: 'leg', name: 'THRESHOLD', blurb: 'Lamed from hip to heel. The toes are pointed, which it says is tradition.',
  tags: ['warden'], stats: { mass: 3, armor: 12, mobility: 6, thrust: 10 },
  params: { length: range('Length', 0.9, 1.25, 1), bulk: range('Bulk', 0.8, 1.4, 1.1), lames: range('Lames', 2, 6, 4, 1), horn: range('Knee horn', 0, 1.8, 1), jets: toggle('Calf thruster', true), lit: toggle('Lit seams', true) },
  build(b, p) {
    const up = 1.95 * p.length, low = 2 * p.length, k = p.bulk, n = p.lames;
    legRig(b, {
      up, low, spread: 6, turnout: 9, ankle: { rest: -8 },
      thigh: () => {
        thighHose(b, up, k);
        for (let i = 0; i < n; i++) { const h = (up - 0.42) / n, y = -0.2 - i * h, t = i / n; lame(b, (0.36 - t * 0.07) * k, (0.4 - t * 0.09) * k, y, y - h - 0.06, { arc: 236, turn: 34, squash: 1.1, dip: 0.1, t: 0.05, rim: 0.045, mat: i % 2 ? 'secondary' : 'primary' }); }
      },
      shin: () => {
        shinHose(b, low, k);
        b.prism([[0.12, 0.3], [0.34, 0.16], [0.4 + 0.22 * p.horn, 0.12 + 0.2 * p.horn], [0.4, -0.08], [0.26, -0.32], [0.04, -0.24], [0, 0.18]], 0.34 * k, { axis: 'x', mat: 'primary', bevel: 0.06, panel: 0 });
        b.prism([[0.24, 0.18], [0.36, 0.1], [0.42 + 0.2 * p.horn, 0.12 + 0.18 * p.horn], [0.41, -0.06], [0.28, -0.24]], 0.12 * k, { axis: 'x', mat: 'gold', bevel: 0.03, panel: 0 });
        lame(b, 0.29 * k, 0.33 * k, -0.24, -0.72, { arc: 250, squash: 1.18, dip: 0.12, belly: 0.03, t: 0.05, mat: 'primary' });
        lame(b, 0.32 * k, 0.25 * k, -0.6, -1.2 * p.length, { arc: 262, squash: 1.16, dip: 0.12, t: 0.05, mat: 'secondary' });
        lame(b, 0.25 * k, 0.24 * k, -1.08 * p.length, -low + 0.08, { arc: 280, squash: 1.16, dip: 0.08, t: 0.05, mat: 'primary' });
        if (p.lit) strip(b, [0.03, 0.3], { at: [0.355 * k, -0.48, 0], rot: [0, 90, 0] });
        if (p.jets) nozzle(b, 0.12, 0.2, { at: [0, -0.62, -0.38 * k], rot: [-38, 0, 0], flame: 1.4, seg: 10 });
      },
      foot: () => shoe(b, k * 1.05, { point: true, mat: 'primary', alt: 'secondary', edge: 'gold' }),
    });
  },
});
