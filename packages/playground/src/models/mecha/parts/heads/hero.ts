import { choice, definePart, range, rect, squircle, toggle, vent } from '#engine';
import { neck } from './_neck.ts';

export const heroHead = definePart({
  id: 'head.hero',
  kind: 'head',
  name: 'VANGUARD',
  blurb: 'Twin antennae, faceplate, righteous glare. Sells more model kits than any other head.',
  tags: ['seraph', 'bastion'],
  stats: { mass: 3, sensors: 22, armor: 7 },
  params: {
    size: range('Size', 0.8, 1.4, 1.05),
    fin: range('Antenna length', 0.4, 2, 1.1),
    spread: range('Antenna spread', 10, 75, 42, 1),
    blades: choice('Antenna style', ['twin', 'quad', 'broken'], 'twin'),
    plate: choice('Faceplate', ['slotted', 'grille', 'smooth'], 'slotted'),
    ears: toggle('Ear thrusters', true),
  },
  build(b, p) {
    neck(b, p.size, () => {
      // Helmet: squared dome with a raised centre ridge.
      b.loft(squircle(3.2, 16), [[0.18, 0.5, 0.52, 0, -0.1], [0.42, 0.66, 0.78, 0, -0.06], [0.66, 0.64, 0.78, 0, -0.05], [0.84, 0.46, 0.56, 0, -0.08], [0.9, 0.24, 0.34, 0, -0.1]], { mat: 'white', crease: 46, panel: 1 });
      b.prism([[-0.5, 0.42], [-0.46, 0.78], [-0.2, 1.0], [0.14, 0.98], [0.36, 0.8], [0.36, 0.7], [0.0, 0.84], [-0.36, 0.6]], 0.17, { axis: 'x', mat: 'primary', bevel: 0.03, panel: 0 });
      b.box([0.11, 0.1, 0.12], { at: [0, 0.91, 0.24], mat: 'dark', bevel: 0.02, panel: 0 });
      b.sphere(0.042, { at: [0, 0.925, 0.3], mat: 'glow', seg: 8, rows: 5, panel: 0 });

      // Recessed eyes under a hard brow.
      b.box([0.5, 0.17, 0.2], { at: [0, 0.54, 0.24], mat: 'dark', bevel: 0.01, panel: 0 });
      b.mirror(() => {
        b.prism([[0.035, 0.0], [0.12, -0.035], [0.24, 0.02], [0.235, 0.075], [0.05, 0.035]], 0.05, { at: [0, 0.535, 0.345], rot: [0, 10, 0], mat: 'glow', bevel: 0.005, panel: 0 });
        b.flare({ at: [0.14, 0.55, 0.4], r: 0.13 });
        b.prism([[0.0, 0.6], [0.3, 0.68], [0.33, 0.76], [0.2, 0.78], [0.0, 0.68]], 0.14, { at: [0, 0, 0.34], rot: [0, 14, 0], mat: 'white', bevel: 0.03, panel: 0 });
        // Cheek guards rake forward past the face.
        b.prism([[-0.16, 0.5], [0.12, 0.52], [0.36, 0.42], [0.42, 0.2], [0.2, 0.06], [-0.1, 0.16]], 0.1, { axis: 'x', at: [0.29, 0, 0], rot: [0, 10, 0], mat: 'primary', bevel: 0.03, panel: 0 });
        b.prism([[-0.06, 0.42], [0.26, 0.38], [0.32, 0.22], [0.14, 0.14], [-0.04, 0.22]], 0.13, { axis: 'x', at: [0.29, 0, 0], rot: [0, 10, 0], mat: 'white', bevel: 0.02, panel: 0 });
      });
      // Faceplate and chin.
      b.prism([[0.1, 0.5], [0.34, 0.5], [0.41, 0.36], [0.37, 0.16], [0.1, 0.1]], 0.36, { axis: 'x', mat: 'steel', bevel: 0.07, panel: 0 });
      if (p.plate === 'slotted') b.mirror(() => { for (let i = 0; i < 2; i++) b.box([0.11, 0.025, 0.04], { at: [0.095, 0.41 - i * 0.07, 0.385 + i * 0.012], rot: [-24, 20, 16], mat: 'dark', bevel: 0, panel: 0 }); });
      if (p.plate === 'grille') vent(b, [0.2, 0.18], { at: [0, 0.34, 0.39], rot: [4, 0, 0], slats: 3, mat: 'steel' });
      b.prism([[-0.09, 0.0], [0.09, 0.0], [0.06, -0.13], [-0.06, -0.13]], 0.14, { at: [0, 0.19, 0.38], rot: [-10, 0, 0], mat: 'tertiary', bevel: 0.03, panel: 0 });

      // Antenna block and blades.
      b.loft(rect(0.2), [[0.68, 0.2, 0.14, 0, 0.42], [0.78, 0.24, 0.16, 0, 0.42], [0.9, 0.1, 0.08, 0, 0.36]], { mat: 'primary', panel: 0 });
      b.prism([[-0.05, 0.72], [0, 0.64], [0.05, 0.72], [0, 0.88]], 0.07, { at: [0, 0, 0.49], mat: 'hazard', bevel: 0.02, panel: 0 });
      const L = 0.95 * p.fin;
      const fin = (len: number, tilt: number, w: number) => b.blade([[0, -w * 0.4, w * 0.6, 0.05], [0.12, -w * 0.5, w, 0.05], [len, w * 0.5, w * 0.62, 0.012]], { at: [0.06, 0.74, 0.43], rot: [-12, 0, tilt - 90], mat: 'gold', panel: 0, flat: 0.4 });
      b.mirror((s) => {
        const snapped = p.blades === 'broken' && s === 'R';
        fin(snapped ? L * 0.42 : L, 84 - p.spread, 0.105);
        if (p.blades === 'quad') fin(L * 0.62, 54 - p.spread, 0.08);
        // Ear pods.
        b.prism([[-0.24, 0.34], [0.06, 0.32], [0.12, 0.5], [0.02, 0.66], [-0.22, 0.64]], 0.13, { axis: 'x', at: [0.36, 0, -0.04], mat: 'primary', bevel: 0.03, panel: 0 });
        b.cyl(0.05, 0.12, { axis: 'z', at: [0.38, 0.5, 0.08], mat: 'dark', seg: 8, panel: 0 });
        if (p.ears) {
          b.prism([[-0.22, 0.58], [0.0, 0.62], [-0.16, 0.84], [-0.46, 1.12], [-0.32, 0.82]], 0.07, { axis: 'x', at: [0.33, 0, 0], rot: [0, 0, -8], mat: 'secondary', bevel: 0.015, panel: 0 });
          b.cyl(0.075, 0.16, { axis: 'z', at: [0.37, 0.47, -0.24], mat: 'secondary', seg: 8, bevel: 0.02, panel: 0 });
          b.pipe(0.062, 0.044, 0.08, { axis: 'z', at: [0.37, 0.47, -0.34], mat: 'joint', seg: 8, panel: 0 });
          b.cyl(0.036, 0.02, { axis: 'z', at: [0.37, 0.47, -0.325], mat: 'heat', seg: 8, panel: 0 });
        }
      });
      b.box([0.42, 0.16, 0.12], { at: [0, 0.34, -0.42], mat: 'primary', bevel: 0.03, panel: 0 });
      b.mirror((s) => b.socket(`crest.${s}`, { at: [0.42, 0.48, -0.1], accepts: 'crest', label: `Antenna ${s}` }));
    });
  },
});
