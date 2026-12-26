import { definePart, nozzle, range, toggle } from '#engine';
import { plumage } from './_plumage.ts';

export const pinionWing = definePart({
  id: 'wing.pinion', kind: 'wing', name: 'MARBLE PINIONS', blurb: 'Stone feathers on a brass wrist. They steer more than they lift, and they steer very well.',
  tags: ['gryphon', 'templar'], stats: { mass: 1, thrust: 24, mobility: 10 },
  params: { count: range('Feathers', 5, 12, 8, 1), length: range('Length', 1, 3.6, 2.3), arm: range('Bone', 0.6, 1.8, 1.15), rise: range('Rise', -10, 60, 26, 1), jet: toggle('Wrist jet', true) },
  build(b, p) {
    b.cyl(0.14, 0.2, { axis: 'x', mat: 'gold', seg: 12, bevel: 0.03, panel: 0 });
    plumage(b, {
      n: p.count, arm: p.arm, rise: p.rise,
      feather: (i, t) => {
        const l = p.length * (0.5 + 0.5 * Math.sin(0.25 + t * 1.5)), s = 0.8 + t * 0.25;
        b.blade([[0, -0.05, 0.05, 0.05], [l * 0.18, -0.12 * s, 0.13 * s, 0.07], [l * 0.7, -0.1 * s, 0.15 * s, 0.05], [l * 0.92, -0.03, 0.12 * s, 0.03], [l, 0.05, 0.08, 0.006]], { mat: 'white', panel: 0, flat: 0.3, ridge: 0.4 });
        // Short coloured feathers lie over the roots.
        b.blade([[-0.04, -0.06, 0.06, 0.05], [l * 0.12, -0.14 * s, 0.14 * s, 0.06], [l * 0.34, -0.08, 0.13 * s, 0.04], [l * 0.44, 0.02, 0.06, 0.006]], { at: [0, 0, 0.055], mat: i % 2 ? 'secondary' : 'primary', panel: 0, flat: 0.3 });
        b.box([0.05, l * 0.5, 0.02], { at: [0.02, l * 0.55, 0.035], taper: [0.3, 1], mat: 'gold', bevel: 0, panel: 0 });
      },
    });
    if (p.jet) nozzle(b, 0.09, 0.18, { at: [0.18, -0.12, -0.12], rot: [-20, 0, 0], flame: 1.7, seg: 10 });
  },
});
