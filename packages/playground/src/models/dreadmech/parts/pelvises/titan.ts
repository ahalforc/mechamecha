import { PROFILE, bolts, definePart, hose, hub, piston, range, toggle } from '#engine';
import { waist } from '../_rig.ts';
import { slab } from '../_shapes.ts';

export const titanPelvis = definePart({
  id: 'pelvis.titan',
  kind: 'pelvis',
  name: 'TITAN',
  blurb: 'Two bearings from an excavator and a slab in front of them.',
  tags: ['titan'],
  stats: { mass: 22, armor: 28 },
  params: { width: range('Hip width', 0.9, 1.35, 1.08), slab: range('Front slab', 0.5, 1.5, 1), marks: toggle('Hazard marks', true) },
  build(b, p) {
    const w = p.width, h = p.slab;
    waist(b, () => {
      b.cyl(0.66, 0.3, { mat: 'joint', seg: 20, bevel: 0.06, panel: 0 });
      b.loft(PROFILE.block, [[-0.14, 1.3, 1.1], [-0.42, 1.66, 1.2], [-0.9, 1.3, 1.0], [-1.2, 0.7, 0.66]], { mat: 'frame' });
      slab(b, [0.86, 1.1 * h, 0.44], { at: [0, -0.24 - 0.42 * h, 0.62], rot: [6, 0, 0], mat: 'primary', cut: 0.16, low: 0.66 });
      slab(b, [0.5, 0.36, 0.3], { at: [0, -0.24, 0.82], rot: [6, 0, 0], mat: 'secondary', cut: 0.08 });
      slab(b, [0.8, 0.8, 0.34], { at: [0, -0.56, -0.62], mat: 'primary', cut: 0.14 });
      if (p.marks) b.decal('stripes', [0.6, 0.12], { at: [0, -0.52 - 0.2 * h, 0.87], rot: [6, 0, 0], mat: 'hazard' });
      bolts(b, [[-0.28, 0], [0.28, 0]], 0.045, { at: [0, -0.6 * h - 0.2, 0.86] });
      b.mirror((s) => {
        hub(b, 0.46, 0.7 * w, { at: [0.72 * w, -0.62, 0], cap: 'gold' });
        piston(b, [0.46, -0.06, 0.44], [0.92 * w, -0.46, 0.42], 0.09);
        slab(b, [0.44, 0.5, 0.36], { at: [0.66 * w, -0.3, 0.6], rot: [4, 16, 10], mat: 'primary', cut: 0.1 });
        hose(b, [0.4, 0, -0.5], [0.9 * w, -0.6, -0.42], [0.1, 0.1, -0.24], 0.05, 'primary');
        b.socket(`leg.${s}`, { at: [1.0 * w, -0.62, 0], accepts: 'leg', label: `Leg ${s}`, default: 'leg.titan', optional: false });
        b.socket(`skirt.${s}`, { at: [1.2 * w, -0.16, 0], accepts: 'skirt', label: `Side skirt ${s}` });
      });
    });
  },
});
