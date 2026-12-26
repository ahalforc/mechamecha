import { definePart, range, strip, toggle } from '#engine';
import { lame } from '../_armour.ts';
import { shell } from '../_shapes.ts';
import { hand } from './_hand.ts';
import { armRig } from './_rig.ts';
import { lowerSleeve, upperSleeve } from './_sleeve.ts';

export const gryphonArm = definePart({
  id: 'arm.gryphon', kind: 'arm', name: 'FALCONER', blurb: 'Leather, marble and three buckles. The scratches came with it.',
  tags: ['gryphon'], stats: { mass: 1, armor: 7, mobility: 4 },
  params: { length: range('Length', 0.9, 1.25, 1), bulk: range('Bulk', 0.8, 1.35, 1), feathers: range('Feathers', 0, 5, 4, 1), straps: toggle('Straps', true), lit: toggle('Lit seams', true) },
  build(b, p) {
    const up = 1.32 * p.length, low = 1.28 * p.length, k = p.bulk;
    armRig(b, {
      up, spread: 13, elbow: -18, pauldron: 'pauldron.gryphon',
      shoulder: () => { b.sphere(0.27 * k, { mat: 'joint', panel: 0 }); },
      upper: () => {
        upperSleeve(b, up, k);
        lame(b, 0.24 * k, 0.25 * k, -0.2, -0.8 * p.length, { arc: 230, turn: 80, belly: 0.03, t: 0.05, mat: 'primary' });
        if (p.straps) for (const y of [-0.42, -0.66]) { b.torus(0.265 * k, 0.03, { at: [0, y, 0], band: [0.025, 0.05], mat: 'tertiary', seg: 18, panel: 0 }); b.box([0.05, 0.11, 0.1], { at: [0.2 * k, y, 0.2 * k], rot: [0, 45, 0], mat: 'gold', bevel: 0.015, panel: 0 }); }
      },
      fore: () => {
        lowerSleeve(b, low, k);
        b.cyl(0.19 * k, 0.4 * k, { axis: 'x', mat: 'white', seg: 14, bevel: 0.06, panel: 0 });
        b.cyl(0.09, 0.44 * k, { axis: 'x', mat: 'gold', seg: 8, bevel: 0.03, panel: 0 });
        lame(b, 0.27 * k, 0.2 * k, -0.2, -low + 0.1, { arc: 270, turn: 76, belly: 0.05, t: 0.05, mat: 'white' });
        shell(b, 0.295 * k, 0.225 * k, -0.34, -low + 0.26, { arc: 90, turn: 90, belly: 0.05, t: 0.05, dip: 0.12, mat: 'primary', panel: 0 });
        // Short feathers stand off the back of the forearm.
        for (let i = 0; i < p.feathers; i++) b.group({ at: [0.2 * k, -0.3 - i * 0.15, -0.16 * k], rot: [-150 + i * 5, -24, 0] }, () => b.group({ rot: [0, 90, 0] }, () => b.blade([[0, -0.05, 0.05, 0.04], [0.2, -0.07, 0.07, 0.05], [0.52 - i * 0.06, 0.02, 0.05, 0.008]], { mat: i % 2 ? 'gold' : 'white', panel: 0 })));
        if (p.lit) strip(b, [0.026, 0.36], { at: [0.335 * k, -0.6, 0], rot: [0, 90, -3] });
        b.group({ at: [0, -low, 0] }, () => hand(b, { size: 0.82, plate: 'white' }));
      },
    });
  },
});
