import { definePart, hose, range, squircle, strip } from '#engine';
import { shell, sweep } from '../_shapes.ts';
import { hand } from './_hand.ts';
import { armRig } from './_rig.ts';
import { lowerSleeve, upperSleeve } from './_sleeve.ts';

export const strixArm = definePart({
  id: 'arm.strix', kind: 'arm', name: 'SINEW', blurb: 'Tendon, resin, and a light that comes on when it is thinking of doing something.',
  tags: ['strix'], stats: { mass: 1, armor: 3, mobility: 9 },
  params: { length: range('Length', 0.9, 1.35, 1.06), bulk: range('Bulk', 0.75, 1.3, 0.92), fin: range('Forearm fin', 0, 2, 1), cables: range('Cables', 0, 3, 2, 1), lights: range('Pin lights', 0, 4, 3, 1) },
  build(b, p) {
    const up = 1.32 * p.length, low = 1.28 * p.length, k = p.bulk, soft = squircle(2.2, 14);
    armRig(b, {
      up, spread: 10, elbow: -20, pauldron: 'pauldron.strix',
      shoulder: () => { b.loft(soft, [[-0.28, 0.42 * k, 0.46 * k, 0.06, 0], [0.02, 0.54 * k, 0.6 * k, 0.03, 0], [0.22, 0.4 * k, 0.44 * k, 0, 0], [0.3, 0.16 * k, 0.2 * k]], { mat: 'primary', crease: 60, panel: 0 }); },
      upper: () => {
        upperSleeve(b, up, k, { mat: 'frame', ribs: 4 });
        shell(b, 0.2 * k, 0.21 * k, -0.34, -up + 0.34, { arc: 150, turn: 80, belly: 0.05, dip: 0.2, t: 0.045, mat: 'white', panel: 0 });
        for (let i = 0; i < p.cables; i++) hose(b, [0.1 - i * 0.1, -0.2, -0.17 * k], [0.08 - i * 0.08, -up + 0.06, -0.13 * k], [0.02, 0, -0.1], 0.026, i % 2 ? 'joint' : 'dark');
      },
      fore: () => {
        lowerSleeve(b, low, k, { mat: 'frame' });
        // The whole forearm is one drop-shaped shell that ends in a spur behind the elbow.
        b.loft(squircle(2, 16), [[0.02, 0.18 * k, 0.22 * k, 0.05, -0.1], [-0.2, 0.42 * k, 0.48 * k, 0.03, -0.03], [-0.5, 0.42 * k, 0.48 * k, 0.03, 0], [-low + 0.12, 0.24 * k, 0.26 * k, 0.01, 0]], { mat: 'primary', crease: 64, panel: 0 });
        if (p.fin > 0.05) sweep(b, [[0.16 * k, -0.8, -0.12, 0.02, 0.04], [0.18 * k, -0.44, -0.2, 0.03, 0.09], [0.16 * k, 0.0, -0.26, 0.026, 0.09], [0.12 * k, 0.16 + 0.44 * p.fin, -0.3 - 0.16 * p.fin, 0.004]], { mat: 'secondary', seg: 6, steps: 4, up: [0, 0, 1] });
        sweep(b, [[0.1, -0.12, 0.24 * k, 0.01], [0.2 * k, -0.44, 0.2 * k, 0.02], [0.12, -0.96, 0.12, 0.006]], { mat: 'hazard', seg: 5, steps: 3 });
        for (let i = 0; i < p.lights; i++) strip(b, [0.045, 0.045], { at: [0.23 * k - i * 0.006, -0.36 - i * 0.11, 0.05], rot: [0, 80, 0] });
        b.torus(0.12 * k, 0.03, { at: [0, -low + 0.08, 0], mat: 'white', seg: 14, tube: 5, panel: 0 });
        b.group({ at: [0, -low, 0] }, () => hand(b, { size: 0.82, plate: 'white' }));
      },
    });
  },
});
