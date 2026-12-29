import { definePart, range } from '#engine';
import { SHELL, cap } from '../_shape.ts';

export const vulcanPod = definePart({
  id: 'pod.vulcan', kind: 'pod', name: 'SIDE CONVERSATION',
  blurb: 'Talks without pause to anybody who comes close.',
  tags: ['swift', 'feline', 'saurian'],
  stats: { mass: 2.5, armor: 2, firepower: 16 },
  params: { length: range('Barrel length', 0.9, 2.2, 1.4), barrels: range('Barrels', 3, 6, 4) },
  build(b, p) {
    cap(b, 0.36, { at: [0.1, 0, 0], depth: 0.45, mat: 'joint' });
    b.joint('podPitch', { at: [0.5, 0, 0], axis: 'x', min: -50, max: 30, aim: 'pitch', label: 'Pod pitch' }, () => {
      b.loft(SHELL, [[-0.9, 0.5, 0.6], [-0.2, 0.72, 0.85], [0.5, 0.6, 0.68]], { axis: 'z', mat: 'primary' });
      b.cyl(0.36, 0.5, { axis: 'x', at: [0, -0.4, -0.35], seg: 12, bevel: 0.06, mat: 'secondary' });
      b.joint('podSpin', { at: [0, 0, 0.5], axis: 'z', fireSpin: 1000, hidden: true }, () => {
        b.radial(p.barrels, () => b.cyl(0.06, p.length, { axis: 'z', at: [0, 0.16, p.length / 2], seg: 6, mat: 'steel', panel: 0 }), { axis: 'z' });
        for (const t of [0.2, 0.95]) b.cyl(0.24, 0.1, { axis: 'z', at: [0, 0, p.length * t], seg: 10, mat: 'frame', panel: 0 });
      });
      b.muzzle({ at: [0, 0, 0.6 + p.length], shot: 'shell', rate: 7, size: 0.38 });
    });
  },
});
