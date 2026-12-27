import { definePart, range, toggle } from '#engine';
import { flesh } from '../_shape.ts';

export const geodeCore = definePart({
  id: 'core.geode', kind: 'core', name: 'KEEPSAKE',
  blurb: 'Swallowed a mountain shrine in its youth. It has been growing around it ever since.',
  tags: ['primal', 'umbral', 'carapace', 'rupture'],
  stats: { vigor: 26, hide: 10, fury: 8, mass: 5 },
  params: { size: range('Size', 0.7, 1.4, 1), crystals: range('Crystals', 5, 14, 10), rind: toggle('Rind', true) },
  build(b, p) {
    flesh(b, () => {
      b.sphere(1.3, { squash: [1.1, 1, 0.45], mat: 'glow', bias: -0.7 });
      for (let i = 0; i < p.crystals; i++) {
        const a = i * 2.399, d = Math.sqrt(i / p.crystals) * 1.35, h = 1.7 - d * 0.55;
        b.group({ at: [Math.cos(a) * d, Math.sin(a) * d, 0.1], rot: [-Math.sin(a) * d * 24 + 90, 0, 0] }, () => { b.cyl(0.24, h * 0.7, { seg: 5, at: [0, h * 0.35, 0], mat: 'glass', bias: 1, crease: 6 }); b.cyl(0.24, h * 0.35, { r2: 0.02, seg: 5, at: [0, h * 0.87, 0], mat: 'energy', crease: 6 }); });
      }
      if (p.rind) b.radial(7, (i) => b.box([1.3, 0.8, 1.1], { at: [0, 1.75, 0], rot: [i % 2 ? 14 : -8, 0, i * 5], mat: i % 2 ? 'primary' : 'tertiary', bevel: 0.24 }), { axis: 'z' });
      b.flare({ at: [0, 0, 1.4], r: 2.4, color: 'energy' });
    }, p.size);
  },
});
