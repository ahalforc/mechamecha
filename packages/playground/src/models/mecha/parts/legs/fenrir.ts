import { choice, definePart, hub, piston, range, strip, symmetric, toggle, type V2 } from '#engine';
import { legRig } from './_rig.ts';

const THIGH: V2[] = [[-0.36, -0.42], [0.2, -0.5], [0.5, -0.12], [0.44, 0.24], [0.1, 0.5], [-0.32, 0.42], [-0.46, 0]];
const SHIN: V2[] = symmetric([[0.2, -0.5], [0.46, -0.3], [0.5, 0.04], [0.26, 0.36], [0, 0.5]]);

export const fenrirLeg = definePart({
  id: 'leg.fenrir',
  kind: 'leg',
  name: 'FENRISULFR',
  blurb: 'Runner’s thigh over a duelist’s heel. Lands on the point and leaves from it too.',
  tags: ['fenrir'],
  stats: { mass: 6, armor: 13, mobility: 21, thrust: 6 },
  params: {
    length: range('Length', 0.8, 1.35, 1.06),
    bulk: range('Bulk', 0.75, 1.4, 1),
    knee: range('Knee point', 0, 1.8, 1),
    wings: range('Ankle wings', 0, 1.8, 1),
    foot: choice('Foot', ['heel', 'stiletto'], 'heel'),
    seams: toggle('Lit seams', true),
  },
  build(b, p) {
    const up = 2.05 * p.length, low = 2.3 * p.length, k = p.bulk;
    legRig(b, {
      up, low, spread: 6,
      ankle: p.foot === 'stiletto' ? { min: -24, max: 46, rest: 10 } : {},
      thigh: () => {
        b.sphere(0.3 * k, { mat: 'joint', panel: 0 });
        b.loft(THIGH, [[-0.04, 0.6 * k, 0.7 * k, 0.03, 0], [-0.44, 0.96 * k, 1.04 * k, 0.08, 0.03], [-1.0, 0.86 * k, 0.94 * k, 0.05, 0.04], [-up + 0.36, 0.52 * k, 0.6 * k, 0, 0.02], [-up + 0.14, 0.4 * k, 0.46 * k]], { mat: 'primary', bias: -0.5, crease: 34 });
        // Two overlapping cuisses: a broad one outside, a narrow one in front.
        b.group({ at: [0.44 * k, 0, 0.02], rot: [0, 0, 5] }, () => {
          b.prism([[-0.42 * k, -0.12], [0.3 * k, -0.06], [0.54 * k, -0.5], [0.36 * k, -1.2 * p.length], [0.04, -up + 0.3], [-0.24 * k, -1.24 * p.length], [-0.54 * k, -0.6]], 0.15, { axis: 'x', mat: 'primary', bevel: 0.055 });
          b.prism([[-0.24 * k, -0.24], [0.16 * k, -0.2], [0.28 * k, -0.5], [0.0, -0.72], [-0.32 * k, -0.52]], 0.21, { axis: 'x', mat: 'tertiary', bevel: 0.03, panel: 0 });
          if (p.seams) strip(b, [0.035, 0.42], { at: [0.082, -1.1 * p.length, 0.02], rot: [0, 90, 0] });
        });
        b.group({ at: [0.05, 0, 0.44 * k], rot: [4, 14, 0] }, () => b.prism([[-0.2 * k, -0.2], [0.24 * k, -0.16], [0.36 * k, -0.6], [0.2 * k, -1.2 * p.length], [0.02, -up + 0.42], [-0.18 * k, -1.16 * p.length], [-0.28 * k, -0.64]], 0.17, { mat: 'primary', bevel: 0.06, bias: 0.3 }));
      },
      shin: () => {
        hub(b, 0.24 * k, 0.6 * k, { cap: 'gold' });
        b.cyl(0.17 * k, 0.42, { at: [0, -0.2, 0], mat: 'frame', panel: 0 });
        // Knee: a spade that covers the joint from the front.
        b.group({ at: [0, 0, 0.32 * k], rot: [-8, 0, 0] }, () => {
          const h = p.knee;
          b.prism([[0, 0.24 + 0.42 * h], [0.2 * k, 0.16], [0.26 * k, -0.06], [0.12 * k, -0.4], [0, -0.52], [-0.12 * k, -0.4], [-0.26 * k, -0.06], [-0.2 * k, 0.16]], 0.18, { mat: 'tertiary', bevel: 0.06, panel: 0 });
          b.prism([[0, 0.12 + 0.24 * h], [0.09, 0.06], [0.06, -0.22], [0, -0.34], [-0.06, -0.22], [-0.09, 0.06]], 0.24, { mat: 'white', bevel: 0.02, panel: 0 });
        });
        b.socket('knee', { at: [0, 0, 0.44 * k], accepts: 'knee', label: 'Knee mount' });
        piston(b, [0, 0.06, -0.24 * k], [0, -0.66, -0.3 * k], 0.06);
        b.loft(SHIN, [[-0.16, 0.5 * k, 0.56 * k, 0, -0.02], [-0.6, 0.62 * k, 0.8 * k, 0, -0.06], [-1.3 * p.length, 0.46 * k, 0.58 * k, 0, -0.02], [-low + 0.1, 0.32 * k, 0.4 * k]], { mat: 'primary', crease: 32, panel: 0.9 });
        // Shin keel and calf fin in the darker colour.
        b.prism([[0.3 * k, -0.5], [0.44 * k, -0.74], [0.38 * k, -1.4 * p.length], [0.2 * k, -low + 0.12], [0.12, -1.3 * p.length]], 0.2 * k, { axis: 'x', mat: 'secondary', bevel: 0.05, panel: 0 });
        b.prism([[-0.24 * k, -0.34], [-0.5 * k, -0.5], [-0.62 * k, -0.9], [-0.3 * k, -1.7 * p.length], [-0.2 * k, -1.2]], 0.16 * k, { axis: 'x', mat: 'tertiary', bevel: 0.05, panel: 0 });
        b.mirror(() => {
          b.prism([[-0.26 * k, -0.42], [0.16 * k, -0.5], [0.2 * k, -0.96], [-0.02, -1.62 * p.length], [-0.26 * k, -0.98]], 0.07, { axis: 'x', at: [0.31 * k, 0, -0.02], rot: [0, 0, 4], mat: 'white', bevel: 0.025, panel: 0 });
          if (p.seams) strip(b, [0.03, 0.5], { at: [0.335 * k, -0.86, 0.03], rot: [0, 90, 3] });
        });
        b.socket('calf', { at: [0, -0.86, -0.5 * k], accepts: 'calf', label: 'Calf mount' });
      },
      foot: () => {
        b.cyl(0.17 * k, 0.4 * k, { axis: 'x', mat: 'joint', bevel: 0.03, panel: 0 });
        // Ankle cuff with swept wings.
        b.mirror(() => {
          b.cyl(0.15 * k, 0.1, { axis: 'x', at: [0.23 * k, 0, 0], mat: 'secondary', seg: 12, bevel: 0.025, panel: 0 });
          b.cyl(0.07 * k, 0.13, { axis: 'x', at: [0.24 * k, 0, 0], mat: 'glow', seg: 8, panel: 0 });
          if (p.wings > 0.05) b.prism([[0.2, 0.14], [-0.02, 0.24], [-0.36 * p.wings - 0.1, 0.3 + 0.26 * p.wings], [-0.3, 0.02], [0.08, -0.08]], 0.07, { axis: 'x', at: [0.27 * k, 0, 0], rot: [0, -8, -6], mat: 'tertiary', bevel: 0.025, panel: 0 });
        });
        if (p.foot === 'heel') {
          b.prism([[-0.2, 0.06], [0.16, 0.18], [0.5, -0.02], [1.0, -0.3], [1.06, -0.42], [0.44, -0.42], [0.1, -0.24], [-0.16, -0.18]], 0.36 * k, { axis: 'x', mat: 'primary', bevel: 0.08, panel: 0.5 });
          b.prism([[0.1, 0.2], [0.44, 0.08], [0.82, -0.18], [0.3, -0.04]], 0.2 * k, { axis: 'x', mat: 'white', bevel: 0.03, panel: 0 });
          b.prism([[0.24, -0.34], [1.02, -0.38], [1.08, -0.47], [0.24, -0.47]], 0.42 * k, { axis: 'x', mat: 'dark', bevel: 0.02, panel: 0 });
          b.prism([[-0.1, 0.02], [-0.3, 0.0], [-0.36, -0.2], [-0.26, -0.47], [-0.16, -0.47], [-0.12, -0.2]], 0.2 * k, { axis: 'x', mat: 'secondary', bevel: 0.035, panel: 0 });
        } else {
          b.prism([[-0.16, 0.1], [0.2, 0.16], [0.36, -0.1], [0.26, -0.66], [0.12, -1.02], [0.02, -0.6], [-0.14, -0.2]], 0.3 * k, { axis: 'x', mat: 'primary', bevel: 0.07, panel: 0 });
          b.prism([[0.12, 0.2], [0.34, 0.02], [0.32, -0.4], [0.14, -0.92], [0.18, -0.3]], 0.16 * k, { axis: 'x', mat: 'white', bevel: 0.03, panel: 0 });
          b.prism([[-0.1, 0.04], [-0.36, 0.06], [-0.3, -0.3], [-0.12, -0.74], [-0.12, -0.26]], 0.12 * k, { axis: 'x', mat: 'steel', bevel: 0.03, panel: 0 });
        }
      },
    });
  },
});
