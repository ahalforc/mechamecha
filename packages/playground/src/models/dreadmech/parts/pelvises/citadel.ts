import { PROFILE, definePart, greeble, hub, piston, range, toggle } from '#engine';
import { waist } from '../_rig.ts';
import { ports, rail, slab } from '../_shapes.ts';

export const citadelPelvis = definePart({
  id: 'pelvis.citadel',
  kind: 'pelvis',
  name: 'CITADEL',
  blurb: 'The lower wall. The main gate is at the front, and it is kept shut.',
  tags: ['citadel'],
  stats: { mass: 26, armor: 34, mobility: -3 },
  params: { width: range('Hip width', 0.95, 1.4, 1.15), gate: range('Gate', 0.6, 1.4, 1), crew: toggle('Gangways', true) },
  build(b, p) {
    const w = p.width, g = p.gate;
    waist(b, () => {
      b.cyl(0.78, 0.34, { mat: 'joint', seg: 22, bevel: 0.07, panel: 0 });
      b.loft(PROFILE.block, [[-0.16, 1.6, 1.3], [-0.46, 2.0, 1.44], [-0.94, 1.5, 1.2], [-1.24, 0.8, 0.8]], { mat: 'frame' });
      slab(b, [1.0 * g, 1.2 * g, 0.4], { at: [0, -0.26 - 0.44 * g, 0.72], rot: [5, 0, 0], mat: 'primary', cut: 0.18, low: 0.7 });
      b.prism([[-0.24, -0.74], [0.24, -0.74], [0.24, -0.3], [0.12, -0.14], [-0.12, -0.14], [-0.24, -0.3]].map(([x, y]) => [x! * g, y! * g] as const), 0.08, { at: [0, 0, 0.93], rot: [5, 0, 0], mat: 'dark', bevel: 0.02, panel: 0 });
      b.row(3, [0.13 * g, 0, 0], () => b.box([0.03, 0.5 * g, 0.05], { at: [0, -0.46 * g, 0.98], rot: [5, 0, 0], mat: 'steel', bevel: 0, panel: 0 }));
      b.box([0.07, 0.07, 0.05], { at: [0, 0.04, 0.9], mat: 'light', bevel: 0, panel: 0 });
      greeble(b, [1.2, 0.7], { at: [0, -0.6, -0.68], rot: [0, 180, 0], unit: 0.2, height: 0.14, lights: 0.15 });
      b.mirror((s) => {
        hub(b, 0.5, 0.76 * w, { at: [0.76 * w, -0.66, 0], cap: 'secondary' });
        slab(b, [0.6, 0.56, 0.34], { at: [0.76, -0.34, 0.66], rot: [2, 18, 6], mat: 'white', cut: 0.1 });
        ports(b, 0.36, 4, { at: [0.8, -0.32, 0.86], rot: [2, 18, 6] });
        piston(b, [0.56, -0.04, -0.5], [1.0 * w, -0.52, -0.42], 0.1);
        if (p.crew) rail(b, [[0.5, -0.02, 0.86], [1.0, -0.02, 0.66], [1.0, -0.02, 0]], {});
        b.socket(`leg.${s}`, { at: [1.04 * w, -0.66, 0], accepts: 'leg', label: `Leg ${s}`, default: 'leg.citadel', optional: false });
        b.socket(`skirt.${s}`, { at: [1.26 * w, -0.16, 0], accepts: 'skirt', label: `Side skirt ${s}` });
      });
    });
  },
});
