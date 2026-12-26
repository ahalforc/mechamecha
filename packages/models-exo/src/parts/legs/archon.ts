import { definePart, nozzle, range, strip, toggle } from '#engine';
import { lame } from '../_armour.ts';
import { sweep } from '../_shapes.ts';
import { shinHose, shoe, thighHose } from './_hose.ts';
import { legRig } from './_rig.ts';

export const archonLeg = definePart({
  id: 'leg.archon', kind: 'leg', name: 'PILGRIM', blurb: 'Made for not touching the ground. The soles are still the colour they were painted.',
  tags: ['archon'], stats: { mass: 2, armor: 6, mobility: 19, thrust: 14 },
  params: { length: range('Length', 0.9, 1.3, 1.06), bulk: range('Bulk', 0.75, 1.25, 0.94), wing: range('Knee wing', 0, 1.8, 1), heel: range('Heel', 0, 0.34, 0.2), vines: toggle('Vines', true), jets: toggle('Calf thruster', true) },
  build(b, p) {
    const up = 1.95 * p.length, low = 2 * p.length, k = p.bulk;
    legRig(b, {
      up, low, spread: 4, turnout: 5, ankle: { min: -40, rest: -8 },
      thigh: () => {
        thighHose(b, up, k);
        lame(b, 0.36 * k, 0.4 * k, -0.18, -0.72, { arc: 210, turn: 40, squash: 1.1, belly: 0.04, dip: 0.16, t: 0.05, mat: 'white' });
        lame(b, 0.37 * k, 0.27 * k, -0.6, -up + 0.28, { arc: 220, turn: 26, squash: 1.1, belly: 0.03, dip: 0.12, t: 0.05, mat: 'primary' });
      },
      shin: () => {
        shinHose(b, low, k);
        b.prism([[0.08, 0.34], [0.28, 0.18], [0.34, 0], [0.24, -0.3], [0.04, -0.2], [0, 0.18]], 0.28 * k, { axis: 'x', mat: 'gold', bevel: 0.08, panel: 0 });
        if (p.wing > 0.05) for (let i = 0; i < 3; i++) { const s = p.wing * (1 - i * 0.24); b.prism([[0.1, 0.04 - i * 0.09], [-0.1, 0.18 + 0.2 * s - i * 0.12], [-0.22 - 0.3 * s, 0.24 * s + 0.12 - i * 0.16], [-0.1, -0.1 - i * 0.09]], 0.045, { axis: 'x', at: [(0.22 + i * 0.015) * k, 0, 0.04], rot: [0, 10, 0], mat: i % 2 ? 'gold' : 'white', bevel: 0.015, panel: 0 }); }
        lame(b, 0.27 * k, 0.17 * k, -0.18, -low + 0.12, { arc: 300, squash: 1.18, belly: 0.07, t: 0.045, peak: 0.12, mat: 'primary' });
        if (p.vines) b.mirror(() => sweep(b, [[0.04, -0.36, 0.42 * k, 0.012], [0.2 * k, -0.66, 0.36 * k, 0.026], [0.05, -1.0, 0.36 * k, 0.024], [0.14 * k, -1.34, 0.24 * k, 0.006]], { mat: 'gold', seg: 5, steps: 4 }));
        strip(b, [0.024, 0.44], { at: [0.315 * k, -0.7, -0.02], rot: [0, 90, -4] });
        if (p.jets) nozzle(b, 0.095, 0.18, { at: [0, -0.66, -0.36 * k], rot: [-36, 0, 0], flame: 1.3, seg: 10 });
      },
      foot: () => shoe(b, k * 0.92, { lift: p.heel, toe: 0.68, point: true, mat: 'white', alt: 'primary', edge: 'gold' }),
    });
  },
});
