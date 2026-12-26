import { definePart, range, toggle } from '#engine';
import { along, sweep, type Node } from '../_shapes.ts';

export const tyrantHorn = definePart({
  id: 'horn.tyrant', kind: 'horn', name: 'TYRANT HORNS', blurb: 'Up, out, and then in again, in case anybody was thinking of coming from above.',
  tags: ['warden'], stats: { armor: 1, sensors: 1, mass: 1 },
  params: { length: range('Length', 0.4, 2, 1.05), out: range('Spread', 0.3, 1.8, 0.9), thick: range('Thickness', 0.6, 1.5, 1), bands: range('Bands', 0, 4, 2, 1), tine: toggle('Second tine', false) },
  build(b, p) {
    const l = p.length, o = p.out, k = p.thick, nodes: Node[] = [[-0.04, -0.02, 0, 0.12 * k, 0.14 * k], [0.24 * o, 0.16 * l, 0.02, 0.105 * k, 0.12 * k], [0.4 * o, 0.56 * l, 0.02, 0.08 * k], [0.36 * o, 1.0 * l, 0.12, 0.045 * k], [0.2 * o, 1.34 * l, 0.26, 0.004]];
    sweep(b, nodes, { mat: 'primary', seg: 8, steps: 4 });
    for (let i = 0; i < p.bands; i++) { const { at, r } = along(nodes, 0.1 + i * 0.13); b.torus(r * 1.02, 0.026, { at, rot: [0, 0, -52 + i * 22], mat: 'gold', seg: 12, tube: 4, panel: 0 }); }
    if (p.tine) sweep(b, [[0.22 * o, 0.2 * l, 0, 0.07 * k], [0.5 * o, 0.3 * l, -0.02, 0.05 * k], [0.72 * o, 0.62 * l, 0.02, 0.004]], { mat: 'primary', seg: 7, steps: 3 });
  },
});
