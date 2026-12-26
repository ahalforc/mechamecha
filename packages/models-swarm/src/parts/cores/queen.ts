import { definePart, range, squircle } from '#engine';
import { fittings, heart } from './_kit.ts';

export const queen = definePart({
  id: 'core.queen',
  kind: 'core',
  name: 'QUEEN',
  blurb: 'She has not left the nest in years, so she takes it with her.',
  tags: ['insect'],
  stats: { armor: 58, mass: 40, output: 210, regrow: 14 },
  params: { abdomen: range('Abdomen', 2, 5.5, 3.6, 0.1), girth: range('Girth', 0.8, 1.8, 1.25), bands: range('Bands', 4, 11, 7) },
  build(b, p) {
    const L = p.abdomen, g = p.girth, ring = squircle(2.2, 14);
    // Head and chest.
    b.sphere(g * 0.62, { at: [0, 0.1, 2.3], squash: [1.1, 0.86, 1], seg: 14, rows: 9, mat: 'primary' });
    b.mirror(() => { b.sphere(g * 0.34, { at: [g * 0.48, 0.24, 2.6], squash: [0.7, 1.1, 1], seg: 10, rows: 7, mat: 'glass', panel: 0 }); b.tube([[0.16, -0.3, 2.8], [0.4, -0.5, 3.3], [0.1, -0.56, 3.7]], 0.09, { mat: 'white', seg: 5, panel: 0 }); });
    b.sphere(g * 0.82, { at: [0, 0.2, 1.1], squash: [1, 1, 1.15], seg: 14, rows: 9, mat: 'secondary' });
    b.prism([[0, 0], [1.3, 0.24], [1.6, 0.9], [0.4, 0.74]], g * 0.7, { axis: 'x', at: [0, g * 0.62, 0.2], mat: 'trim', bevel: 0.06 });
    // The abdomen is a row of overlapping bands, with light in the seams and the heart in the middle one.
    b.joint('abdomen', { at: [0, 0, 0.2], axis: 'x', min: -30, max: 30, rest: 8, sway: [3, 0.16, 0], label: 'Abdomen' }, () => {
      for (let i = 0; i < p.bands; i++) {
        const t = i / p.bands, k = Math.sin((0.2 + t * 0.78) * Math.PI) ** 0.7, z = -t * L, long = (L / p.bands) * 0.86;
        b.loft(ring, [[z - long, g * k * 1.12 * 2 * 0.62, g * k * 2 * 0.6], [z - long * 0.3, g * k * 2 * 0.72, g * k * 2 * 0.68], [z, g * k * 2 * 0.64, g * k * 2 * 0.6]], { axis: 'z', mat: i % 2 ? 'secondary' : 'primary', crease: 34, panel: 0.5 });
        b.cyl(g * k * 0.98 * 0.62, L / p.bands, { axis: 'z', at: [0, 0, z - long * 0.6], seg: 12, mat: 'glow', bias: -0.8, panel: 0 });
      }
      b.mirror(() => heart(b, g * 0.5, [g * 0.86, 0.1, -L * 0.42]));
      b.cyl(0.16, 1, { r2: 0.02, axis: 'z', at: [0, 0, -L - 0.4], rot: [0, 180, 0], seg: 6, mat: 'gold', panel: 0 });
    });
    b.mirror(() => { for (let i = 0; i < 3; i++) b.tube([[g * 0.5, -g * 0.4, 1.5 - i * 0.5], [g * 1.1, -g * 0.7, 1.6 - i * 0.7], [g * 0.9, -g * 1.7, 1.3 - i * 0.9]], 0.07, { mat: 'joint', seg: 5, smooth: false, panel: 0 }); });
    fittings(b, { mind: { at: [0, g * 0.5, 2.5], rot: [10, 0, 0] }, drive: { at: [0, g * 0.9, -0.9], default: 'drive.jets' }, emitter: { at: [0, -g * 0.7, 1.3], default: 'emitter.spear' }, halo: { at: [0, 0, 0], default: null }, fab: { at: [g * 0.86, -0.2, 0.6], default: 'fab.hive' }, vane: { at: [g * 0.5, g * 0.72, 0.9], default: 'vane.feeler' }, flights: ['drone.hornet', 'drone.stinger', 'drone.mantis'] });
  },
});
