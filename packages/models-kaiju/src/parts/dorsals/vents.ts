import { definePart, range, toggle } from '#engine';
import { PLATE, flesh, fissure } from '../_shape.ts';

export const ventsDorsal = definePart({
  id: 'dorsal.vents', kind: 'dorsal', name: 'SMALL VOLCANOES',
  blurb: 'Insurers have a separate form for these.',
  tags: ['carapace', 'primal', 'barrage'],
  stats: { mass: 9, hide: 8, fury: 26 },
  params: { count: range('Vents', 1, 5, 3), height: range('Height', 0.6, 1.6, 1), smoke: toggle('Embers', true) },
  build(b, p) {
    flesh(b, () => {
      b.loft(PLATE, [[-0.6, 4.2, 4.6], [0.3, 3.4, 3.8], [0.8, 2.0, 2.4]], { mat: 'secondary' });
      for (let i = 0; i < p.count; i++) {
        const a = i ? ((i - 1) / Math.max(1, p.count - 1)) * 360 + 45 : 0, d = i ? 1.35 : 0, s = i ? 0.68 + (i % 2) * 0.12 : 1, h = 2.6 * p.height * s;
        b.group({ at: [Math.sin((a * Math.PI) / 180) * d, 0.2, Math.cos((a * Math.PI) / 180) * d], rot: [i ? 16 * Math.cos((a * Math.PI) / 180) - 8 : -10, 0, i ? -16 * Math.sin((a * Math.PI) / 180) : 0] }, () => {
          b.lathe([[1.35 * s, 0], [1.05 * s, h * 0.45], [0.8 * s, h], [0.62 * s, h + 0.1], [0.5 * s, h * 0.86], [0.02, h * 0.8]], { seg: 9, mat: i % 2 ? 'tertiary' : 'primary', crease: 24 });
          b.sphere(0.52 * s, { at: [0, h * 0.88, 0], squash: [1, 0.5, 1], mat: 'heat', seg: 9, rows: 5 });
          for (let k = 0; k < 3; k++) b.group({ rot: [0, k * 120 + 20, 0] }, () => fissure(b, [[0, h * 0.9, 0.84 * s], [0.12, h * 0.55, 1.02 * s], [-0.1, h * 0.2, 1.26 * s]], 0.09, 'heat'));
          b.flare({ at: [0, h + 0.4, 0], r: 1.3 * s, color: 'heat' });
          b.muzzle({ at: [0, h + 0.2, 0], rot: [-82, 0, 0], shot: 'missile', rate: 0.7, delay: i * 0.22, size: 2.4 * s, color: 'heat' });
        });
      }
      if (p.smoke) b.motes({ at: [0, 3.2 * p.height, 0], r: 2.4, n: 22, color: 'heat', rise: 1.6, size: 2 });
    });
  },
});
