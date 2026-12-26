import { definePart, range, toggle } from '#engine';
import { sweep } from '../_shapes.ts';
import { hand } from './_hand.ts';
import { armRig } from './_rig.ts';
import { lowerSleeve, upperSleeve } from './_sleeve.ts';

export const moroiArm = definePart({
  id: 'arm.moroi', kind: 'arm', name: 'LONG REACH', blurb: 'Ribbed down to the fingertips. The fingertips are the part people remember.',
  tags: ['moroi'], stats: { mass: 1, armor: 5, mobility: 7, strength: 2 },
  params: { length: range('Length', 0.9, 1.3, 1.05), bulk: range('Bulk', 0.75, 1.3, 0.96), ribs: range('Ribs', 2, 7, 5, 1), hook: range('Rib flare', 0, 1.6, 0.7), claws: toggle('Claws', true) },
  build(b, p) {
    const up = 1.32 * p.length, low = 1.28 * p.length, k = p.bulk, h = p.hook;
    const rib = (y: number, r: number, i: number, back: number) => sweep(b, [[r * 0.2, y + 0.08, r * 1.08, 0.015], [r * 0.95, y + 0.05, r * 0.72, 0.035, 0.055], [r * 1.24, y, -0.02, 0.04, 0.07], [r * 0.86, y - 0.03, -r * 0.9, 0.034, 0.05], [r * 0.3, y - 0.02 + 0.1 * back, -r * (1.3 + 0.6 * back), 0.006]], { mat: i % 2 ? 'secondary' : 'primary', seg: 7, steps: 3, up: [0, 1, 0] });
    armRig(b, {
      up, spread: 11, elbow: -20, pauldron: 'pauldron.moroi',
      shoulder: () => { b.sphere(0.26 * k, { mat: 'joint', panel: 0 }); },
      upper: () => {
        upperSleeve(b, up, k, { ribs: 3 });
        for (let i = 0; i < p.ribs - 1; i++) rib(-0.26 - (i / p.ribs) * (up - 0.36), 0.22 * k, i, h * 0.4);
        b.prism([[-0.12, -0.1], [0.14, -0.1], [0.12, -0.7], [0, -up + 0.2], [-0.1, -0.7]], 0.06, { axis: 'x', at: [0.21 * k, 0, 0], mat: 'steel', bevel: 0.02, panel: 0 });
      },
      fore: () => {
        lowerSleeve(b, low, k);
        b.prism([[0.14, 0.16], [-0.12, 0.2], [-0.24, 0.04], [-0.14, -0.2], [0.1, -0.16]], 0.38 * k, { axis: 'x', mat: 'primary', bevel: 0.07, panel: 0 });
        for (let i = 0; i < p.ribs; i++) { const t = i / p.ribs; rib(-0.24 - t * (low - 0.34), (0.23 - t * 0.07) * k, i, h * (1 - t * 0.6)); }
        b.group({ at: [0, -low, 0] }, () => hand(b, { size: 0.84, claw: p.claws, plate: 'secondary' }));
      },
    });
  },
});
