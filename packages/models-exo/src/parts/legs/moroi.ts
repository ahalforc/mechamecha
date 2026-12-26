import { definePart, nozzle, range, toggle } from '#engine';
import { sweep } from '../_shapes.ts';
import { shinHose, shoe, thighHose } from './_hose.ts';
import { legRig } from './_rig.ts';

export const moroiLeg = definePart({
  id: 'leg.moroi', kind: 'leg', name: 'STALKER', blurb: 'Quiet for something with this many edges. It lands on its toes and thinks about it.',
  tags: ['moroi'], stats: { mass: 2, armor: 6, mobility: 20, thrust: 8 },
  params: { length: range('Length', 0.9, 1.3, 1.05), bulk: range('Bulk', 0.75, 1.25, 0.95), ribs: range('Ribs', 2, 7, 5, 1), spur: range('Spurs', 0, 1.8, 0.8), jets: toggle('Calf thruster', true) },
  build(b, p) {
    const up = 1.95 * p.length, low = 2 * p.length, k = p.bulk;
    const rib = (y: number, r: number, i: number, back: number) => sweep(b, [[-r * 0.7, y - 0.12, r * 0.86, 0.01], [0, y - 0.06, r * 1.22, 0.035, 0.06], [r * 0.98, y, r * 0.6, 0.045, 0.08], [r * 1.14, y + 0.06, -r * 0.4, 0.042, 0.075], [r * 0.6, y + 0.12 + back * 0.12, -r * (1.12 + back), 0.008]], { mat: i % 2 ? 'secondary' : 'primary', seg: 7, steps: 4, up: [0, 1, 0] });
    legRig(b, {
      up, low, spread: 4, turnout: 6, ankle: { min: -40, rest: -8 },
      thigh: () => {
        thighHose(b, up, k);
        for (let i = 0; i < p.ribs; i++) { const t = i / p.ribs; rib(-0.28 - t * (up - 0.5), (0.35 - t * 0.12) * k, i, 0); }
        b.prism([[-0.14, -0.1], [0.16, -0.14], [0.14, -0.7], [0.02, -up + 0.3], [-0.12, -0.7]], 0.07, { axis: 'x', at: [0.36 * k, 0, 0], rot: [0, 0, -4], mat: 'steel', bevel: 0.025, panel: 0 });
      },
      shin: () => {
        shinHose(b, low, k);
        b.prism([[0.1, 0.3], [0.3, 0.14], [0.34, -0.08], [0.2, -0.36], [0.02, -0.2], [-0.02, 0.16]], 0.28 * k, { axis: 'x', mat: 'primary', bevel: 0.08, panel: 0 });
        b.prism([[0.18, -0.1], [0.36, -0.4], [0.3, -1.1], [0.17, -low + 0.12], [0.1, -1.0], [0.12, -0.4]], 0.16 * k, { axis: 'x', mat: 'steel', bevel: 0.05, panel: 0 });
        for (let i = 0; i < p.ribs; i++) { const t = i / p.ribs; rib(-0.36 - t * (low - 0.6), (0.27 - t * 0.12) * k, i, 0.2 + p.spur * 0.5 * (1 - t)); }
        if (p.jets) nozzle(b, 0.095, 0.18, { at: [0, -0.7, -0.36 * k], rot: [-36, 0, 0], flame: 1.2, seg: 10 });
      },
      foot: () => shoe(b, k * 0.94, { point: true, lift: 0.16, mat: 'primary', alt: 'secondary' }),
    });
  },
});
