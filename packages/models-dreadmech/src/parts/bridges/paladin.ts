import { definePart, lens, range, squircle, toggle } from '#engine';
import { neck } from '../_rig.ts';
import { ports } from '../_shapes.ts';

export const paladinBridge = definePart({
  id: 'bridge.paladin',
  kind: 'bridge',
  name: 'VISOR',
  blurb: 'The crown slides forward over the glass before anything hits it. Usually.',
  tags: ['paladin'],
  stats: { mass: 3, armor: 8, sensors: 22 },
  params: { size: range('Size', 0.8, 1.4, 1), brow: range('Brow', 0.5, 1.5, 1), fin: range('Crown fin', 0, 1.6, 0.7), slit: toggle('Lit visor', true) },
  build(b, p) {
    const o = p.brow, round = squircle(2.6, 18);
    neck(b, p.size, () => {
      b.cyl(0.3, 0.3, { at: [0, 0.0, -0.04], mat: 'joint', seg: 16, panel: 0 });
      // Glass below, a cast crown above, and the split between them.
      b.loft(round, [[0.06, 0.66, 0.64, 0, 0.06], [0.24, 0.8, 0.86, 0, 0.08], [0.44, 0.78, 0.86, 0, 0.06]], { mat: 'glass', crease: 50, panel: 0 });
      b.loft(round, [[0.4, 0.9, 0.96, 0, 0.0], [0.58, 0.88, 0.98, 0, -0.04], [0.78, 0.62, 0.74, 0, -0.1], [0.88, 0.3, 0.4, 0, -0.14]], { mat: 'primary', crease: 46 });
      b.prism([[0.1, 0.62], [0.5, 0.52], [0.56 + 0.12 * o, 0.36], [0.44, 0.34], [0.1, 0.44]], 0.62, { axis: 'x', mat: 'white', bevel: 0.07 });
      b.box([0.5, 0.035, 0.05], { at: [0, 0.42, 0.52 + 0.06 * o], mat: p.slit ? 'glow' : 'dark', bevel: 0.01, panel: 0 });
      ports(b, 0.44, 5, { at: [0, 0.22, 0.52], h: 0.07 });
      b.mirror(() => {
        b.cyl(0.17, 0.12, { axis: 'x', at: [0.43, 0.46, -0.04], mat: 'secondary', seg: 16, bevel: 0.03, panel: 0 });
        b.cyl(0.08, 0.16, { axis: 'x', at: [0.43, 0.46, -0.04], mat: 'tertiary', seg: 12, bevel: 0.02, panel: 0 });
        b.prism([[-0.1, 0.24], [0.34, 0.14], [0.42, 0.3], [0.0, 0.42]], 0.07, { axis: 'x', at: [0.4, 0, 0], rot: [0, -8, 0], mat: 'primary', bevel: 0.025 });
      });
      if (p.fin > 0.05) b.prism([[-0.5, 0.6], [0.24, 0.72], [0.1, 0.84 + 0.1 * p.fin], [-0.56, 0.9 + 0.3 * p.fin]], 0.09, { axis: 'x', mat: 'tertiary', bevel: 0.025 });
      lens(b, 0.045, { at: [0.24, 0.68, 0.36], rot: [-20, 20, 0], flare: false });
    });
  },
});
