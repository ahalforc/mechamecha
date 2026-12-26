import { definePart, range, strip, toggle } from '#engine';
import { lame } from '../_armour.ts';
import { sweep } from '../_shapes.ts';
import { hand } from './_hand.ts';
import { armRig } from './_rig.ts';
import { lowerSleeve, upperSleeve } from './_sleeve.ts';

export const archonArm = definePart({
  id: 'arm.archon', kind: 'arm', name: 'BENEDICTION', blurb: 'Slender, gilded and very steady. The gesture it is best at means two different things.',
  tags: ['archon'], stats: { mass: 1, armor: 5, mobility: 6, sensors: 1 },
  params: { length: range('Length', 0.9, 1.3, 1.03), bulk: range('Bulk', 0.75, 1.3, 0.94), wing: range('Elbow wing', 0, 1.8, 1), vines: range('Vines', 0, 3, 2, 1), lit: toggle('Lit seams', true) },
  build(b, p) {
    const up = 1.32 * p.length, low = 1.28 * p.length, k = p.bulk;
    armRig(b, {
      up, spread: 12, elbow: -20, pauldron: 'pauldron.archon',
      shoulder: () => { b.sphere(0.26 * k, { mat: 'gold', panel: 0 }); },
      upper: () => {
        upperSleeve(b, up, k, { rib: 'gold' });
        lame(b, 0.21 * k, 0.24 * k, -0.18, -0.74 * p.length, { arc: 260, turn: 84, belly: 0.04, dip: 0.12, t: 0.045, mat: 'white' });
      },
      fore: () => {
        lowerSleeve(b, low, k);
        b.sphere(0.2 * k, { mat: 'white', seg: 12, rows: 7, panel: 0 });
        if (p.wing > 0.05) for (let i = 0; i < 3; i++) { const s = p.wing * (1 - i * 0.24); b.prism([[0.02, 0.06 - i * 0.1], [-0.2 - 0.2 * s, 0.14 + 0.24 * s - i * 0.13], [-0.24 - 0.34 * s, 0.34 * s - i * 0.16], [-0.14, -0.1 - i * 0.1]], 0.045, { axis: 'x', at: [(0.2 + i * 0.015) * k, 0, 0], rot: [0, 12, 0], mat: i % 2 ? 'gold' : 'white', bevel: 0.015, panel: 0 }); }
        lame(b, 0.26 * k, 0.19 * k, -0.16, -low + 0.16, { arc: 300, turn: 80, belly: 0.05, t: 0.045, mat: 'primary' });
        for (let i = 0; i < p.vines; i++) { const r = 0.29 * k, a = 0.5 + i * 1.1, q = (d: number, s: number) => [Math.sin(a + d) * s, Math.cos(a + d) * s] as const, [x0, z0] = q(-0.3, r), [x1, z1] = q(0.4, r * 1.04), [x2, z2] = q(-0.1, r * 0.9), [x3, z3] = q(0.3, r * 0.76); sweep(b, [[x0, -0.24, z0, 0.01], [x1, -0.46, z1, 0.024], [x2, -0.72, z2, 0.022], [x3, -0.98, z3, 0.006]], { mat: 'gold', seg: 5, steps: 4 }); }
        // Open cuff like the bell of a flower.
        lame(b, 0.17 * k, 0.28 * k, -low + 0.26, -low - 0.04, { arc: 330, turn: 90, dip: -0.1, t: 0.04, mat: 'white' });
        if (p.lit) strip(b, [0.024, 0.3], { at: [0.3 * k, -0.52, 0], rot: [0, 90, 0] });
        b.group({ at: [0, -low, 0] }, () => hand(b, { size: 0.8, plate: 'gold' }));
      },
    });
  },
});
