import { definePart, range, toggle, vent } from '#engine';
import { shell } from '../torsos/_shapes.ts';

export const ravagerPauldron = definePart({
  id: 'pauldron.ravager',
  kind: 'pauldron',
  name: 'TARGET RING',
  blurb: 'Painting a lit circle on your own shoulder is either stupid or a threat.',
  tags: ['ravager'],
  stats: { mass: 4, armor: 11, output: 4 },
  params: {
    size: range('Size', 0.7, 1.5, 1),
    ring: range('Ring', 0.5, 1.5, 1),
    wrap: range('Wrap', 120, 260, 190, 1),
    blades: range('Rear blades', 0, 3, 2, 1),
    lit: toggle('Lit ring', true),
  },
  build(b, p) {
    const r = 0.27 * p.ring;
    b.group({ scale: p.size }, () => {
      b.box([0.34, 0.3, 0.4], { at: [0.12, 0.1, 0], mat: 'frame', bevel: 0.05, panel: 0 });
      // Half a drum lying over the shoulder, its flat end toward the enemy.
      b.group({ at: [0.24, 0.12, 0], rot: [90, 0, 0] }, () => {
        shell(b, 0.6, 0.66, 0.5, -0.5, { arc: p.wrap, turn: 164, t: 0.14, seg: 9, belly: 0.03, mat: 'primary' });
        shell(b, 0.68, 0.72, 0.1, -0.14, { arc: p.wrap - 26, turn: 164, t: 0.1, seg: 9, mat: 'tertiary', panel: 0 });
      });
      b.cyl(0.5, 0.16, { axis: 'z', at: [0.24, 0.12, 0.42], mat: 'secondary', seg: 9, bevel: 0.04, panel: 0 });
      b.cyl(r * 1.36, 0.1, { axis: 'z', at: [0.26, 0.12, 0.5], mat: 'dark', seg: 20, bevel: 0.02, panel: 0 });
      b.torus(r, 0.042, { axis: 'z', at: [0.26, 0.12, 0.555], mat: p.lit ? 'glow' : 'steel', seg: 24, tube: 6, panel: 0 });
      if (p.lit) b.flare({ at: [0.26, 0.12, 0.6], r: r * 1.5 });
      vent(b, [0.4, 0.4], { at: [0.24, 0.12, -0.5], rot: [0, 180, 0], slats: 4, glow: 'heat' });
      for (let i = 0; i < p.blades; i++) {
        b.joint(`barb${i}`, { at: [0.4 + i * 0.16, 0.5 - i * 0.26, -0.24], axis: 'z', min: -50, max: 50, rest: -18 - i * 26, deploy: -26 - i * 32, sway: [1.4, 0.4, i * 0.2], hidden: true }, () => {
          b.prism([[-0.12, -0.08], [0.12, -0.06], [0.14, 0.34], [-0.02, 0.96 - i * 0.16], [-0.12, 0.3]], 0.07, { axis: 'x', rot: [-22, 0, 0], mat: i % 2 ? 'secondary' : 'primary', bevel: 0.025, panel: 0 });
        });
      }
    });
  },
});
