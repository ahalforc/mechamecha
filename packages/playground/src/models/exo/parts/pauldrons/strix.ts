import { definePart, range, squircle, strip } from '#engine';
import { sweep } from '../_shapes.ts';

export const strixPauldron = definePart({
  id: 'pauldron.strix', kind: 'pauldron', name: 'SHEATH', blurb: 'One leaf of resin that opens when it runs hot, which is whenever anyone is looking.',
  tags: ['strix', 'moroi'], stats: { armor: 3, mobility: 4 },
  params: { size: range('Size', 0.7, 1.5, 1), leaves: range('Leaves', 1, 3, 2, 1), point: range('Point', 0.4, 2, 1), lights: range('Pin lights', 0, 4, 3, 1) },
  build(b, p) {
    b.group({ scale: p.size }, () => {
      for (let i = p.leaves - 1; i >= 0; i--) b.joint(`leaf${i}`, { at: [0.02, 0.18 - i * 0.12, 0], axis: 'z', min: -30, max: 50, rest: -4 - i * 7, deploy: 10 - i * 12, sway: [1, 0.23, i * 0.2], hidden: true }, () => {
        b.loft(squircle(2.1, 16), [[-0.16, 0.5, 0.26, 0, 0], [0.12, 0.66 - i * 0.08, 0.3, 0.02, 0.02], [0.4, 0.52 - i * 0.06, 0.2, 0, -0.05], [0.6 + 0.24 * p.point, 0.06, 0.03, -0.14, -0.02 + 0.1 * p.point]], { axis: 'x', mat: i % 2 ? 'white' : 'primary', crease: 62, panel: 0 });
      });
      sweep(b, [[-0.1, 0.26, 0.2, 0.01], [0.16, 0.33, 0.12, 0.022], [0.44, 0.22, -0.04, 0.016], [0.6, 0.2, -0.12, 0.004]], { mat: 'hazard', seg: 5, steps: 3 });
      for (let i = 0; i < p.lights; i++) strip(b, [0.045, 0.045], { at: [0.08 + i * 0.1, 0.1 - i * 0.012, 0.35 - i * 0.02], rot: [-6, 6 + i * 6, 0] });
    });
  },
});
