import { definePart, range, strip, toggle } from '#engine';
import { lame } from '../_armour.ts';
import { shell } from '../_shapes.ts';
import { hand } from './_hand.ts';
import { armRig } from './_rig.ts';
import { lowerSleeve, upperSleeve } from './_sleeve.ts';

export const wardenArm = definePart({
  id: 'arm.warden', kind: 'arm', name: 'BLACK GAUNTLET', blurb: 'Every plate ends in a point, and every point faces somebody else.',
  tags: ['warden'], stats: { mass: 2, armor: 10, strength: 4 },
  params: { length: range('Length', 0.9, 1.25, 1), bulk: range('Bulk', 0.8, 1.45, 1.12), spikes: range('Elbow spike', 0, 1.8, 1), claws: toggle('Claws', true), runes: toggle('Lit seams', true) },
  build(b, p) {
    const up = 1.32 * p.length, low = 1.28 * p.length, k = p.bulk;
    armRig(b, {
      up, spread: 15, elbow: -18, pauldron: 'pauldron.warden',
      shoulder: () => { b.sphere(0.28 * k, { mat: 'joint', panel: 0 }); },
      upper: () => {
        upperSleeve(b, up, k);
        for (let i = 0; i < 3; i++) lame(b, (0.25 + i * 0.006) * k, (0.29 + i * 0.004) * k, -0.14 - i * 0.26, -0.44 - i * 0.26, { arc: 250, turn: 80, dip: 0.08, t: 0.05, rim: 0.045, mat: i % 2 ? 'secondary' : 'primary' });
      },
      fore: () => {
        lowerSleeve(b, low, k);
        b.cyl(0.2 * k, 0.4 * k, { axis: 'x', mat: 'secondary', seg: 14, bevel: 0.05, panel: 0 });
        if (p.spikes > 0.05) { const s = p.spikes; b.prism([[0.1, 0.12], [-0.12, 0.26], [-0.34 - 0.34 * s, 0.3 + 0.24 * s], [-0.28, 0.0], [-0.12, -0.18], [0.12, -0.14]], 0.12, { axis: 'x', at: [0.16 * k, 0, -0.02], rot: [0, 8, 0], mat: 'primary', bevel: 0.04, panel: 0 }); b.prism([[0.06, 0.04], [-0.14, 0.12], [-0.3, 0.14], [-0.16, -0.06], [0.04, -0.08]], 0.18, { axis: 'x', at: [0.16 * k, 0, -0.02], rot: [0, 8, 0], mat: 'gold', bevel: 0.02, panel: 0 }); }
        // Lames climb the forearm from the wrist and get wider.
        for (let i = 3; i >= 0; i--) { const y = -0.18 - i * 0.24 * p.length; lame(b, (0.31 - i * 0.018) * k, (0.27 - i * 0.014) * k, y, y - 0.3 * p.length, { arc: 236, turn: 72, dip: 0.1, t: 0.05, rim: 0.045, mat: i % 2 ? 'secondary' : 'primary' }); }
        shell(b, 0.2 * k, 0.26 * k, -low + 0.24, -low - 0.04, { arc: 330, turn: 80, t: 0.05, mat: 'gold', panel: 0 });
        if (p.runes) strip(b, [0.028, 0.3], { at: [0.315 * k, -0.44, 0.02], rot: [0, 90, 0] });
        b.group({ at: [0, -low, 0] }, () => hand(b, { size: 0.86, claw: p.claws, plate: 'primary' }));
      },
    });
  },
});
