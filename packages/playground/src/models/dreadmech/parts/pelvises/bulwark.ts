import { PROFILE, definePart, hub, piston, range, toggle } from '#engine';
import { waist } from '../_rig.ts';
import { line, slab } from '../_shapes.ts';

export const bulwarkPelvis = definePart({
  id: 'pelvis.bulwark',
  kind: 'pelvis',
  name: 'BULWARK',
  blurb: 'Narrow, so that the legs can take long steps. Everything soft is behind the keel plate.',
  tags: ['bulwark'],
  stats: { mass: 16, armor: 20, mobility: 3 },
  params: { width: range('Hip width', 0.85, 1.3, 1), keel: range('Keel plate', 0.5, 1.6, 1), lines: toggle('Edge lines', true) },
  build(b, p) {
    const w = p.width, h = p.keel;
    waist(b, () => {
      b.cyl(0.5, 0.26, { mat: 'joint', seg: 18, bevel: 0.05, panel: 0 });
      b.loft(PROFILE.block, [[-0.12, 1.1, 0.9], [-0.34, 1.3, 0.96], [-0.86, 1.0, 0.8], [-1.1, 0.5, 0.5]], { mat: 'frame' });
      b.prism([[-0.4, 0.0], [0.4, 0.0], [0.48, -0.3], [0.2, -1.2 * h], [-0.2, -1.2 * h], [-0.48, -0.3]], 0.26, { at: [0, -0.08, 0.52], rot: [6, 0, 0], mat: 'primary', bevel: 0.07 });
      if (p.lines) { line(b, [-0.42, -0.4], [-0.18, -1.14 * h], 0.64, {}); line(b, [0.42, -0.4], [0.18, -1.14 * h], 0.64, {}); }
      slab(b, [0.7, 0.7, 0.26], { at: [0, -0.5, -0.5], mat: 'primary', cut: 0.1 });
      b.mirror((s) => {
        hub(b, 0.38, 0.6 * w, { at: [0.62 * w, -0.6, 0], cap: 'secondary' });
        b.prism([[0.34, -0.1], [0.78 * w, -0.18], [0.84 * w, -0.5], [0.46, -0.74]], 0.24, { at: [0, 0, 0.46], rot: [0, 14, 0], mat: 'primary', bevel: 0.05 });
        piston(b, [0.4, -0.04, -0.3], [0.8 * w, -0.5, -0.32], 0.07);
        b.socket(`leg.${s}`, { at: [0.88 * w, -0.6, 0], accepts: 'leg', label: `Leg ${s}`, default: 'leg.bulwark', optional: false });
        b.socket(`skirt.${s}`, { at: [1.02 * w, -0.14, 0], accepts: 'skirt', label: `Side skirt ${s}` });
      });
    });
  },
});
