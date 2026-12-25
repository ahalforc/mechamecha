import { definePart, range, toggle } from '#engine';
import { along, sweep, type Node } from '../torsos/_shapes.ts';

export const antler = definePart({
  id: 'crest.antler',
  kind: 'crest',
  name: 'STAG ARRAY',
  blurb: 'Branching bone aerial. Grows a tine for every campaign it survives.',
  tags: ['relic', 'oni'],
  stats: { mass: 0.9, sensors: 16 },
  params: {
    height: range('Height', 0.6, 2, 1.2),
    spread: range('Spread', 0.4, 1.6, 1),
    tines: range('Tines', 2, 7, 5, 1),
    tatters: toggle('Hanging charms', true),
  },
  build(b, p) {
    const H = p.height, s = p.spread;
    const beam: Node[] = [[-0.05, 0, 0, 0.1], [0.24 * s, 0.24 * H, -0.12, 0.085], [0.52 * s, 0.56 * H, -0.2, 0.07], [0.56 * s, 1.0 * H, -0.08, 0.05], [0.4 * s, 1.4 * H, 0.1, 0.006]];
    b.cyl(0.13, 0.12, { axis: 'x', seg: 10, mat: 'joint', bevel: 0.03, panel: 0 });
    b.torus(0.12, 0.035, { axis: 'x', at: [0.07, 0.03, 0], seg: 10, tube: 4, mat: 'gold', panel: 0 });
    sweep(b, beam, { mat: 'white', seg: 6, steps: 4, k: 1.5 });
    for (let i = 0; i < p.tines; i++) {
      const t = 0.2 + (i / p.tines) * 0.72, { at: [x, y, z], r } = along(beam, t);
      const l = (0.5 - t * 0.26) * (0.7 + 0.3 * H), side = i % 2 ? 1 : -0.35;
      sweep(b, [[x, y, z, r * 0.9], [x + 0.24 * l * side + 0.05, y + l * 0.3, z + l * 0.36, r * 0.68], [x + 0.42 * l * side, y + l * 1.0, z + l * 0.46, 0.006]], { mat: 'white', seg: 5, k: 1.5 });
    }
    if (p.tatters) {
      const { at } = along(beam, 0.5);
      b.joint('charm', { at, axis: 'x', min: -60, max: 60, sway: [9, 0.36, 0.1], hidden: true }, () => {
        b.cyl(0.012, 0.3, { at: [0, -0.15, 0], seg: 4, mat: 'dark', panel: 0 });
        b.prism([[-0.07, 0], [0.07, 0], [0.07, -0.26], [0, -0.32], [-0.07, -0.26]], 0.02, { at: [0, -0.28, 0], rot: [0, 20, 0], mat: 'tertiary', bevel: 0, panel: 0 });
        b.sphere(0.04, { at: [0, -0.26, 0], mat: 'gold', seg: 6, rows: 4, panel: 0 });
      });
    }
  },
});
