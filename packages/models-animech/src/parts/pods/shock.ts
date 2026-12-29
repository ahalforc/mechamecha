import { definePart, range } from '#engine';
import { SHELL, cap } from '../_shape.ts';

export const shockPod = definePart({
  id: 'pod.shock', kind: 'pod', name: 'KNOCK TWICE',
  blurb: 'Shock cannon. Pushes the air at people until they leave.',
  tags: ['hulk', 'feline', 'tyrant'],
  stats: { mass: 3, armor: 3, firepower: 18 },
  params: { bore: range('Bore', 0.7, 1.4, 1), length: range('Length', 0.7, 1.6, 1) },
  build(b, p) {
    const c = p.bore, l = p.length;
    cap(b, 0.42, { at: [0.1, 0, 0], depth: 0.5, mat: 'joint' });
    b.joint('podPitch', { at: [0.55, 0, 0], axis: 'x', min: -40, max: 30, aim: 'pitch', label: 'Pod pitch' }, () => {
      b.loft(SHELL, [[-1.2 * l, 0.6 * c, 0.7 * c], [-0.3, 0.95 * c, 1.15 * c], [0.9 * l, 0.85 * c, 1.0 * c]], { axis: 'z', mat: 'primary' });
      for (const y of [0.24, -0.24]) { b.pipe(0.24 * c, 0.16 * c, 0.9 * l, { axis: 'z', at: [0, y * c, 1.2 * l], seg: 10, mat: 'steel', panel: 0, flare: 1.3 }); b.cyl(0.15 * c, 0.05, { axis: 'z', at: [0, y * c, 1.4 * l], seg: 8, mat: 'heat', panel: 0 }); }
      b.muzzle({ at: [0, 0, 1.7 * l], shot: 'pulse', rate: 1.4, size: 1.1 * c });
    });
  },
});
