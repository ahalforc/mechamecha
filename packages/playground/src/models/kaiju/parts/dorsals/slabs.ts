import { definePart, range, toggle } from '#engine';
import { horn, flesh } from '../_shape.ts';

export const shellDorsal = definePart({
  id: 'dorsal.slabs', kind: 'dorsal', name: 'DRY DOCK',
  blurb: 'Layered slate. Shells go in and are not heard from.',
  tags: ['primal', 'carapace', 'rupture'],
  stats: { mass: 12, hide: 30, speed: -2 },
  params: { width: range('Width', 0.7, 1.4, 1), rows: range('Rows', 2, 4, 3), spikes: toggle('Spikes', true) },
  build(b, p) {
    flesh(b, () => {
      for (let i = 0; i < p.rows; i++) {
        const z = 1.8 - i * (3.8 / p.rows), w = 4.6 * p.width * (1 - i * 0.08);
        b.prism([[-w / 2, -0.6], [-w * 0.36, 0.5], [0, 1.15], [w * 0.36, 0.5], [w / 2, -0.6], [0, -0.1]], 2.0, { at: [0, 0.2, z], rot: [24, 0, 0], mat: i % 2 ? 'tertiary' : 'primary', bevel: 0.3 });
        if (p.spikes) { horn(b, [[0, 0.9, z, 0.62], [0, 2.0, z - 0.6, 0.4], [0, 3.0, z - 1.7, 0.03]], { mat: 'white', steps: 2, seg: 6 }); b.mirror(() => horn(b, [[w * 0.36, 0.4, z, 0.42], [w * 0.5, 1.2, z - 0.7, 0.03]], { mat: 'white', seg: 6 })); }
      }
    });
  },
});
