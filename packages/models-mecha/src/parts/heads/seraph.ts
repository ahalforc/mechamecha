import { definePart, choice, range, squircle, strip, symmetric, type V2 } from '#engine';
import { neck } from './_neck.ts';

/** Visor section, points are (x, y): a low roof with a crisp ridge. */
const ROOF: V2[] = symmetric([[0.5, -0.5], [0.47, -0.16], [0.3, 0.26], [0.07, 0.5]]);

export const seraphHead = definePart({
  id: 'head.seraph',
  kind: 'head',
  name: 'SERAPH',
  blurb: 'Beaked helm with a single light slit under the brow.',
  tags: ['seraph'],
  stats: { mass: 2, sensors: 24, armor: 4 },
  params: {
    size: range('Size', 0.8, 1.4, 1),
    beak: range('Beak length', 0, 1, 0.55),
    visor: choice('Eye', ['slit', 'twin', 'mono'], 'slit'),
  },
  build(b, p) {
    neck(b, p.size, () => {
      // Helm: smooth dome, seamed down the middle, with a keel plate over the crown.
      b.loft(squircle(2.4, 18), [[0.14, 0.4, 0.46, 0, -0.06], [0.28, 0.6, 0.76, 0, -0.05], [0.52, 0.71, 0.92, 0, -0.05], [0.74, 0.64, 0.84, 0, -0.08], [0.9, 0.42, 0.58, 0, -0.11], [0.97, 0.16, 0.24, 0, -0.13]], { mat: 'primary', bias: 0.2, crease: 60, panel: 1 });
      b.prism([[-0.5, 0.5], [-0.46, 0.74], [-0.28, 0.98], [0.02, 1.04], [0.24, 0.92], [0.18, 0.82], [-0.06, 0.86], [-0.34, 0.7]], 0.13, { axis: 'x', mat: 'trim', bevel: 0.035, panel: 0 });
      b.mirror(() => b.prism([[-0.44, 0.52], [-0.3, 0.8], [0.02, 0.86], [0.12, 0.74], [-0.16, 0.66]], 0.06, { axis: 'x', at: [0.24, 0.02, 0], rot: [0, 0, 34], mat: 'tertiary', bevel: 0.02, panel: 0 }));

      // Face: pale chin wedge, everything above it in shadow.
      b.prism([[0.06, 0.3], [0.36, 0.3], [0.46, 0.17], [0.4, 0.02], [0.26, -0.03], [0.08, 0.06]], 0.24, { axis: 'x', mat: 'white', bevel: 0.07, panel: 0 });
      b.loft(squircle(3, 12), [[0.2, 0.42, 0.3, 0, 0.18], [0.34, 0.54, 0.42, 0, 0.19], [0.54, 0.6, 0.46, 0, 0.19]], { mat: 'dark', panel: 0 });
      if (p.visor === 'slit') b.mirror(() => b.prism([[0.05, -0.04], [0.28, 0.02], [0.31, 0.11], [0.06, 0.05]], 0.05, { at: [0.0, 0.385, 0.4], rot: [0, 20, 0], mat: 'glow', bevel: 0.01, panel: 0 }));
      if (p.visor === 'twin') b.mirror(() => b.prism([[0.09, 0], [0.24, 0.05], [0.24, 0.13], [0.11, 0.07]], 0.05, { at: [0, 0.35, 0.41], rot: [0, 16, 0], mat: 'glow', bevel: 0.01, panel: 0 }));
      if (p.visor === 'mono') { b.sphere(0.085, { at: [0, 0.37, 0.4], mat: 'glow', panel: 0, seg: 10, rows: 6 }); b.torus(0.11, 0.022, { at: [0, 0.37, 0.42], axis: 'z', mat: 'steel', panel: 0, seg: 14, tube: 4 }); }
      if (p.visor === 'mono') b.flare({ at: [0, 0.37, 0.5], r: 0.26 });
      else b.mirror(() => b.flare({ at: [0.17, 0.42, 0.44], r: 0.17 }));

      // Visor: hugs the brow, then hooks down over the face like a beak.
      const k = p.beak;
      b.loft(ROOF, [[-0.02, 0.72, 0.24, 0, 0.7], [0.18, 0.7, 0.26, 0, 0.66], [0.38, 0.54, 0.22, 0, 0.56], [0.54, 0.33, 0.18, 0, 0.45], [0.62 + k * 0.12, 0.17, 0.13, 0, 0.36 - k * 0.05], [0.68 + k * 0.28, 0.02, 0.03, 0, 0.27 - k * 0.14]], { axis: 'z', mat: 'secondary', bias: 0.5, crease: 26, panel: 0 });
      b.prism([[0.1, 0.8], [0.38, 0.69], [0.56, 0.55], [0.53, 0.5], [0.34, 0.6], [0.1, 0.72]], 0.08, { axis: 'x', mat: 'steel', bevel: 0.02, panel: 0 });
      b.mirror(() => {
        // Brow wing, cheek guard and ear drum.
        b.prism([[-0.2, 0.52], [-0.12, 0.7], [0.12, 0.76], [0.38, 0.55], [0.34, 0.47], [0.02, 0.47]], 0.09, { axis: 'x', at: [0.33, 0, 0], rot: [0, -9, 0], mat: 'secondary', bias: 0.2, bevel: 0.03, panel: 0 });
        b.prism([[-0.2, 0.2], [0.04, 0.05], [0.34, 0.02], [0.42, 0.14], [0.28, 0.36], [-0.12, 0.42]], 0.09, { axis: 'x', at: [0.27, 0, 0], rot: [0, -14, 0], mat: 'primary', bevel: 0.03, panel: 0 });
        b.prism([[-0.02, 0.18], [0.24, 0.1], [0.32, 0.16], [0.22, 0.28], [0.0, 0.32]], 0.13, { axis: 'x', at: [0.27, 0, 0], rot: [0, -14, 0], mat: 'white', bevel: 0.02, panel: 0 });
        b.cyl(0.18, 0.12, { axis: 'x', at: [0.36, 0.48, -0.08], mat: 'white', bevel: 0.03, seg: 18, panel: 0 });
        b.torus(0.12, 0.016, { axis: 'x', at: [0.42, 0.48, -0.08], mat: 'dark', seg: 16, tube: 4, panel: 0 });
        b.cyl(0.085, 0.16, { axis: 'x', at: [0.37, 0.48, -0.08], mat: 'gold', bevel: 0.02, seg: 10, panel: 0 });
        strip(b, [0.1, 0.028], { at: [0.375, 0.6, 0.17], rot: [0, 81, 18], bias: -1 });
      });
      // Nape vents.
      b.box([0.34, 0.18, 0.1], { at: [0, 0.32, -0.46], mat: 'joint', bevel: 0.03, panel: 0 });
      b.row(3, [0, 0.055, 0], () => b.box([0.26, 0.022, 0.05], { at: [0, 0.32, -0.5], mat: 'dark', bevel: 0, panel: 0 }));
      b.mirror((s) => b.socket(`crest.${s}`, { at: [0.4, 0.48, -0.08], accepts: 'crest', label: `Antenna ${s}`, default: 'crest.lance' }));
    });
  },
});
