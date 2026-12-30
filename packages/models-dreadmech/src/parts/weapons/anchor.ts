import { definePart, range, toggle } from '#engine';
import { haft, slash } from '../_shapes.ts';

export const anchor = definePart({
  id: 'weapon.anchor',
  kind: 'weapon',
  name: 'LAST ANCHOR',
  blurb: 'From a supertanker. The tanker is gone, and nobody asks.',
  tags: ['titan', 'citadel', 'blunt'],
  stats: { mass: 20, firepower: 64, mobility: -4 },
  params: { length: range('Shank', 3, 5, 4), span: range('Flukes', 0.8, 1.6, 1.1), chain: toggle('Chain', true) },
  build(b, p) {
    const L = p.length, s = p.span;
    haft(b, -1.1, 0.7, 0.12, { mat: 'frame' });
    b.box([0.26, 0.34, L - 0.5], { at: [0, 0, L / 2 + 0.2], mat: 'steel', bevel: 0.08 });
    b.cyl(0.09, 1.5, { axis: 'x', at: [0, 0, 1.0], mat: 'joint', seg: 10, bevel: 0.02, panel: 0 });
    b.mirror(() => b.sphere(0.14, { at: [0.76, 0, 1.0], mat: 'joint', seg: 10, rows: 6, panel: 0 }));
    b.torus(0.3, 0.07, { axis: 'x', at: [0, 0, -1.36], mat: 'steel', seg: 16, tube: 6, panel: 0 });
    // Arms sweep back toward the hand and end in flukes.
    for (const y of [1, -1]) {
      b.prism([[L + 0.36, 0], [L + 0.1, 0.62 * s * y], [L - 0.62, 1.4 * s * y], [L - 0.86, 1.28 * s * y], [L - 0.3, 0.5 * s * y], [L - 0.2, 0]], 0.32, { axis: 'x', mat: 'steel', bevel: 0.08 });
      b.prism([[L - 0.2, 1.02 * s * y], [L - 0.5, 1.5 * s * y], [L - 1.24, 1.74 * s * y], [L - 0.84, 1.1 * s * y]], 0.74, { axis: 'x', mat: 'primary', bevel: 0.1 });
    }
    b.cyl(0.34, 0.5, { axis: 'x', at: [0, 0, L + 0.02], mat: 'secondary', seg: 14, bevel: 0.05, panel: 0 });
    b.decal('name', [1.4, 0.24], { at: [0.135, 0, L * 0.52], rot: [0, 90, 0], mat: 'white' });
    if (p.chain) for (let i = 0; i < 6; i++) b.torus(0.12, 0.035, { axis: i % 2 ? 'x' : 'y', at: [0, -0.08 * i * i * 0.3, -1.6 - i * 0.17], mat: 'joint', seg: 8, tube: 4, panel: 0 });
    slash(b, L + 0.4, 'maul');
  },
});
