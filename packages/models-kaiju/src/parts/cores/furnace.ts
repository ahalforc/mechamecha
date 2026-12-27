import { definePart, range, toggle } from '#engine';
import { horn, flesh, fissure } from '../_shape.ts';

export const furnaceCore = definePart({
  id: 'core.furnace', kind: 'core', name: 'SECOND SUNRISE',
  blurb: 'Hot enough to read by from the next prefecture.',
  tags: ['saurian', 'primal', 'nova'],
  stats: { vigor: 30, fury: 14, mass: 4 },
  params: { size: range('Size', 0.7, 1.4, 1), cracks: range('Cracks', 3, 9, 6), grate: toggle('Rib grate', true) },
  build(b, p) {
    flesh(b, () => {
      b.sphere(1.25, { squash: [1, 1.2, 0.55], mat: 'glow' });
      b.orb({ at: [0, 0, 0.35], r: 1.2, color: 'glow' });
      b.radial(p.cracks, (i) => fissure(b, [[0, 1.1, 0.35], [0.2 * (i % 2 ? 1 : -1), 1.8, 0.1], [0, 2.3 + (i % 3) * 0.4, -0.3]], 0.12), { axis: 'z' });
      if (p.grate) b.mirror(() => { for (let i = 0; i < 3; i++) horn(b, [[1.7, 1.0 - i, -0.2, 0.36], [1.1, 0.8 - i, 0.8, 0.3], [0.15, 0.5 - i, 0.95, 0.06]], { mat: 'white', steps: 2, seg: 6 }); });
      b.flare({ at: [0, 0, 1.2], r: 1.7 });
    }, p.size);
  },
});
