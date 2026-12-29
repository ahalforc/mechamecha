import { definePart, nozzle, range, strip } from '#engine';
import { SHELL, cap } from '../_shape.ts';
import { wing } from './_rig.ts';

export const jetWing = definePart({
  id: 'wing.jet', kind: 'wing', name: 'PAPER PLANE',
  blurb: 'Hard wings with a cutting edge along the front. Folds up small, for something that ends arguments at Mach two.',
  tags: ['winged', 'swift'],
  stats: { mass: 8, armor: 9, firepower: 14, mobility: 8, thrust: 32 },
  params: { span: range('Span', 0.75, 1.3, 1), feathers: range('Feathers', 2, 5, 4), sweep: range('Sweep', 0.5, 1.6, 1) },
  build(b, p) {
    const w = 3.0 * p.span, l = 6.2 * p.span, s = p.sweep, n = p.feathers;
    wing(b, {
      wrist: w,
      inner: () => {
        cap(b, 0.62, { at: [0.1, 0, 0], depth: 0.7 });
        b.loft(SHELL, [[0, 0.8, 1.6, 0, -0.4], [w * 0.5, 0.62, 1.9, 0, -0.5], [w + 0.1, 0.5, 1.7, 0, -0.45]].map(([t, hi, wi, , oz]) => [t!, wi!, hi!, oz!, 0] as const), { axis: 'x', mat: 'primary' });
        b.group({ at: [w * 0.5, -0.5, -0.2] }, () => { b.loft(SHELL, [[1.3, 0.35, 0.35], [0.7, 0.85, 0.8], [-0.8, 0.8, 0.75]], { axis: 'z', mat: 'secondary' }); nozzle(b, 0.34, 0.7, { at: [0, 0, -0.75], flame: 3.6 }); });
        strip(b, [w * 0.6, 0.14], { at: [w * 0.5, 0.34, -0.4], rot: [-90, 0, 0] });
      },
      outer: () => {
        cap(b, 0.46, { rot: [0, 0, 90], depth: 0.6 });
        for (let i = 0; i < n; i++) {
          const k = 1 - i * 0.17, z = -i * 0.62, y = -i * 0.09;
          b.group({ at: [0, y, z] }, () => {
            b.prism([[-0.1, 0.42], [l * 0.55 * k, 0.1 - 0.5 * s], [l * k, -0.6 - 1.5 * s], [l * 0.94 * k, -1.0 - 1.6 * s], [l * 0.45 * k, -0.9 - 0.4 * s], [-0.1, -0.5]], 0.17, { axis: 'y', mat: i % 2 ? 'secondary' : 'primary', bevel: 0.05 });
            if (!i) b.prism([[0.2, 0.42], [l * 0.55, 0.16 - 0.5 * s], [l * 1.02, -0.6 - 1.55 * s], [l * 0.56, 0.4 - 0.5 * s], [0.2, 0.62]], 0.11, { axis: 'y', mat: 'energy', bevel: 0.02, panel: 0 });
          });
        }
        b.muzzle({ at: [0.4, 0, 0.3], rot: [0, 90, 0], shot: 'slash', style: 'wing', len: 6, rate: 0.6, size: 2.2 });
      },
    });
  },
});
