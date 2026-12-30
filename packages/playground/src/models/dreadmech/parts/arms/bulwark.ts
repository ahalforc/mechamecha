import { bolts, definePart, hub, piston, range, toggle } from '#engine';
import { armRig, hand } from '../_rig.ts';
import { line, slab } from '../_shapes.ts';

export const bulwarkArm = definePart({
  id: 'arm.bulwark',
  kind: 'arm',
  name: 'BULWARK',
  blurb: 'Plates on all four sides with room between them, so that a hit on one stays with that one.',
  tags: ['bulwark'],
  stats: { mass: 15, armor: 20, strength: 32, mobility: 1 },
  params: { length: range('Length', 0.85, 1.2, 1), bulk: range('Bulk', 0.8, 1.3, 1), fist: range('Fist', 1.2, 2, 1.55), lines: toggle('Edge lines', true) },
  build(b, p) {
    const up = 1.72 * p.length, low = 1.9 * p.length, k = p.bulk;
    armRig(b, {
      up, spread: 14, plate: 'shoulder.bulwark', plateAt: [0.14, 0.12, 0],
      shoulder: () => { b.sphere(0.44 * k, { mat: 'joint', panel: 0 }); },
      upper: () => {
        b.box([0.5 * k, up - 0.3, 0.56 * k], { at: [0, -up / 2, 0], mat: 'frame', bevel: 0.05, panel: 0.6 });
        slab(b, [0.76 * k, 0.86 * p.length, 0.82 * k], { at: [0.02, -0.92 * p.length, 0], mat: 'primary', cut: 0.07, top: 0.94, low: 0.9 });
        b.box([0.08, 0.6 * p.length, 0.5 * k], { at: [0.42 * k, -0.92 * p.length, 0], mat: 'secondary', bevel: 0.025 });
        for (const z of [-0.3, 0.3]) piston(b, [0, -0.3, z * k], [0, -0.62 * p.length, z * k], 0.08);
        if (p.lines) line(b, [-0.28 * k, -1.22 * p.length], [0.32 * k, -1.22 * p.length], 0.415 * k, {});
      },
      fore: () => {
        hub(b, 0.36 * k, 0.8 * k, { cap: 'secondary' });
        b.box([0.46 * k, low - 0.2, 0.5 * k], { at: [0, -low / 2, 0], mat: 'frame', bevel: 0.05, panel: 0.6 });
        // Four plates around a box.
        b.prism([[-0.44 * k, -0.26], [0.4 * k, -0.2], [0.5 * k, -0.6], [0.42 * k, -low + 0.24], [-0.36 * k, -low + 0.24], [-0.54 * k, -0.7]], 0.18, { axis: 'x', at: [0.4 * k, 0, 0], rot: [0, 0, 2], mat: 'primary', bevel: 0.05 });
        b.box([0.12, low - 0.7, 0.66 * k], { at: [-0.34 * k, -low / 2 - 0.08, 0], mat: 'primary', bevel: 0.04 });
        slab(b, [0.62 * k, low - 0.62, 0.16], { at: [0.02, -low / 2 - 0.06, 0.42 * k], rot: [2, 0, 0], mat: 'primary', cut: 0.1 });
        slab(b, [0.58 * k, low - 0.7, 0.14], { at: [0.02, -low / 2 - 0.06, -0.42 * k], mat: 'secondary', cut: 0.1 });
        b.box([0.36 * k, 0.26, 0.08], { at: [0.02, -0.72, 0.52 * k], mat: 'secondary', bevel: 0.02 });
        bolts(b, [[-0.28, -0.4], [0.26, -0.36], [-0.24, -1.3 * p.length], [0.26, -1.3 * p.length]], 0.035, { at: [0.5 * k, 0, 0], rot: [0, 90, 0] });
        if (p.lines) b.group({ at: [0.5 * k, 0, 0], rot: [0, 90, 2] }, () => { line(b, [-0.36 * k, -0.34], [-0.44 * k, -0.7], 0.0, {}); line(b, [-0.44 * k, -0.7], [-0.36 * k, -low + 0.34], 0.0, {}); });
        b.decal('code', [0.3, 0.1], { at: [0.505 * k, -low * 0.62, 0.05], rot: [0, 90, 0], mat: 'white' });
        b.cyl(0.24 * k, 0.24, { at: [0, -low + 0.1, 0], mat: 'joint', seg: 14, panel: 0 });
        b.socket('battery', { at: [0.5 * k, -0.95 * p.length, 0], accepts: 'battery', label: 'Forearm battery' });
        b.group({ at: [0, -low, 0] }, () => hand(b, { size: p.fist, plate: 'primary' }));
      },
    });
  },
});
