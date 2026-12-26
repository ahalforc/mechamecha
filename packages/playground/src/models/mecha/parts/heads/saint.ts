import { choice, definePart, range, squircle, toggle } from '#engine';
import { shell, sweep } from '../torsos/_shapes.ts';
import { neck } from './_neck.ts';

export const saintHead = definePart({
  id: 'head.saint',
  kind: 'head',
  name: 'BLIND SAINT',
  blurb: 'Sleeping porcelain face under a crown. The halo runs at nine hundred volts and lets go of homing rays.',
  tags: ['relic', 'seraph'],
  stats: { mass: 3, sensors: 18, armor: 5, output: 10, firepower: 16 },
  params: {
    size: range('Size', 0.8, 1.4, 1.08),
    halo: range('Halo size', 0.6, 1.8, 1.05),
    rays: range('Halo rays', 0, 24, 12, 1),
    crown: range('Crown height', 0, 1.8, 0.9),
    face: choice('Face', ['serene', 'cracked', 'void'], 'serene'),
    tears: toggle('Tears', true),
  },
  build(b, p) {
    neck(b, p.size, () => {
      // Cowl.
      b.loft(squircle(2.4, 14), [[0.06, 0.4, 0.44, 0, -0.06], [0.3, 0.62, 0.7, 0, -0.08], [0.58, 0.7, 0.6, 0, -0.07], [0.82, 0.54, 0.46, 0, -0.1], [0.94, 0.24, 0.28, 0, -0.12]], { mat: 'secondary', crease: 60, circuit: 0.8, panel: 0 });
      shell(b, 0.4, 0.48, 0.78, -0.02, { arc: 236, turn: 180, seg: 12, t: 0.05, dip: 0.12, mat: 'primary', at: [0, 0, -0.02], panel: 0.8 });
      b.mirror(() => {
        // Lappets frame the face and hang to the collar.
        b.prism([[-0.06, 0.8], [0.16, 0.74], [0.24, 0.4], [0.18, -0.08], [0.04, -0.2], [-0.04, 0.1]], 0.07, { axis: 'x', at: [0.37, 0, -0.02], rot: [0, 10, 7], mat: 'primary', bevel: 0.02, panel: 0 });
        b.prism([[0.14, 0.74], [0.21, 0.72], [0.28, 0.4], [0.22, -0.1], [0.16, -0.12], [0.2, 0.36]], 0.09, { axis: 'x', at: [0.37, 0, -0.02], rot: [0, 10, 7], mat: 'gold', bevel: 0.015, panel: 0 });
      });

      // Mask.
      const mat = p.face === 'void' ? 'dark' : 'white';
      b.loft(squircle(2.2, 14), [[0.06, 0.13, 0.1, 0, 0.29], [0.17, 0.32, 0.24, 0, 0.25], [0.38, 0.52, 0.38, 0, 0.19], [0.6, 0.55, 0.4, 0, 0.16], [0.82, 0.48, 0.34, 0, 0.13]], { mat, crease: 70, panel: 0 });
      if (p.face === 'void') {
        b.mirror(() => b.sphere(0.03, { at: [0.09, 0.46, 0.345], mat: 'glow', seg: 6, rows: 4, panel: 0 }));
        b.flare({ at: [0, 0.46, 0.42], r: 0.24 });
      } else {
        b.prism([[0.3, 0.54], [0.375, 0.37], [0.425, 0.32], [0.34, 0.3]], 0.06, { axis: 'x', mat: 'white', bevel: 0.015, panel: 0 });
        b.box([0.13, 0.024, 0.03], { at: [0, 0.22, 0.372], mat: 'dark', bevel: 0, panel: 0 });
        b.mirror(() => {
          // Lowered lids.
          b.prism([[0.045, 0.02], [0.12, -0.02], [0.22, 0.03], [0.22, 0.062], [0.12, 0.018], [0.045, 0.05]], 0.05, { at: [0, 0.43, 0.365], rot: [0, 16, 0], mat: 'dark', bevel: 0, panel: 0 });
          b.prism([[0.04, 0.11], [0.12, 0.135], [0.22, 0.1], [0.12, 0.165]], 0.04, { at: [0, 0.43, 0.362], rot: [0, 16, 0], mat: 'gold', bevel: 0, panel: 0 });
          if (p.tears) b.prism([[0.105, 0.0], [0.145, 0.0], [0.14, -0.2], [0.125, -0.27], [0.11, -0.2]], 0.05, { at: [0, 0.42, 0.352], rot: [12, 14, 0], mat: 'glow', bevel: 0, panel: 0 });
        });
        if (p.face === 'cracked') {
          b.prism([[-0.02, 0.76], [0.04, 0.6], [-0.01, 0.5], [0.07, 0.36], [0.03, 0.2], [0.02, 0.36], [-0.05, 0.5], [0.0, 0.6]], 0.08, { at: [0.07, 0, 0.325], rot: [0, 10, 0], mat: 'energy', bevel: 0, panel: 0 });
          b.flare({ at: [0.09, 0.5, 0.42], r: 0.24, color: 'energy' });
        }
      }

      // Crown: band with uneven spires.
      shell(b, 0.42, 0.4, 0.86, 0.72, { arc: 360, seg: 16, t: 0.05, squash: 1.02, at: [0, 0, -0.07], mat: 'gold', panel: 0 });
      if (p.crown > 0.05) b.radial(9, (i) => {
        const h = p.crown * (i === 0 ? 0.72 : i % 2 ? 0.34 : 0.5);
        b.blade([[0.8, -0.06, 0.06, 0.05], [0.86 + h * 0.4, -0.045, 0.045, 0.045], [0.86 + h, -0.004, 0.004, 0.01]], { at: [0, 0, 0.4], rot: [7, 0, 0], mat: 'gold', panel: 0 });
      });
      b.sphere(0.05, { at: [0, 0.79, 0.36], mat: 'glow', seg: 8, rows: 5, panel: 0 });

      // Halo floats behind the skull on nothing, slowly turning.
      const R = 0.66 * p.halo + 0.14;
      b.joint('halo', { at: [0, 0.62, -0.42], axis: 'z', spin: 9, hidden: true }, () => {
        b.torus(R, 0.03, { axis: 'z', seg: 36, band: [0.09, 0.05], mat: 'gold', panel: 0 });
        b.torus(R * 0.82, 0.014, { axis: 'z', seg: 30, tube: 4, mat: 'gold', panel: 0 });
        if (p.rays) b.radial(p.rays, (i) => b.blade([[R + 0.02, -0.035, 0.035, 0.035], [R + (i % 2 ? 0.16 : 0.34) * p.halo, -0.004, 0.004, 0.01]], { mat: i % 2 ? 'white' : 'gold', panel: 0 }), { axis: 'z' });
        b.halo({ r: R * 0.91, w: 0.045, dashes: 0, speed: 0.22 });
        // Rays peel off the rim one after another, opening like a flower.
        b.radial(6, (i) => b.muzzle({ at: [0, R, 0.08], rot: [-40, 0, 0], shot: 'homing', rate: 0.4, delay: 0.2 + i * 0.11, size: 0.45, color: 'glow' }), { axis: 'z' });
      });
      b.mirror(() => sweep(b, [[0.14, 0.02, -0.12, 0.05], [0.2, 0.2, -0.24, 0.05], [0.16, 0.44, -0.36, 0.02]], { mat: 'joint' }));
      b.mirror((s) => b.socket(`crest.${s}`, { at: [0.42, 0.52, -0.1], accepts: 'crest', label: `Antenna ${s}` }));
    });
  },
});
