import { definePart, nozzle, range, toggle } from '#engine';
import { ladder, line, ports, slab } from '../_shapes.ts';

export const finBack = definePart({
  id: 'back.fin',
  kind: 'back',
  name: 'BANNER BLADE',
  blurb: 'One tall blade behind the head. It radiates heat, and it tells everybody where to rally.',
  tags: ['paladin'],
  stats: { mass: 10, thrust: 90, sensors: 12, mobility: 3 },
  params: { height: range('Height', 1.6, 4.4, 3), width: range('Width', 0.6, 1.5, 1), count: range('Blades', 1, 3, 1, 1), lit: toggle('Lit seam', true) },
  build(b, p) {
    const h = p.height, w = p.width;
    slab(b, [1.2, 1.5, 0.6], { at: [0, 0, -0.28], mat: 'primary', cut: 0.14 });
    slab(b, [0.6, 1.0, 0.4], { at: [0, 0.1, -0.62], mat: 'secondary', cut: 0.1 });
    ports(b, 0.4, 4, { at: [0, 0.3, -0.83], rot: [0, 180, 0] });
    ladder(b, 0.8, { at: [0, -0.56, -0.83], rot: [0, 180, 0] });
    const blade = (len: number) => {
      b.prism([[-0.16 * w, 0], [0.2 * w, 0], [0.24 * w, len * 0.5], [0.1 * w, len], [-0.06 * w, len * 0.97], [-0.3 * w, len * 0.62], [-0.3 * w, len * 0.2]], 0.14, { axis: 'x', mat: 'white', bevel: 0.045 });
      b.prism([[-0.3 * w, len * 0.22], [-0.2 * w, len * 0.2], [-0.18 * w, len * 0.66], [-0.3 * w, len * 0.64]], 0.18, { axis: 'x', mat: 'tertiary', bevel: 0.03, panel: 0 });
      if (p.lit) b.box([0.16, len * 0.5, 0.03], { at: [0, len * 0.44, 0.06 * w], mat: 'glow', bevel: 0, panel: 0 });
      b.box([0.24, 0.5, 0.5 * w], { at: [0, 0.1, 0], mat: 'joint', bevel: 0.05, panel: 0 });
    };
    b.group({ at: [0, 0.6, -0.52], rot: [-4, 0, 0] }, () => blade(h));
    if (p.count > 1) b.mirror(() => b.group({ at: [0.46, 0.5, -0.48], rot: [-10, 0, -20] }, () => blade(h * 0.62)));
    if (p.count > 2) b.mirror(() => b.group({ at: [0.62, 0.2, -0.46], rot: [-14, 0, -46] }, () => blade(h * 0.42)));
    b.mirror(() => { nozzle(b, 0.27, 0.5, { at: [0.42, -0.6, -0.5], rot: [-60, 0, 0], flame: 2.4 }); b.group({ at: [0.605, 0, -0.28], rot: [0, 90, 0] }, () => line(b, [-0.2, 0.5], [0.2, 0.1], 0, { mat: 'tertiary', w: 0.08 })); });
  },
});
