import { definePart, range, toggle } from '#engine';
import { charge } from '../reactors/_fx.ts';
import { NECK, onNeck, root } from './_mount.ts';

export const skull = definePart({
  id: 'prow.skull',
  kind: 'prow',
  name: 'SAINT OF THE LAST PORT',
  blurb: 'Winged skull, gilded. The jaw was not supposed to move.',
  tags: ['cathedral'],
  stats: { mass: 60, armor: 30, firepower: 70, crew: 12 },
  params: {
    size: range('Skull size', 0.8, 2.2, 1.5),
    spine: range('Spine', 0.2, 3, 0.7),
    feathers: range('Feathers', 3, 8, 6),
    span: range('Wing length', 1, 4.2, 2.6),
    lift: range('Wing lift', 0, 80, 36, 1),
    halo: toggle('Halo', true),
    neck: NECK,
  },
  build: (b, p) => onNeck(b, p.neck, () => {
    const k = p.size, z = 0.9 + p.spine;
    root(b, 0.95, 1.2, 'primary');
    // Neck of stacked vertebrae.
    const v = Math.max(1, Math.round(p.spine / 0.3));
    b.cyl(0.24, p.spine + 0.5, { axis: 'z', at: [0, 0, 0.95 + p.spine / 2], mat: 'joint', seg: 8, panel: 0 });
    for (let i = 0; i < v; i++) {
      const q = 0.95 + (p.spine * (i + 0.3)) / v;
      b.cyl(0.36, 0.2, { axis: 'z', at: [0, -0.02, q], mat: 'white', seg: 10, bevel: 0.05, panel: 0, bias: -0.8 });
      b.prism([[-0.1, 0], [0.12, 0], [-0.14, 0.42]], 0.12, { axis: 'x', at: [0, 0.3, q], mat: 'gold', bevel: 0.03, panel: 0 });
    }
    b.group({ at: [0, 0, z], scale: k }, () => {
      if (p.halo) {
        b.torus(1.02, 0, { axis: 'z', at: [0, 0.3, -0.05], seg: 32, band: [0.1, 0.08], mat: 'gold', panel: 0 });
        for (const a of [-64, 0, 64]) b.box([0.05, 0.62, 0.05], { at: [Math.sin((a * Math.PI) / 180) * 0.72, 0.3 + Math.cos((a * Math.PI) / 180) * 0.72, -0.05], rot: [0, 0, -a], mat: 'gold', bevel: 0, panel: 0 });
        b.group({ at: [0, 0.3, -0.05] }, () => b.radial(16, (i) => b.prism([[-0.05, 1.06], [0.05, 1.06], [0, i % 2 ? 1.28 : 1.52]], 0.05, { mat: 'gold', bevel: 0.01, panel: 0 }), { axis: 'z' }));
      }
      // Cranium, brow, cheeks and the dark behind them.
      b.sphere(0.62, { at: [0, 0.4, 0.42], squash: [0.94, 0.98, 1.12], mat: 'white', seg: 18, rows: 10, panel: 0 });
      b.box([0.86, 0.7, 0.62], { at: [0, 0.0, 0.62], mat: 'dark', bevel: 0.1, panel: 0 });
      b.box([1.1, 0.16, 0.24], { at: [0, 0.36, 0.98], rot: [12, 0, 0], mat: 'white', bevel: 0.06, panel: 0 });
      b.box([0.26, 0.34, 0.2], { at: [0, 0.16, 1.02], mat: 'white', bevel: 0.05, panel: 0, taper: [0.7, 1] });
      b.prism([[-0.09, -0.12], [0.09, -0.12], [0, 0.12]], 0.06, { at: [0, 0.0, 1.1], mat: 'dark', bevel: 0, panel: 0 });
      b.box([0.66, 0.2, 0.34], { at: [0, -0.2, 0.88], mat: 'white', bevel: 0.06, panel: 0 });
      b.row(7, [0.088, 0, 0], () => b.box([0.066, 0.17, 0.07], { at: [0, -0.34, 1.02], mat: 'white', bevel: 0.01, panel: 0, bias: 0.6 }));
      b.mirror((s) => {
        b.prism([[0.18, -0.06], [0.5, 0.06], [0.58, 0.24], [0.44, -0.2], [0.24, -0.2]], 0.3, { at: [0, 0, 0.9], rot: [0, 12, 0], mat: 'white', bevel: 0.05, panel: 0 });
        b.sphere(0.12, { at: [0.27, 0.18, 0.93], mat: 'glow', seg: 8, rows: 5, panel: 0 });
        b.flare({ at: [0.27, 0.18, 1.05], r: 0.34, color: 'glow' });
        // Wings: feathers fan from the temple and stream back along the hull.
        b.group({ at: [0.4, 0.2, 0.05], rot: [0, 0, p.lift] }, () => {
          for (let row = 0; row < 2; row++) for (let i = 0; i < p.feathers - row; i++) {
            const t = i / Math.max(1, p.feathers - 1), len = (p.span / k) * (1 - t * 0.5) * (row ? 0.55 : 1), rest = -58 + t * 50;
            // Local +Y points aft, so the fan opens outward from the hull side.
            b.joint(`feather${s}${row}_${i}`, { at: [0.12 - t * 0.12, row * 0.07 - 0.02 * i, -0.1 * t], rot: [-90, 0, 0], axis: 'z', min: -100, max: 20, rest, deploy: rest * 1.18 - 6, sway: [1.4, 0.11, t * 0.3], hidden: true }, () => {
              b.prism([[-0.09, 0], [0.1, 0], [0.2, len * 0.55], [0.13, len * 0.88], [-0.03, len], [-0.14, len * 0.5]], 0.05, { mat: row ? 'gold' : i % 2 ? 'white' : 'steel', bias: 1.1, bevel: 0.015, panel: 0 });
            });
          }
        });
        b.sphere(0.2, { at: [0.48, 0.1, 0.2], mat: 'gold', seg: 10, rows: 6, panel: 0 });
      });
      b.joint('jaw', { at: [0, -0.18, 0.36], axis: 'x', min: 0, max: 40, rest: 2, deploy: 27, recoil: 6, label: 'Jaw' }, () => {
        b.mirror(() => b.prism([[-0.1, 0.06], [0.12, 0.02], [0.6, -0.3], [0.62, -0.46], [0.2, -0.36], [-0.08, -0.2]], 0.1, { axis: 'x', at: [0.36, 0, 0], mat: 'white', bevel: 0.03, panel: 0 }));
        b.box([0.72, 0.2, 0.2], { at: [0, -0.36, 0.58], mat: 'white', bevel: 0.05, panel: 0 });
        b.row(6, [0.092, 0, 0], () => b.box([0.066, 0.13, 0.06], { at: [0, -0.22, 0.63], mat: 'white', bevel: 0.01, panel: 0, bias: 0.6 }));
      });
      charge(b, { at: [0, -0.36, 0.86], r: 0.26, min: 0 });
      b.muzzle({ at: [0, -0.38, 1.1], shot: 'beam', rate: 0.7, size: 2.8 * k });
    });
  }),
});
