import { bolts, choice, definePart, hatch, hose, piston, range, toggle } from '#engine';
import { armRig, hand } from '../_rig.ts';
import { ladder, slab } from '../_shapes.ts';

export const titanArm = definePart({
  id: 'arm.titan',
  kind: 'arm',
  name: 'TITAN',
  blurb: 'The forearm alone weighs more than a mech. Both of them know how to use it.',
  tags: ['titan'],
  stats: { mass: 20, armor: 24, strength: 40 },
  params: {
    length: range('Length', 0.85, 1.2, 1), bulk: range('Bulk', 0.8, 1.3, 1), fist: range('Fist', 1.2, 2.1, 1.7),
    elbow: choice('Elbow', ['spur', 'bolt', 'none'], 'spur'), marks: toggle('Hazard marks', true),
  },
  build(b, p) {
    const up = 1.7 * p.length, low = 1.95 * p.length, k = p.bulk;
    armRig(b, {
      up, spread: 18, plate: 'shoulder.titan', plateAt: [0.16, 0.22, 0],
      shoulder: () => { b.sphere(0.5 * k, { mat: 'joint', panel: 0 }); b.cyl(0.4 * k, 1.0 * k, { axis: 'x', mat: 'frame', seg: 16, bevel: 0.06, panel: 0 }); },
      upper: () => {
        b.cyl(0.34 * k, up - 0.1, { at: [0, -up / 2, 0], mat: 'frame', seg: 14, panel: 0 });
        slab(b, [0.94 * k, 0.72, 1.0 * k], { at: [0.05, -0.82, 0], mat: 'secondary', cut: 0.14 });
        slab(b, [0.3 * k, 0.6, 0.76 * k], { at: [0.5 * k, -0.8, 0.02], mat: 'primary', cut: 0.1 });
        for (const z of [-0.4, 0.4]) piston(b, [-0.1, -0.36, z * k], [-0.06, -up + 0.02, z * k], 0.1);
        hose(b, [-0.26, -0.3, 0.4 * k], [-0.2, -up + 0.1, 0.44 * k], [-0.2, 0, 0.2], 0.05, 'primary');
      },
      fore: () => {
        b.cyl(0.46 * k, 0.86 * k, { axis: 'x', mat: 'joint', seg: 18, bevel: 0.06, panel: 0 });
        b.cyl(0.3 * k, 1.0 * k, { axis: 'x', mat: 'gold', seg: 14, bevel: 0.04, panel: 0 });
        b.cyl(0.36 * k, low - 0.2, { at: [0, -low / 2, 0], mat: 'frame', seg: 12, panel: 0 });
        // Forearm: a tall outer block that rises past the elbow, and a shorter one inside.
        b.prism([[-0.52 * k, 0.62], [0.1, 0.36], [0.56 * k, -0.1], [0.7 * k, -0.7], [0.56 * k, -low + 0.28], [-0.46 * k, -low + 0.18], [-0.68 * k, -0.8], [-0.66 * k, 0.2]], 0.4 * k, { axis: 'x', at: [0.44 * k, 0, 0], rot: [0, 0, 3], mat: 'primary', bevel: 0.13 });
        slab(b, [0.96 * k, 1.04 * p.length, 1.16 * k], { at: [0, -0.98 * p.length, 0.02], mat: 'primary', cut: 0.2, low: 0.76 });
        slab(b, [0.6 * k, 0.5, 0.3], { at: [0.02, -0.74, 0.6 * k], mat: 'secondary', cut: 0.1 });
        hatch(b, [0.4 * k, 0.32], { at: [0.02, -0.74, 0.76 * k], mat: 'secondary' });
        if (p.elbow === 'spur') b.prism([[-0.3 * k, 0.5], [-0.7 * k, 0.94], [-0.74 * k, 0.1], [-0.6 * k, -0.4]], 0.28 * k, { axis: 'x', at: [0.46 * k, 0, 0], mat: 'primary', bevel: 0.07 });
        if (p.elbow === 'bolt') { b.cyl(0.17, 0.7, { axis: 'z', at: [0.1, -0.2, -0.76 * k], mat: 'dark', seg: 12, bevel: 0.03, panel: 0 }); b.cyl(0.23, 0.16, { axis: 'z', at: [0.1, -0.2, -1.04 * k], mat: 'joint', seg: 12, bevel: 0.03, panel: 0 }); }
        b.cyl(0.15 * k, 0.5, { axis: 'x', at: [0.62 * k, -low * 0.74, 0.0], mat: 'dark', seg: 12, bevel: 0.03, panel: 0 });
        bolts(b, [[-0.34, -0.3], [0.3, -0.24], [-0.32, -0.9], [0.34, -0.9]], 0.045, { at: [0.655 * k, 0, 0], rot: [0, 90, 0] });
        if (p.marks) b.decal('warning', [0.36, 0.36], { at: [0.66 * k, -0.6, 0.0], rot: [0, 90, 0], mat: 'hazard' });
        ladder(b, 0.9 * p.length, { at: [0.0, -1.5 * p.length, -0.6 * k], rot: [0, 180, 0] });
        b.cyl(0.32 * k, 0.3, { at: [0, -low + 0.12, 0], mat: 'joint', seg: 14, panel: 0 });
        b.socket('battery', { at: [0.66 * k, -1.0 * p.length, 0], accepts: 'battery', label: 'Forearm battery' });
        b.group({ at: [0, -low, 0] }, () => hand(b, { size: p.fist, claw: true, plate: 'secondary' }));
      },
    });
  },
});
