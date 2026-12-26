import { definePart, range, toggle } from '#engine';
import { FLESH, horn, flesh } from '../_shape.ts';

export const broodDorsal = definePart({
  id: 'dorsal.brood', kind: 'dorsal', name: 'NURSERY',
  blurb: 'Eight eggs. Seven are warm.',
  tags: ['abyssal', 'carapace', 'brood'],
  stats: { mass: 8, vigor: 10, dread: 16 },
  params: { eggs: range('Eggs', 3, 10, 7), size: range('Size', 0.7, 1.4, 1), claws: toggle('Holding claws', true) },
  build(b, p) {
    flesh(b, () => {
      b.loft(FLESH, [[-0.6, 4.0, 4.8], [0.3, 3.4, 4.2]], { mat: 'secondary' });
      for (let i = 0; i < p.eggs; i++) {
        const a = i * 2.399, d = Math.sqrt(i / p.eggs) * 1.9, r = p.size * (1.0 - (i % 3) * 0.14);
        b.joint(`egg${i}`, { at: [Math.sin(a) * d, 0.75 + (2 - d) * 0.45, Math.cos(a) * d * 1.15], slide: 'y', min: -1, max: 1, sway: [0.09, 0.5, i * 0.17], hidden: true }, () => { b.sphere(r, { squash: [0.85, 1.12, 0.85], mat: i % 3 === 1 ? 'glow' : 'hazard', bias: i % 3 === 1 ? -0.7 : 0.2 }); b.sphere(r * 0.42, { at: [0, r * 0.7, r * 0.42], mat: 'dark', seg: 7, rows: 5 }); });
      }
      if (p.claws) b.mirror(() => { for (const z of [-1.6, 0, 1.6]) horn(b, [[1.9, -0.4, z, 0.42], [2.6, 1.2, z * 1.1, 0.32], [1.6, 2.6, z * 0.8, 0.03]], { mat: 'white', steps: 3, seg: 6 }); });
      b.flare({ at: [0, 1.8, 0], r: 2.2 });
    });
  },
});
