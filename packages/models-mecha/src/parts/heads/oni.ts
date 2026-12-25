import { choice, definePart, range, squircle, toggle } from '#engine';
import { shell, sweep } from '../torsos/_shapes.ts';
import { neck } from './_neck.ts';

export const oniHead = definePart({
  id: 'head.oni',
  kind: 'head',
  name: 'KABUTO',
  blurb: 'Samurai helm over an iron demon mask, with beams behind the glare. The horns are load-bearing, spiritually.',
  tags: ['oni'],
  stats: { mass: 4, sensors: 12, armor: 12, firepower: 12 },
  params: {
    size: range('Size', 0.8, 1.4, 1.15),
    crest: choice('Front crest', ['horns', 'crescent', 'flame'], 'horns'),
    horn: range('Crest size', 0.5, 2, 1.1),
    neckguard: range('Neck guard flare', 0.3, 1.6, 1),
    beard: toggle('Whiskers', true),
  },
  build(b, p) {
    neck(b, p.size, () => {
      // Face: dark head, then the snarling half mask.
      b.loft(squircle(2.6, 12), [[0.08, 0.34, 0.4], [0.3, 0.54, 0.62], [0.6, 0.6, 0.66]], { mat: 'dark', panel: 0 });
      b.prism([[0.1, 0.06], [0.34, 0.0], [0.42, 0.1], [0.46, 0.24], [0.56, 0.34], [0.42, 0.42], [0.1, 0.36]], 0.2, { axis: 'x', mat: 'tertiary', bevel: 0.05, panel: 0 });
      b.mirror(() => {
        b.prism([[-0.02, 0.1], [0.3, 0.03], [0.38, 0.18], [0.4, 0.34], [0.2, 0.44], [0.0, 0.4]], 0.16, { axis: 'x', at: [0.17, 0, 0], rot: [0, 16, 0], mat: 'tertiary', bevel: 0.05, panel: 0 });
        // Tusks, up and down.
        b.blade([[0, -0.03, 0.03, 0.05], [0.15, -0.005, 0.005, 0.01]], { at: [0.11, 0.15, 0.4], rot: [10, 0, 6], mat: 'white', panel: 0 });
        b.blade([[0, -0.022, 0.022, 0.04], [0.09, -0.004, 0.004, 0.01]], { at: [0.05, 0.25, 0.42], rot: [190, 0, 0], mat: 'white', panel: 0 });
        // Eye slit under an angry brow.
        b.prism([[0.04, 0.0], [0.24, 0.07], [0.22, 0.14], [0.05, 0.06]], 0.06, { at: [0, 0.39, 0.36], rot: [0, 14, 0], mat: 'glow', bevel: 0.01, panel: 0 });
        b.flare({ at: [0.14, 0.45, 0.42], r: 0.13 });
        b.muzzle({ at: [0.14, 0.44, 0.5], shot: 'beam', rate: 0.4, delay: 0.5, size: 0.16, color: 'glow' });
        b.prism([[0.0, 0.08], [0.28, 0.17], [0.28, 0.25], [0.0, 0.13]], 0.12, { at: [0, 0.39, 0.37], rot: [0, 14, 0], mat: 'gold', bevel: 0.02, panel: 0 });
        if (p.beard) sweep(b, [[0.07, 0.27, 0.46, 0.03, 0.03], [0.2, 0.2, 0.46, 0.03, 0.025], [0.3, 0.02, 0.38, 0.006]], { mat: 'white', seg: 5 });
      });
      b.box([0.17, 0.09, 0.06], { at: [0, 0.2, 0.42], mat: 'dark', bevel: 0.01, panel: 0 });

      // Ridged bowl with gold standing ribs and a finial.
      b.lathe([[0.42, 0.5], [0.43, 0.62], [0.38, 0.82], [0.24, 0.98], [0.06, 1.04]], { seg: 16, mat: 'secondary', crease: 40, panel: 0 });
      b.radial(8, () => b.prism([[0.42, 0.52], [0.455, 0.62], [0.41, 0.84], [0.26, 1.0], [0.08, 1.06], [0.08, 1.02], [0.36, 0.8]], 0.03, { axis: 'x', mat: 'gold', bevel: 0, panel: 0 }), { start: 22.5 });
      b.lathe([[0.1, 1.02], [0.12, 1.06], [0.05, 1.1], [0.07, 1.14], [0.02, 1.2]], { seg: 8, mat: 'gold', panel: 0 });
      // Peak over the eyes.
      shell(b, 0.4, 0.56, 0.6, 0.5, { arc: 134, seg: 9, t: 0.05, dip: 0.02, mat: 'secondary', panel: 0 });
      shell(b, 0.565, 0.58, 0.525, 0.485, { arc: 136, seg: 9, t: 0.05, dip: 0.02, mat: 'gold', panel: 0 });

      // Neck guard: four lames flaring back and down, with turned-out ears.
      const g = p.neckguard;
      for (let i = 0; i < 4; i++) {
        const r = 0.44 + i * 0.085 * g, y = 0.56 - i * 0.115;
        shell(b, r, r + 0.1 * g, y, y - 0.13, { arc: 224 - i * 6, turn: 180, seg: 12, t: 0.045, mat: i % 2 ? 'secondary' : 'primary', panel: 0 });
        shell(b, r + 0.1 * g + 0.01, r + 0.11 * g + 0.012, y - 0.105, y - 0.145, { arc: 226 - i * 6, turn: 180, seg: 12, t: 0.05, mat: 'gold', panel: 0 });
      }
      b.mirror(() => {
        b.group({ at: [0.42, 0.52, 0.2], rot: [0, 38, -12] }, () => {
          b.prism([[0, -0.1], [0.26, -0.06], [0.32, 0.12], [0.2, 0.26], [0.02, 0.16]], 0.06, { mat: 'tertiary', bevel: 0.015, panel: 0 });
          b.prism([[0.0, -0.13], [0.28, -0.09], [0.36, 0.12], [0.22, 0.3], [0.0, 0.2]], 0.035, { mat: 'gold', bevel: 0.01, panel: 0 });
        });
      });

      // Crest.
      const h = p.horn;
      b.cyl(0.11, 0.08, { axis: 'z', at: [0, 0.66, 0.44], mat: 'gold', seg: 8, bevel: 0.02, panel: 0 });
      b.sphere(0.055, { at: [0, 0.66, 0.49], mat: 'glow', seg: 8, rows: 5, panel: 0 });
      if (p.crest === 'horns') {
        b.mirror(() => {
          sweep(b, [[0.05, 0.7, 0.42, 0.045, 0.07], [0.22 * h, 0.8, 0.46, 0.05, 0.09], [0.5 * h, 0.98 + 0.12 * h, 0.4, 0.045, 0.085], [0.56 * h, 1.0 + 0.5 * h, 0.3, 0.03, 0.06], [0.4 * h, 1.0 + 0.92 * h, 0.24, 0.006]], { mat: 'gold', seg: 6, k: 1.3, steps: 4, up: [0, 0, 1] });
        });
      } else if (p.crest === 'crescent') {
        const pts: [number, number][] = [];
        const R = 0.5 * h, c = 0.78 + R * 0.9;
        for (let i = 0; i <= 12; i++) { const a = ((-215 + (250 * i) / 12) * Math.PI) / 180; pts.push([Math.cos(a) * R, c + Math.sin(a) * R]); }
        for (let i = 11; i > 0; i--) { const a = ((-215 + (250 * i) / 12) * Math.PI) / 180; pts.push([Math.cos(a) * R * 0.88, c + R * 0.2 + Math.sin(a) * R * 0.86]); }
        for (let i = 0; i < 12; i++) {
          // Convex slices keep the thin crescent clean.
          const o0 = pts[i]!, o1 = pts[i + 1]!, i0 = i === 0 ? o0 : pts[24 - i]!, i1 = i === 11 ? o1 : pts[23 - i]!;
          const quad = i === 0 ? [o0, o1, i1] : i === 11 ? [o0, o1, i0] : [o0, o1, i1, i0];
          b.prism(quad, 0.05, { at: [0, 0, 0.42], mat: 'gold', bevel: 0, panel: 0 });
        }
      } else {
        for (let i = -2; i <= 2; i++) sweep(b, [[i * 0.05, 0.7, 0.42, 0.06, 0.03], [i * 0.13 * h, 0.86 + 0.18 * h, 0.42, 0.08 * h, 0.03], [i * 0.12 * h + (i % 2 ? 0.05 : -0.04), 0.9 + (0.72 - Math.abs(i) * 0.14) * h, 0.36, 0.008]], { mat: i % 2 ? 'gold' : 'trim', seg: 5, k: 1.3, up: [0, 0, 1] });
      }
      b.mirror((s) => b.socket(`crest.${s}`, { at: [0.42, 0.66, -0.06], accepts: 'crest', label: `Antenna ${s}` }));
    });
  },
});
