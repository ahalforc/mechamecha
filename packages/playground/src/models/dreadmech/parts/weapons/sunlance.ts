import { definePart, lens, range, toggle } from '#engine';
import { cradle, line, slab } from '../_shapes.ts';

export const sunlance = definePart({
  id: 'weapon.sunlance',
  kind: 'weapon',
  name: 'DAYBREAK',
  blurb: 'Takes the whole reactor for two seconds. The lights on the bridge go out first.',
  tags: ['paladin', 'gun'],
  stats: { mass: 18, firepower: 80, mobility: -3, power: -90 },
  params: { length: range('Rails', 2, 4.4, 3.2), gap: range('Gap', 0.7, 1.5, 1), rings: range('Focus rings', 1, 5, 3, 1), trim: toggle('Painted edges', true) },
  build(b, p) {
    const y = -0.96, L = p.length, g = 0.2 * p.gap;
    cradle(b, 0.54);
    slab(b, [0.8, 0.84, 1.7], { at: [0, y, -0.1], mat: 'primary', cut: 0.14 });
    b.sphere(0.36, { at: [0, y, 0.66], mat: 'energy', seg: 14, rows: 8, panel: 0 });
    b.torus(0.44, 0.09, { axis: 'z', at: [0, y, 0.66], mat: 'joint', seg: 18, tube: 6, panel: 0 });
    for (const s of [1, -1]) {
      b.prism([[0.5, 0.1], [0.9, 0.34], [0.8 + L * 0.7, 0.24], [0.8 + L, 0.04], [0.8 + L, 0], [0.5, 0]], 0.34, { axis: 'x', at: [0, y + g * s, 0], rot: [0, 0, s > 0 ? 0 : 180], mat: 'white', bevel: 0.05 });
      b.box([0.1, 0.03, L * 0.8], { at: [0, y + g * 0.96 * s, 0.9 + L * 0.42], mat: 'glow', bevel: 0, panel: 0 });
    }
    b.row(p.rings, [0, 0, (L * 0.7) / Math.max(1, p.rings)], () => b.torus(0.4 + g * 0.6, 0.05, { axis: 'z', at: [0, y, 0.9 + L * 0.42], mat: 'tertiary', seg: 18, tube: 5, panel: 0 }));
    if (p.trim) b.mirror(() => b.group({ at: [0.405, y, 0], rot: [0, 90, 0] }, () => line(b, [0.8, -0.2], [-0.6, 0.12], 0, { mat: 'tertiary', w: 0.09 })));
    lens(b, 0.16, { at: [0.2, y + 0.5, 0.4], color: 'light' });
    b.muzzle({ at: [0, y, 0.9 + L], shot: 'beam', rate: 0.35, size: 4.5, color: 'energy' });
  },
});
