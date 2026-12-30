import { bolts, definePart, range } from '#engine';
import { slab } from '../_shapes.ts';

export const blockKnee = definePart({
  id: 'knee.block', kind: 'knee', name: 'BUFFER', blurb: 'What it kneels on. Also what it opens warehouses with.',
  tags: ['titan', 'bulwark'], stats: { armor: 10, mass: 4 },
  params: { size: range('Size', 0.7, 1.4, 1), jut: range('Depth', 0.7, 1.7, 1) },
  build(b, p) {
    b.group({ scale: p.size }, () => {
      slab(b, [0.94, 0.7, 0.42 * p.jut], { at: [0, 0.04, 0.12 * p.jut], rot: [-6, 0, 0], mat: 'primary', cut: 0.14 });
      slab(b, [0.6, 0.36, 0.3 * p.jut], { at: [0, 0.04, 0.26 * p.jut], rot: [-6, 0, 0], mat: 'secondary', cut: 0.08 });
      bolts(b, [[-0.36, 0.2], [0.36, 0.2], [-0.36, -0.14], [0.36, -0.14]], 0.045, { at: [0, 0, 0.34 * p.jut] });
    });
  },
});
