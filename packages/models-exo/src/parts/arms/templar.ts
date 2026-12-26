import { definePart, range, strip, toggle } from '#engine';
import { lame } from '../_armour.ts';
import { shell } from '../_shapes.ts';
import { hand } from './_hand.ts';
import { armRig } from './_rig.ts';
import { lowerSleeve, upperSleeve } from './_sleeve.ts';

export const templarArm = definePart({
  id: 'arm.templar', kind: 'arm', name: 'VAMBRACE', blurb: 'Pipes of plate with a round wing at the elbow, there to catch whatever slides down.',
  tags: ['templar'], stats: { mass: 2, armor: 9, mobility: 2 },
  params: { length: range('Length', 0.9, 1.25, 1), bulk: range('Bulk', 0.8, 1.4, 1.06), couter: range('Elbow wing', 0, 1.6, 1), lit: toggle('Lit seams', true) },
  build(b, p) {
    const up = 1.32 * p.length, low = 1.28 * p.length, k = p.bulk;
    armRig(b, {
      up, spread: 13, elbow: -16, pauldron: 'pauldron.templar',
      shoulder: () => { b.sphere(0.28 * k, { mat: 'joint', panel: 0 }); },
      upper: () => {
        upperSleeve(b, up, k);
        for (let i = 0; i < 3; i++) shell(b, (0.27 - i * 0.012) * k, (0.275 - i * 0.012) * k, -0.18 - i * 0.24, -0.46 - i * 0.24, { arc: 300, turn: 80, t: 0.05, mat: i % 2 ? 'steel' : 'primary', panel: 0 });
      },
      fore: () => {
        lowerSleeve(b, low, k);
        // Couter: a dished disc outside the joint, with a boss.
        b.cyl(0.21 * k, 0.42 * k, { axis: 'x', mat: 'primary', seg: 16, bevel: 0.05, panel: 0 });
        if (p.couter > 0.05) { b.cyl(0.27 * p.couter * k, 0.05, { axis: 'x', at: [0.25 * k, 0, -0.05], mat: 'steel', seg: 18, bevel: 0.02, panel: 0 }); b.torus(0.26 * p.couter * k, 0.022, { axis: 'x', at: [0.25 * k, 0, -0.05], mat: 'gold', seg: 20, tube: 4, panel: 0 }); }
        b.cyl(0.08, 0.1, { axis: 'x', at: [0.28 * k, 0, -0.05], mat: 'gold', seg: 8, bevel: 0.03, panel: 0 });
        lame(b, 0.25 * k, 0.22 * k, -0.2, -0.86 * p.length, { arc: 320, turn: 80, belly: 0.05, t: 0.05, mat: 'primary' });
        // Gauntlet cuff, flared toward the hand.
        lame(b, 0.2 * k, 0.29 * k, -0.76 * p.length, -low - 0.02, { arc: 330, turn: 80, t: 0.05, mat: 'secondary', edge: 'gold' });
        if (p.lit) strip(b, [0.03, 0.34], { at: [0.29 * k, -0.52, 0], rot: [0, 90, 0] });
        b.group({ at: [0, -low, 0] }, () => hand(b, { size: 0.84, block: true, plate: 'primary' }));
      },
    });
  },
});
