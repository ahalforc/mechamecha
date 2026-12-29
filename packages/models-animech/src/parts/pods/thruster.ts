import { definePart, nozzle, range } from '#engine';
import { SHELL, cap, slab } from '../_shape.ts';

export const thrusterPod = definePart({
  id: 'pod.thruster', kind: 'pod', name: 'SECOND WIND',
  blurb: 'For when four legs are not enough of an argument.',
  tags: ['swift', 'feline', 'canine', 'winged'],
  stats: { mass: 3, armor: 2, thrust: 18, mobility: 9 },
  params: { size: range('Size', 0.7, 1.4, 1), fin: range('Fin', 0, 1.6, 1) },
  build(b, p) {
    const s = p.size;
    cap(b, 0.36, { at: [0.1, 0, 0], depth: 0.45, mat: 'joint' });
    b.group({ at: [0.55, 0, -0.1], rot: [6, 0, 0], scale: s }, () => {
      b.loft(SHELL, [[1.1, 0.3, 0.35], [0.6, 0.72, 0.8], [-0.4, 0.9, 1.0], [-0.95, 0.7, 0.78]], { axis: 'z', mat: 'primary' });
      if (p.fin > 0.05) slab(b, [[0.3, 0.35], [-0.6, 0.5 + 0.6 * p.fin], [-1.6, 0.6 + 0.8 * p.fin], [-0.8, 0.3]], 0.1, 0.14, { mat: 'tertiary', panel: 0 });
      nozzle(b, 0.34, 0.7, { at: [0, 0, -0.85], flame: 3 });
    });
  },
});
