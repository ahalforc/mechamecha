import { definePart, nozzle, range, strip } from '#engine';
import { plumage } from './_plumage.ts';

export const emberWing = definePart({
  id: 'wing.ember', kind: 'wing', name: 'WINGS OF FIRE', blurb: 'There are no feathers, only the places where feathers would be, burning.',
  tags: ['strix', 'archon', 'gryphon'], stats: { mass: 1, thrust: 46, mobility: 10, heat: 6 },
  params: { count: range('Feathers', 3, 8, 6, 1), length: range('Length', 0.8, 3.4, 2), arm: range('Bone', 0.5, 1.6, 0.95), rise: range('Rise', 0, 70, 44, 1) },
  build(b, p) {
    b.cyl(0.12, 0.2, { axis: 'x', mat: 'gold', seg: 12, bevel: 0.03, panel: 0 });
    plumage(b, {
      n: p.count, arm: p.arm, rise: p.rise,
      feather: (i, t) => {
        const l = p.length * (0.55 + 0.45 * Math.sin(0.3 + t * 1.4));
        b.prism([[-0.07, -0.05], [0.08, -0.04], [0.11, 0.2], [0.03, 0.46], [-0.08, 0.24]], 0.09, { mat: i % 2 ? 'white' : 'primary', bevel: 0.03, panel: 0 });
        strip(b, [0.03, 0.2], { at: [0.01, 0.2, 0.05] });
        b.beam({ at: [0.02, 0.42, 0], rot: [-90, 0, 0], r: 0.075, len: l, color: i % 2 ? 'glow' : 'heat' });
      },
    });
    nozzle(b, 0.1, 0.2, { at: [0.16, -0.12, -0.12], rot: [-24, 0, 0], flame: 2.2, seg: 10 });
  },
});
