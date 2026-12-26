import { PROFILE, bolts, definePart, hose, piston, range, toggle } from '#engine';
import { waist } from './_waist.ts';

export const goliathPelvis = definePart({
  id: 'pelvis.goliath',
  kind: 'pelvis',
  name: 'KEYSTONE',
  blurb: 'A slab, two trunnions and all the plumbing that did not fit anywhere else.',
  tags: ['goliath'],
  stats: { mass: 10, armor: 20, mobility: 1 },
  params: {
    width: range('Hip width', 0.95, 1.5, 1.2),
    slab: range('Front slab', 0.5, 1.5, 1),
    cables: range('Loose cables', 0, 5, 3, 1),
    marks: toggle('Hazard marks', true),
  },
  build(b, p) {
    const w = p.width, h = p.slab;
    waist(b, () => {
      b.cyl(0.44, 0.22, { mat: 'joint', seg: 18, bevel: 0.04, panel: 0 });
      b.cyl(0.36, 0.3, { at: [0, -0.14, 0], mat: 'frame', seg: 14, panel: 0 });
      b.loft(PROFILE.block, [[-0.12, 0.9, 0.7], [-0.34, 1.1, 0.8], [-0.7, 0.9, 0.66], [-0.92, 0.5, 0.46]], { mat: 'frame' });
      // Codpiece: one honest slab.
      b.prism([[-0.34, 0.06], [0.34, 0.06], [0.42, -0.2], [0.38, -0.9 * h], [0.2, -1.12 * h], [-0.2, -1.12 * h], [-0.38, -0.9 * h], [-0.42, -0.2]], 0.34, { at: [0, -0.06, 0.4], rot: [5, 0, 0], mat: 'white', bevel: 0.08 });
      b.box([0.36, 0.05, 0.04], { at: [0, -0.3, 0.6], rot: [5, 0, 0], mat: 'dark', bevel: 0.01, panel: 0 });
      if (p.marks) b.box([0.18, 0.05, 0.05], { at: [0.12, -0.2, 0.585], rot: [5, 0, 0], mat: 'hazard', bevel: 0.01, panel: 0 });
      bolts(b, [[-0.26, -0.7 * h], [0.26, -0.7 * h]], 0.035, { at: [0, 0, 0.55] });
      b.prism([[-0.3, -0.1], [0.3, -0.1], [0.36, -0.5], [0.16, -0.84], [-0.16, -0.84], [-0.36, -0.5]], 0.2, { at: [0, 0, -0.42], mat: 'primary', bevel: 0.06 });
      b.mirror(() => {
        b.cyl(0.34, 0.5 * w, { axis: 'x', at: [0.44 * w, -0.52, 0], mat: 'joint', seg: 16, bevel: 0.05, panel: 0 });
        b.cyl(0.25, 0.6 * w, { axis: 'x', at: [0.44 * w, -0.52, 0], mat: 'gold', seg: 12, bevel: 0.03, panel: 0 });
        piston(b, [0.3, -0.08, 0.26], [0.6 * w, -0.4, 0.28], 0.065);
        piston(b, [0.3, -0.08, -0.26], [0.6 * w, -0.4, -0.28], 0.065);
      });
      for (let i = 0; i < p.cables; i++) hose(b, [0.3 + i * 0.06, 0.0, 0.3 - i * 0.12], [0.56 * w, -0.62, 0.34 - i * 0.18], [0.24, 0.04 - i * 0.06, 0.26], 0.028, i === 1 ? 'hazard' : 'dark');
      b.mirror((s) => b.socket(`leg.${s}`, { at: [0.7 * w, -0.52, 0], accepts: 'leg', label: `Leg ${s}`, default: 'leg.goliath', optional: false }));
      b.mirror((s) => b.socket(`hip.${s}`, { at: [0.9 * w, -0.14, -0.04], accepts: 'hip', label: `Side skirt ${s}` }));
      b.socket('tail', { at: [0, -0.35, -0.5], accepts: 'tail', label: 'Tail', trails: true });
    });
  },
});
