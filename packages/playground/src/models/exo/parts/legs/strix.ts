import { choice, definePart, nozzle, range, squircle, strip, toggle } from '#engine';
import { sweep } from '../_shapes.ts';
import { shinHose, shoe, thighHose } from './_hose.ts';
import { legRig } from './_rig.ts';

export const strixLeg = definePart({
  id: 'leg.strix', kind: 'leg', name: 'TENDON', blurb: 'All spring. Standing still in them takes practice and is not recommended.',
  tags: ['strix'], stats: { mass: 1, armor: 4, mobility: 26, thrust: 10 },
  params: { length: range('Length', 0.9, 1.35, 1.08), bulk: range('Bulk', 0.75, 1.25, 0.92), spur: range('Heel spur', 0, 1.8, 1), foot: choice('Foot', ['heel', 'split'], 'heel'), lights: range('Pin lights', 0, 4, 3, 1), jets: toggle('Calf thruster', true) },
  build(b, p) {
    const up = 1.95 * p.length, low = 2 * p.length, k = p.bulk, soft = squircle(2.1, 18);
    legRig(b, {
      up, low, spread: 3, turnout: 4, ankle: { min: -40, rest: -8 },
      thigh: () => {
        thighHose(b, up, k, { mat: 'frame' });
        b.loft([[0.1, -0.5], [0.42, -0.34], [0.5, 0.04], [0.38, 0.38], [0.04, 0.5], [-0.34, 0.42], [-0.42, 0.18], [-0.08, 0.1], [0.08, -0.16]], [[-0.1, 0.56 * k, 0.66 * k, 0.05, 0.03], [-0.5, 0.76 * k, 0.88 * k, 0.05, 0.04], [-1.1, 0.62 * k, 0.72 * k, 0.03, 0.04], [-up + 0.24, 0.38 * k, 0.46 * k, 0.01, 0.03]], { mat: 'primary', crease: 46, panel: 0 });
        sweep(b, [[0.3 * k, -0.24, 0.24 * k, 0.01], [0.41 * k, -0.7, 0.06, 0.024], [0.3 * k, -1.24, 0.16 * k, 0.02], [0.2 * k, -up + 0.3, 0.18 * k, 0.005]], { mat: 'hazard', seg: 5, steps: 4 });
      },
      shin: () => {
        shinHose(b, low, k, { mat: 'frame' });
        b.loft(soft, [[-0.3, 0.16 * k, 0.12 * k, 0, 0.2 * k], [-0.06, 0.32 * k, 0.24 * k, 0, 0.17 * k], [0.16, 0.28 * k, 0.2 * k, 0, 0.14 * k], [0.32, 0.1 * k, 0.08 * k, 0, 0.1 * k]], { mat: 'white', crease: 60, panel: 0 });
        b.loft(soft, [[-0.16, 0.26 * k, 0.32 * k, 0, 0.04], [-0.54, 0.48 * k, 0.6 * k, 0, -0.02], [-1.1 * p.length, 0.34 * k, 0.42 * k, 0, 0], [-low + 0.14, 0.24 * k, 0.28 * k, 0, 0.01]], { mat: 'primary', crease: 62, panel: 0 });
        if (p.spur > 0.05) sweep(b, [[0, -1.3 * p.length, -0.14, 0.03, 0.05], [0, -0.86, -0.3 * k, 0.05, 0.08], [0, -0.44, -0.4 * k, 0.04, 0.08], [0, -0.1 + 0.3 * p.spur, -0.44 * k - 0.24 * p.spur, 0.005]], { mat: 'secondary', seg: 7, steps: 4, up: [0, 0, 1] });
        for (let i = 0; i < p.lights; i++) strip(b, [0.045, 0.05], { at: [0.245 * k - i * 0.012, -0.5 - i * 0.12, 0.08], rot: [0, 74, 0] });
        if (p.jets) b.mirror(() => nozzle(b, 0.07, 0.16, { at: [0.12, -0.78, -0.3 * k], rot: [-34, 10, 0], flame: 1.1, seg: 8 }));
      },
      foot: () => {
        if (p.foot === 'heel') shoe(b, k * 0.9, { lift: 0.2, toe: 0.66, point: true, mat: 'primary', alt: 'white' });
        else {
          b.cyl(0.12 * k, 0.28 * k, { axis: 'x', mat: 'joint', seg: 12, bevel: 0.03, panel: 0 });
          for (const s of [-1, 1]) b.prism([[-0.1, 0.08], [0.12, 0.08], [0.44, -0.2], [0.82, -0.38], [0.8, -0.42], [0.36, -0.42], [0.1, -0.2], [-0.08, -0.1]], 0.13 * k, { axis: 'x', at: [s * 0.09 * k, 0, 0], rot: [0, s * 6, 0], mat: 'primary', bevel: 0.04, panel: 0 });
          b.prism([[-0.06, 0], [-0.2, -0.02], [-0.3, -0.42], [-0.22, -0.42], [-0.04, -0.14]], 0.1 * k, { axis: 'x', mat: 'white', bevel: 0.02, panel: 0 });
        }
      },
    });
  },
});
