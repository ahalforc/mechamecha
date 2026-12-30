import { PROFILE, definePart, hub, piston, range, toggle } from '#engine';
import { waist } from '../_rig.ts';
import { slab } from '../_shapes.ts';

export const paladinPelvis = definePart({
  id: 'pelvis.paladin',
  kind: 'pelvis',
  name: 'PALADIN',
  blurb: 'Wide open at the sides. It is the only one of its size that can kneel.',
  tags: ['paladin'],
  stats: { mass: 13, armor: 14, mobility: 6 },
  params: { width: range('Hip width', 0.85, 1.35, 1.05), point: range('Point', 0.5, 1.6, 1), lamp: toggle('Belt light', true) },
  build(b, p) {
    const w = p.width, h = p.point;
    waist(b, () => {
      b.cyl(0.42, 0.26, { mat: 'joint', seg: 18, bevel: 0.05, panel: 0 });
      b.loft(PROFILE.oct, [[-0.12, 0.94, 0.84], [-0.4, 1.2, 0.94], [-0.8, 0.9, 0.76], [-1.04, 0.44, 0.44]], { mat: 'frame' });
      // Belt: a V, white over grey, with a light in the buckle.
      b.mirror((s) => {
        b.prism([[0.0, -0.3], [0.7 * w, 0.02], [0.8 * w, -0.24], [0.5 * w, -0.52], [0.12, -0.72 - 0.4 * h], [0.0, -0.74 - 0.46 * h]], 0.2, { at: [0, 0, 0.48], rot: [6, 10, 0], mat: 'primary', bevel: 0.055 });
        b.prism([[0.04, -0.5], [0.4 * w, -0.3], [0.36 * w, -0.46], [0.04, -0.72]], 0.08, { at: [0, 0, 0.59], rot: [6, 10, 0], mat: 'tertiary', bevel: 0.02, panel: 0 });
        hub(b, 0.36, 0.56 * w, { at: [0.64 * w, -0.58, 0], cap: 'secondary' });
        piston(b, [0.3, 0, -0.34], [0.78 * w, -0.46, -0.32], 0.065);
        b.socket(`leg.${s}`, { at: [0.9 * w, -0.58, 0], accepts: 'leg', label: `Leg ${s}`, default: 'leg.paladin', optional: false });
        b.socket(`skirt.${s}`, { at: [1.0 * w, -0.1, 0], accepts: 'skirt', label: `Side skirt ${s}` });
      });
      b.box([0.26, 0.2, 0.12], { at: [0, -0.24, 0.6], mat: 'secondary', bevel: 0.04, panel: 0 });
      if (p.lamp) b.box([0.16, 0.1, 0.06], { at: [0, -0.24, 0.66], mat: 'light', bevel: 0.02, panel: 0 });
      slab(b, [0.6, 0.64, 0.24], { at: [0, -0.46, -0.48], mat: 'primary', cut: 0.12 });
    });
  },
});
