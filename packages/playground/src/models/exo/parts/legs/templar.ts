import { definePart, nozzle, range, strip, toggle } from '#engine';
import { lame } from '../_armour.ts';
import { shell } from '../_shapes.ts';
import { shinHose, shoe, thighHose } from './_hose.ts';
import { legRig } from './_rig.ts';

export const templarLeg = definePart({
  id: 'leg.templar', kind: 'leg', name: 'CUISSE', blurb: 'Columns with knees. There is a thruster behind each calf, for the parts of history that horses did.',
  tags: ['templar'], stats: { mass: 3, armor: 10, mobility: 8, thrust: 10 },
  params: { length: range('Length', 0.9, 1.25, 1), bulk: range('Bulk', 0.8, 1.35, 1.05), fan: range('Knee fan', 0, 1.6, 1), jets: toggle('Calf thruster', true), lit: toggle('Lit seams', true) },
  build(b, p) {
    const up = 1.95 * p.length, low = 2 * p.length, k = p.bulk;
    legRig(b, {
      up, low, spread: 5, turnout: 8, ankle: { rest: -8 },
      thigh: () => {
        thighHose(b, up, k);
        lame(b, 0.36 * k, 0.4 * k, -0.24, -0.74, { arc: 230, turn: 40, squash: 1.1, belly: 0.04, t: 0.05, mat: 'secondary', edge: 'steel' });
        lame(b, 0.4 * k, 0.29 * k, -0.62, -up + 0.26, { arc: 236, turn: 30, squash: 1.1, belly: 0.03, t: 0.055, mat: 'primary' });
        b.prism([[0.4 * k, -0.66], [0.47 * k, -0.9], [0.36 * k, -up + 0.3], [0.3 * k, -up + 0.3]], 0.05, { axis: 'x', at: [0.06, 0, 0], mat: 'gold', bevel: 0.015, panel: 0 });
      },
      shin: () => {
        shinHose(b, low, k);
        // Poleyn: a cap with a fan on the outside.
        b.sphere(0.25 * k, { at: [0, 0.02, 0.1], squash: [1, 1.1, 0.9], mat: 'primary', seg: 14, rows: 8, panel: 0 });
        for (const y of [0.17, -0.15]) shell(b, 0.27 * k, 0.27 * k, y + 0.06, y - 0.06, { arc: 170, at: [0, 0, 0.05], t: 0.05, mat: 'gold', panel: 0 });
        if (p.fan > 0.05) b.prism([[0.16, 0], [0.04, 0.2 * p.fan], [-0.2, 0.26 * p.fan], [-0.28, 0], [-0.2, -0.26 * p.fan], [0.04, -0.2 * p.fan]], 0.05, { axis: 'x', at: [0.26 * k, 0, 0.02], rot: [0, 8, 0], mat: 'steel', bevel: 0.02, panel: 0 });
        lame(b, 0.27 * k, 0.2 * k, -0.24, -low + 0.12, { arc: 330, squash: 1.16, belly: 0.06, t: 0.05, at: [0, 0, -0.02], mat: 'primary' });
        b.prism([[0.3 * k, -0.26], [0.42 * k, -0.66], [0.28 * k, -low + 0.2], [0.22 * k, -low + 0.2]], 0.055, { axis: 'x', mat: 'gold', bevel: 0.015, panel: 0 });
        if (p.lit) strip(b, [0.028, 0.5], { at: [0.33 * k, -0.76, 0], rot: [0, 90, -3] });
        if (p.jets) nozzle(b, 0.11, 0.2, { at: [0, -0.62, -0.38 * k], rot: [-38, 0, 0], flame: 1.4, seg: 10 });
      },
      foot: () => shoe(b, k * 1.05, { mat: 'primary', alt: 'steel', edge: 'gold' }),
    });
  },
});
