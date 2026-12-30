import { definePart, range, squircle, toggle, vent } from '#engine';
import { line, slab } from '../_shapes.ts';

export const paladinShoulder = definePart({
  id: 'shoulder.paladin',
  kind: 'shoulder',
  name: 'WING PAULDRON',
  blurb: 'An intake drum with a flat wing beyond it. It breathes in through the top.',
  tags: ['paladin'],
  stats: { mass: 8, armor: 16, thrust: 14, mobility: 2 },
  params: { size: range('Size', 0.75, 1.35, 1), wing: range('Wing length', 0.4, 1.7, 1), drum: toggle('Intake drum', true), trim: toggle('Painted edges', true) },
  build(b, p) {
    const l = p.wing;
    b.group({ scale: p.size }, () => {
      b.loft(squircle(3.4, 18), [[-0.56, 0.86, 0.98, 0.04, 0], [-0.4, 1.0, 1.16, 0.04, 0], [0.44, 0.98, 1.14, 0.04, 0], [0.62, 0.8, 0.94, 0.04, 0]], { mat: 'primary', crease: 42 });
      slab(b, [0.92, 0.3, 1.24], { at: [0.04, 0.3, 0], mat: 'secondary', cut: 0.05, top: 0.98, low: 0.98 });
      vent(b, [0.56, 0.2], { at: [0.04, 0.3, 0.62], slats: 2 });
      b.box([0.6, 0.2, 0.14], { at: [0.06, -0.42, 0.54], mat: 'dark', bevel: 0.05, panel: 0 });
      if (p.drum) {
        b.pipe(0.42, 0.34, 0.16, { at: [0.04, 0.68, 0], mat: 'joint', seg: 20, panel: 0 });
        b.cyl(0.35, 0.06, { at: [0.04, 0.65, 0], mat: 'dark', seg: 20, panel: 0 });
        b.joint('fan', { at: [0.04, 0.7, 0], axis: 'y', spin: 120, hidden: true }, () => { b.radial(7, () => b.box([0.09, 0.025, 0.28], { at: [0, 0, 0.18], rot: [0, 0, 28], mat: 'steel', bevel: 0, panel: 0 }), { axis: 'y' }); b.cyl(0.08, 0.06, { mat: 'tertiary', seg: 10, panel: 0 }); });
      }
      // The wing: flat on top, cut away below.
      b.group({ at: [0.5, 0.5, 0] }, () => {
        b.prism([[0, 0.08], [1.1 * l, 0.12], [1.16 * l, 0.02], [0.72 * l, -0.18], [0.34 * l, -0.7], [0, -0.78]], 1.02, { mat: 'white', bevel: 0.07 });
        if (p.trim) for (const s of [1, -1]) b.group({ at: [0, 0, 0.5 * s], rot: [0, s > 0 ? 0 : 180, 0], scale: [1, 1, 1] }, () => { const f = s; line(b, [0.06 * f, -0.64], [0.3 * l * f, -0.58], 0.02, { mat: 'tertiary', w: 0.09 }); line(b, [0.3 * l * f, -0.58], [0.68 * l * f, -0.1], 0.02, { mat: 'tertiary', w: 0.09 }); line(b, [0.68 * l * f, -0.1], [1.06 * l * f, 0.06], 0.02, { mat: 'tertiary', w: 0.07 }); });
        b.decal('emblem', [0.34, 0.34], { at: [0.7 * l, 0.115, 0], rot: [-90, 0, 0], mat: 'tertiary' });
        b.box([0.05, 0.05, 0.05], { at: [1.14 * l, 0.06, 0.4], mat: 'glow', bevel: 0, panel: 0 });
      });
    });
  },
});
