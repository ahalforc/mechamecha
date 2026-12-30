import { PROFILE, bellows, definePart, hub, piston, range, squircle, toggle } from '#engine';
import { armRig, hand } from '../_rig.ts';
import { line, slab } from '../_shapes.ts';

export const paladinArm = definePart({
  id: 'arm.paladin',
  kind: 'arm',
  name: 'PALADIN',
  blurb: 'Long, and open at the elbow. There is a hand at the end that can pick up a car without scratching it.',
  tags: ['paladin'],
  stats: { mass: 13, armor: 14, strength: 28, mobility: 4 },
  params: { length: range('Length', 0.85, 1.25, 1.05), bulk: range('Bulk', 0.8, 1.3, 1), fist: range('Fist', 1.1, 2, 1.45), turbine: toggle('Elbow turbine', true), trim: toggle('Painted edges', true) },
  build(b, p) {
    const up = 1.68 * p.length, low = 1.95 * p.length, k = p.bulk, soft = squircle(2.8, 18);
    armRig(b, {
      up, spread: 16, elbow: -18, plate: 'shoulder.paladin', plateAt: [0.1, 0.14, 0],
      shoulder: () => { b.sphere(0.42 * k, { mat: 'joint', panel: 0 }); },
      upper: () => {
        b.cyl(0.26 * k, up, { at: [0, -up / 2, 0], mat: 'frame', seg: 14, panel: 0 });
        b.loft(soft, [[-0.44, 0.56 * k, 0.62 * k], [-0.66, 0.78 * k, 0.84 * k], [-1.02 * p.length, 0.76 * k, 0.8 * k], [-1.2 * p.length, 0.56 * k, 0.6 * k]], { mat: 'primary', crease: 42 });
        if (p.trim) b.loft(soft, [[-1.0 * p.length, 0.8 * k, 0.84 * k], [-1.08 * p.length, 0.76 * k, 0.8 * k]], { mat: 'tertiary', crease: 42, panel: 0 });
        bellows(b, 0.32 * k, 0.4, 4, { at: [0, -up + 0.26, 0] });
      },
      fore: () => {
        hub(b, 0.34 * k, 0.66 * k, { cap: 'secondary' });
        if (p.turbine) b.group({ at: [0.1 * k, -0.06, -0.4 * k] }, () => { b.pipe(0.28 * k, 0.21 * k, 0.4, { axis: 'z', mat: 'secondary', seg: 16, panel: 0 }); b.cyl(0.2 * k, 0.08, { axis: 'z', at: [0, 0, -0.08], mat: 'dark', seg: 14, panel: 0 }); b.torus(0.13 * k, 0.02, { axis: 'z', at: [0, 0, -0.14], mat: 'heat', seg: 14, tube: 4, panel: 0 }); });
        bellows(b, 0.3 * k, 0.4, 4, { at: [0, -0.4, 0] });
        // Greave, long on the outside and pointed at the wrist.
        b.loft(PROFILE.plate, [[-0.5, 0.62 * k, 0.7 * k, 0.02, 0.02], [-0.72, 0.84 * k, 0.96 * k, 0.04, 0.02], [-1.3 * p.length, 0.78 * k, 0.86 * k, 0.04, 0.02], [-low + 0.16, 0.52 * k, 0.56 * k, 0.02, 0.02]], { mat: 'primary' });
        b.prism([[-0.4 * k, -0.34], [0.2 * k, -0.42], [0.44 * k, -0.8], [0.3 * k, -low + 0.3], [0.0, -low + 0.02], [-0.34 * k, -low + 0.5], [-0.5 * k, -0.8]], 0.12, { axis: 'x', at: [0.46 * k, 0, 0], rot: [0, 0, 4], mat: 'white', bevel: 0.04 });
        if (p.trim) b.group({ at: [0.53 * k, 0, 0], rot: [0, 90, 4] }, () => { line(b, [-0.3 * k, -0.86], [-0.2 * k, -low + 0.36], 0, { mat: 'tertiary', w: 0.07 }); line(b, [-0.3 * k, -0.86], [0.1 * k, -0.6], 0, { mat: 'tertiary', w: 0.07 }); });
        slab(b, [0.3 * k, 0.6, 0.12], { at: [0.0, -1.0 * p.length, 0.5 * k], rot: [3, 0, 0], mat: 'secondary', cut: 0.08 });
        piston(b, [-0.24 * k, -0.2, 0.24 * k], [-0.26 * k, -0.9, 0.3 * k], 0.06);
        b.cyl(0.22 * k, 0.22, { at: [0, -low + 0.08, 0], mat: 'joint', seg: 14, panel: 0 });
        b.socket('battery', { at: [0.54 * k, -1.0 * p.length, 0], accepts: 'battery', label: 'Forearm battery' });
        b.group({ at: [0, -low, 0] }, () => hand(b, { size: p.fist, plate: 'white' }));
      },
    });
  },
});
