import { choice, definePart, range, toggle } from '#engine';
import { along, sweep, type Node } from '../torsos/_shapes.ts';

export const horns = definePart({
  id: 'crest.horns',
  kind: 'crest',
  name: 'DEMON HORNS',
  blurb: 'Curved keratin over antenna cable. Reception improves with malice.',
  tags: ['oni', 'relic'],
  stats: { mass: 0.8, sensors: 4, firepower: 2 },
  params: {
    shape: choice('Shape', ['bull', 'ram', 'gazelle'], 'bull'),
    length: range('Length', 0.4, 2, 1),
    girth: range('Girth', 0.6, 1.7, 1),
    bands: toggle('Gold bands', true),
  },
  build(b, p) {
    const L = p.length, g = 0.12 * p.girth;
    const path: Record<string, Node[]> = {
      bull: [[-0.06, 0, 0, g], [0.26 * L, 0.06 * L, 0.02, g * 1.02], [0.56 * L, 0.34 * L, 0.08, g * 0.78], [0.56 * L, 0.78 * L, 0.18, g * 0.45], [0.38 * L, 1.12 * L, 0.24, 0.006]],
      ram: [[-0.04, 0.12, -0.02, g * 1.15], [0.16 * L, 0.42 * L, -0.16 * L, g * 1.2], [0.36 * L, 0.36 * L, -0.56 * L, g * 1.02], [0.48 * L, -0.06 * L, -0.62 * L, g * 0.8], [0.56 * L, -0.26 * L, -0.24 * L, g * 0.55], [0.68 * L, -0.08 * L, 0.06 * L, g * 0.28], [0.8 * L, 0.14 * L, 0.02 * L, 0.006]],
      gazelle: [[-0.05, 0.02, 0, g * 0.9], [0.1, 0.4 * L, -0.16 * L, g * 0.85], [0.18, 0.84 * L, -0.22 * L, g * 0.66], [0.32, 1.26 * L, -0.06 * L, g * 0.42], [0.4, 1.7 * L, 0.02, 0.006]],
    };
    const nodes = path[p.shape]!;
    b.cyl(g * 1.35, 0.14, { axis: 'x', at: [-0.02, p.shape === 'bull' ? 0 : 0.03, 0], seg: 10, mat: 'joint', bevel: 0.03, panel: 0 });
    sweep(b, nodes, { mat: 'white', seg: 8, steps: 4, k: 1.7, crease: 40 });
    // Growth rings read as stripes at a distance.
    const rings = p.shape === 'bull' ? 3 : 6;
    for (let i = 0; i < rings; i++) {
      const { at, r, dir } = along(nodes, 0.12 + (i / rings) * 0.6);
      const o = r * 1.12, d = 0.05;
      sweep(b, [[at[0] - dir[0] * d, at[1] - dir[1] * d, at[2] - dir[2] * d, o], [at[0] + dir[0] * d, at[1] + dir[1] * d, at[2] + dir[2] * d, o * 0.96]], { mat: p.bands ? 'gold' : 'tertiary', seg: 8, steps: 1 });
    }
  },
});
