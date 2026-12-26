import { choice, definePart, range, squircle, strip, toggle } from '#engine';
import { ringJoint } from '../arms/wraith.ts';
import { legRig } from './_rig.ts';

export const wraithLeg = definePart({
  id: 'leg.wraith',
  kind: 'leg',
  name: 'WRAITH',
  blurb: 'Sprinter’s leg. The heel is a spring and the knee is a bearing with a light in it.',
  tags: ['wraith'],
  stats: { mass: 3, armor: 6, mobility: 28 },
  params: {
    length: range('Length', 0.85, 1.35, 1.04),
    bulk: range('Bulk', 0.7, 1.4, 1),
    shells: range('Shell cover', 0.6, 1.2, 1),
    foot: choice('Foot', ['heel', 'blade'], 'heel'),
    lit: toggle('Lit rings', true),
  },
  build(b, p) {
    const up = 2.05 * p.length, low = 2.2 * p.length, k = p.bulk, c = p.shells, soft = squircle(2.3, 18);
    legRig(b, {
      up, low, spread: 3, turnout: 4, ankle: { min: -30, max: 60, rest: -8 },
      thigh: () => {
        b.sphere(0.28 * k, { mat: 'joint', panel: 0 });
        b.loft(soft, [[0.0, 0.5 * k, 0.56 * k, 0.02, 0], [-0.5, 0.64 * k, 0.76 * k, 0.03, 0.02], [-1.2, 0.5 * k, 0.6 * k, 0.01, 0.02], [-up + 0.16, 0.32 * k, 0.38 * k]], { mat: 'dark', crease: 60, panel: 0 });
        // Long shell over the front and outside, cut away on the inner thigh.
        const n = Math.min(0.97, 0.9 * c);
        b.loft([[0.12, -0.5], [0.42, -0.34], [0.5, 0.04], [0.38, 0.36], [0.06, 0.5], [-0.34, 0.4], [-0.44, 0.16], [-0.1, 0.1], [0.1, -0.16]], [[-0.12, 0.6 * k, 0.72 * k, 0.05, 0.03], [-0.52, 0.8 * k, 0.94 * k, 0.05, 0.04], [-1.16, 0.66 * k, 0.78 * k, 0.03, 0.04], [-up * n + 0.12, 0.42 * k, 0.52 * k, 0.01, 0.03]], { mat: 'primary', crease: 40, panel: 0.9 });
        strip(b, [0.028, 0.6], { at: [0.375 * k, -1.12, 0.06 * k], rot: [0, 88, -5] });
        b.prism([[-0.28 * k, -0.5], [-0.4 * k, -0.7], [-0.32 * k, -1.24], [-0.2 * k, -1.5]], 0.2 * k, { axis: 'x', mat: 'frame', bevel: 0.05, panel: 0 });
      },
      shin: () => {
        ringJoint(b, 0.28 * k, 0.42 * k, p.lit);
        b.prism([[0.18 * k, 0.28], [0.34 * k, 0.1], [0.34 * k, -0.2], [0.18 * k, -0.34]], 0.28 * k, { axis: 'x', mat: 'white', bevel: 0.05, panel: 0 });
        b.socket('knee', { at: [0, 0, 0.36 * k], accepts: 'knee', label: 'Knee mount' });
        b.loft(soft, [[-0.1, 0.32 * k, 0.36 * k], [-0.6, 0.38 * k, 0.5 * k, 0, -0.05], [-1.3, 0.26 * k, 0.34 * k, 0, -0.03], [-low + 0.04, 0.18 * k, 0.22 * k]], { mat: 'dark', crease: 60, panel: 0 });
        b.loft([[-0.3, 0.1], [-0.48, 0.2], [-0.3, 0.44], [0, 0.5], [0.3, 0.44], [0.48, 0.2], [0.3, 0.1], [0, 0.24]], [[-0.3, 0.46 * k, 0.7 * k, 0, 0], [-0.7, 0.5 * k, 0.72 * k, 0, 0], [-0.3 - (low - 0.5) * Math.min(1, c * 0.94), 0.32 * k, 0.46 * k, 0, 0.01]], { mat: 'primary', crease: 36, panel: 0.8 });
        b.loft(soft, [[-0.36, 0.36 * k, 0.3 * k, 0, -0.2 * k], [-0.76, 0.44 * k, 0.36 * k, 0, -0.26 * k], [-1.3 * c, 0.24 * k, 0.2 * k, 0, -0.17 * k]], { mat: 'primary', crease: 56, panel: 0.6 });
        b.tube([[0, -1.1, -0.2 * k], [0, -1.6 * p.length, -0.19 * k], [0, -low + 0.02, -0.14 * k]], 0.04, { mat: 'steel', seg: 6, panel: 0 });
        b.socket('calf', { at: [0, -0.8, -0.42 * k], accepts: 'calf', label: 'Calf mount' });
      },
      foot: () => {
        ringJoint(b, 0.16 * k, 0.28 * k, false);
        if (p.foot === 'heel') {
          // Arched sole on two points: toe pad and heel.
          b.prism([[-0.14, 0.06], [0.14, 0.12], [0.46, -0.16], [0.78, -0.34], [0.8, -0.42], [0.42, -0.4], [0.12, -0.2], [-0.12, -0.12]], 0.27 * k, { axis: 'x', mat: 'primary', bevel: 0.06, panel: 0 });
          b.prism([[0.34, -0.3], [0.82, -0.36], [0.84, -0.44], [0.34, -0.44]], 0.31 * k, { axis: 'x', mat: 'dark', bevel: 0.02, panel: 0 });
          b.prism([[-0.12, 0.02], [-0.24, 0.0], [-0.2, -0.44], [-0.12, -0.44], [-0.06, -0.12]], 0.14 * k, { axis: 'x', mat: 'joint', bevel: 0.02, panel: 0 });
        } else {
          b.tube([[0, 0, -0.04], [0, -0.16, -0.22], [0, -0.38, -0.02], [0, -0.42, 0.36], [0, -0.34, 0.66]], 0.07 * k, { mat: 'steel', seg: 8, panel: 0 });
          b.prism([[-0.02, 0.12], [0.16, 0.06], [0.3, -0.2], [0.14, -0.24], [-0.06, -0.08]], 0.22 * k, { axis: 'x', mat: 'primary', bevel: 0.05, panel: 0 });
        }
      },
    });
  },
});
