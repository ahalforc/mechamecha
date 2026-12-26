import { definePart, nozzle, range, strip, toggle } from '#engine';
import { plumage } from './_plumage.ts';

export const dartWing = definePart({
  id: 'wing.dart', kind: 'wing', name: 'DART VANES', blurb: 'Three blades and a jet. Weighs less than the paint on most mechs.',
  tags: ['strix', 'moroi', 'warden'], stats: { mass: 1, thrust: 34, mobility: 14 },
  params: { blades: range('Blades', 2, 5, 3, 1), length: range('Length', 0.8, 3.2, 2), chord: range('Width', 0.6, 1.6, 1), rise: range('Rise', -20, 60, 30, 1), lit: toggle('Lit edge', true) },
  build(b, p) {
    b.cyl(0.12, 0.2, { axis: 'x', mat: 'joint', seg: 12, bevel: 0.03, panel: 0 });
    plumage(b, {
      n: p.blades, arm: 0.42, rise: p.rise, fold: 60, open: 24,
      bone: () => { b.prism([[-0.1, -0.12], [0.5, -0.1], [0.66, 0.02], [0.4, 0.14], [-0.1, 0.12]], 0.16, { mat: 'secondary', bevel: 0.05, panel: 0 }); },
      feather: (i, t) => {
        const l = p.length * (0.62 + t * 0.38), w = p.chord;
        b.prism([[-0.08 * w, -0.04], [0.12 * w, 0], [0.26 * w, l * 0.3], [0.1 * w, l], [0.02 * w, l * 0.96], [-0.12 * w, l * 0.4]], 0.055, { mat: 'primary', bevel: 0.02, panel: 0 });
        b.prism([[-0.02 * w, 0.1], [0.12 * w, 0.14], [0.18 * w, l * 0.32], [0.06 * w, l * 0.7], [-0.05 * w, l * 0.36]], 0.085, { mat: i % 2 ? 'white' : 'secondary', bevel: 0.012, panel: 0 });
        if (p.lit) strip(b, [0.028, l * 0.5], { at: [-0.055 * w, l * 0.62, 0.012], rot: [0, 0, -5], bias: -0.4 });
        nozzle(b, 0.05, 0.12, { at: [0.08 * w, l * 0.34, -0.06], rot: [-14, 0, 0], flame: 1, seg: 8 });
      },
    });
    nozzle(b, 0.11, 0.22, { at: [0.14, -0.1, -0.12], rot: [-24, 0, 0], flame: 2, seg: 10 });
  },
});
