import { definePart, lens, range } from '#engine';
import { SHELL, cap, slab } from '../_shape.ts';

export const barrierPod = definePart({
  id: 'pod.barrier', kind: 'pod', name: 'PERSONAL SPACE',
  blurb: 'Field emitter. Whatever arrives has to wait outside.',
  tags: ['feline', 'hulk', 'winged', 'tyrant'],
  stats: { mass: 3, armor: 12, power: -10 },
  params: { size: range('Emitter', 0.7, 1.4, 1), field: range('Field', 1.6, 4, 2.8, 0.1) },
  build(b, p) {
    const s = p.size;
    cap(b, 0.36, { at: [0.1, 0, 0], depth: 0.45, mat: 'joint' });
    b.group({ at: [0.45, 0, 0] }, () => {
      b.loft(SHELL, [[-0.9 * s, 0.4, 0.7 * s], [0, 0.6, 1.3 * s], [0.9 * s, 0.4, 0.7 * s]], { axis: 'z', mat: 'joint' });
      slab(b, [[-1.1 * s, 0.1], [-0.5 * s, 1.0 * s], [0.7 * s, 0.8 * s], [1.3 * s, -0.1], [0.4 * s, -0.8 * s], [-0.7 * s, -0.7 * s]], 0.26, 0.26, { mat: 'primary', inner: 'tertiary' });
      lens(b, 0.34 * s, { at: [0.5, 0, 0], rot: [0, 90, 0], color: 'glow' });
      b.shield({ at: [0.6, 0, 0], rot: [0, 90, 0], r: p.field, arc: 58, color: 'glow' });
    });
  },
});
