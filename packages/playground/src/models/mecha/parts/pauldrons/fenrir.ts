import { definePart, hub, range, strip, toggle, vent } from '#engine';

export const fenrirPauldron = definePart({
  id: 'pauldron.fenrir',
  kind: 'pauldron',
  name: 'WOLF MANTLE',
  blurb: 'Three shells that slide over each other like shoulder blades under fur.',
  tags: ['fenrir', 'wraith'],
  stats: { mass: 4, armor: 13, mobility: 2 },
  params: {
    size: range('Size', 0.7, 1.5, 1),
    layers: range('Layers', 1, 4, 3, 1),
    flare: range('Flare', 0, 1.6, 1),
    fin: range('Upright fin', 0, 2, 1),
    lit: toggle('Lit bearing', true),
  },
  build(b, p) {
    b.group({ scale: p.size }, () => {
      b.box([0.4, 0.34, 0.44], { at: [0.16, 0.1, 0], mat: 'frame', bevel: 0.05, panel: 0 });
      // Cap: a faceted dome open below.
      b.loft([[-0.5, -0.44], [0.1, -0.5], [0.5, -0.24], [0.5, 0.24], [0.1, 0.5], [-0.5, 0.44]], [[-0.02, 0.96, 1.16, 0.3, 0], [0.3, 0.92, 1.08, 0.26, 0], [0.54, 0.6, 0.74, 0.16, 0], [0.62, 0.3, 0.42, 0.08, 0]], { mat: 'primary', crease: 32 });
      b.prism([[-0.2, 0.42], [0.1, 0.68], [0.5, 0.56], [0.76, 0.24], [0.7, 0.2], [0.44, 0.42], [0.1, 0.54]], 0.34, { mat: 'secondary', bevel: 0.03, panel: 0 });
      // Lower shells step outward, each on its own hinge.
      for (let i = 0; i < p.layers; i++) {
        const y = -0.06 - i * 0.3, s = 1 - i * 0.12;
        b.joint(`shell${i}`, { at: [0.56, y + 0.14, 0], axis: 'z', min: -10, max: 40, rest: 4 + i * 3 * p.flare, deploy: 9 + i * 7 * p.flare, sway: [0.8, 0.3, i * 0.12], hidden: true }, () => {
          b.prism([[-0.54 * s, 0.1], [0.5 * s, 0.14], [0.62 * s, -0.1], [0.34 * s, -0.42], [-0.1, -0.52 - 0.06 * i], [-0.6 * s, -0.24]], 0.12, { axis: 'x', at: [0.17 + i * 0.05 * p.flare, 0, 0], mat: i % 2 ? 'tertiary' : 'primary', bevel: 0.045, panel: 0.7 });
          if (i === 0) strip(b, [0.4, 0.035], { at: [0.236, -0.16, 0.02], rot: [0, 90, -14] });
        });
      }
      // Bearing in front, vents behind.
      b.group({ at: [0.3, 0.16, 0.54], rot: [-6, 8, 0] }, () => {
        b.cyl(0.18, 0.12, { axis: 'z', mat: 'secondary', seg: 16, bevel: 0.03, panel: 0 });
        b.torus(0.12, 0.025, { axis: 'z', at: [0, 0, 0.065], mat: 'gold', seg: 16, tube: 4, panel: 0 });
        b.cyl(0.07, 0.15, { axis: 'z', mat: p.lit ? 'glow' : 'dark', seg: 10, panel: 0 });
      });
      vent(b, [0.42, 0.24], { at: [0.3, 0.16, -0.55], rot: [0, 180, 0], slats: 3 });
      if (p.fin > 0.05) {
        const h = p.fin;
        hub(b, 0.12, 0.2, { at: [0.36, 0.44, -0.3], cap: 'gold' });
        b.joint('fin', { at: [0.36, 0.44, -0.3], axis: 'x', min: -60, max: 40, rest: -14, deploy: -30, label: 'Fin' }, () => {
          b.prism([[-0.16, -0.1], [0.14, -0.06], [0.24, 0.36 * h], [0.02, 1.16 * h], [-0.14, 0.7 * h], [-0.26, 0.24]], 0.12, { axis: 'x', mat: 'primary', bevel: 0.045, panel: 0.6 });
          b.prism([[-0.08, 0.1], [0.16, 0.14], [0.16, 0.34 * h], [0.0, 0.8 * h], [-0.08, 0.5 * h]], 0.16, { axis: 'x', mat: 'tertiary', bevel: 0.02, panel: 0 });
        });
      }
    });
  },
});
