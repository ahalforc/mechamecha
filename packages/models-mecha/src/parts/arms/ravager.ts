import { definePart, hose, hub, range, strip, toggle } from '#engine';
import { hand } from './_hand.ts';
import { armRig } from './_rig.ts';

export const ravagerArm = definePart({
  id: 'arm.ravager',
  kind: 'arm',
  name: 'RAVAGER',
  blurb: 'Too long by a third, and all of the extra length is reach.',
  tags: ['ravager'],
  stats: { mass: 3, armor: 5, mobility: 10, strength: 12, firepower: 4 },
  params: {
    length: range('Length', 0.85, 1.4, 1.12),
    bulk: range('Bulk', 0.7, 1.4, 1),
    spur: range('Elbow spur', 0, 1.8, 1),
    plates: toggle('Arm plates', true),
    seams: toggle('Lit seams', true),
  },
  build(b, p) {
    const up = 1.62 * p.length, low = 1.74 * p.length, k = p.bulk;
    armRig(b, {
      up, spread: 20, elbow: -24,
      pauldron: 'pauldron.ravager',
      shoulder: () => { b.sphere(0.26 * k, { mat: 'joint', panel: 0 }); b.cyl(0.18 * k, 0.56 * k, { axis: 'x', mat: 'dark', seg: 10, bevel: 0.03, panel: 0 }); },
      upper: () => {
        // Thin and jointed: bone, sleeve, cable.
        b.loft([[-0.5, -0.3], [0, -0.5], [0.5, -0.3], [0.5, 0.3], [0, 0.5], [-0.5, 0.3]], [[-0.1, 0.24 * k, 0.28 * k], [-0.44, 0.34 * k, 0.4 * k], [-up * 0.62, 0.26 * k, 0.3 * k], [-up + 0.08, 0.2 * k, 0.24 * k]], { mat: 'frame', crease: 30, panel: 0 });
        b.prism([[-0.2 * k, -0.24], [0.18 * k, -0.2], [0.26 * k, -0.56], [0.08, -up * 0.72], [-0.12 * k, -up * 0.64], [-0.26 * k, -0.5]], 0.12, { axis: 'x', at: [0.16 * k, 0, 0], rot: [0, 0, 2], mat: 'primary', bevel: 0.045, panel: 0 });
        if (p.seams) b.box([0.05, up * 0.42, 0.06], { at: [0.0, -up * 0.5, 0.17 * k], rot: [2, 0, 0], mat: 'glow', bevel: 0.01, panel: 0 });
        hose(b, [-0.05, -0.2, -0.16], [-0.04, -up - 0.16, -0.14], [-0.04, -0.02, -0.2], 0.04, 'dark');
      },
      fore: () => {
        hub(b, 0.2 * k, 0.4 * k, { cap: 'tertiary' });
        if (p.spur > 0.05) {
          const s = p.spur;
          b.prism([[-0.08, 0.14], [-0.24, 0.3], [-0.42 - 0.3 * s, 0.38 + 0.7 * s], [-0.4, 0.04], [-0.16, -0.26]], 0.11, { axis: 'x', mat: 'tertiary', bevel: 0.03, panel: 0 });
        }
        b.loft([[-0.5, -0.3], [0, -0.5], [0.5, -0.3], [0.5, 0.3], [0, 0.5], [-0.5, 0.3]], [[-0.08, 0.22 * k, 0.26 * k], [-0.5, 0.34 * k, 0.42 * k], [-low * 0.7, 0.26 * k, 0.32 * k], [-low + 0.04, 0.2 * k, 0.22 * k]], { mat: 'frame', crease: 30, panel: 0 });
        if (p.plates) {
          b.prism([[-0.26 * k, -0.16], [0.22 * k, -0.2], [0.34 * k, -0.6], [0.2 * k, -low + 0.34], [0.0, -low + 0.1], [-0.16 * k, -low * 0.6], [-0.34 * k, -0.54]], 0.13, { axis: 'x', at: [0.19 * k, 0, 0], mat: 'primary', bevel: 0.05, panel: 0.6 });
          b.prism([[-0.1 * k, -0.34], [0.12 * k, -0.36], [0.16 * k, -0.62], [0.04, -low * 0.66], [-0.12 * k, -0.62]], 0.17, { axis: 'x', at: [0.19 * k, 0, 0], mat: 'tertiary', bevel: 0.02, panel: 0 });
          b.prism([[-0.12, -0.26], [0.12, -0.26], [0.14, -0.6], [0, -low + 0.3], [-0.14, -0.6]], 0.1, { at: [0, 0, 0.21 * k], mat: 'secondary', bevel: 0.03, panel: 0 });
        }
        if (p.seams) strip(b, [0.04, low * 0.4], { at: [-0.155 * k, -low * 0.5, 0.0], rot: [0, -90, 0] });
        b.socket('forearm', { at: [0.28 * k, -0.74, 0], accepts: 'forearm', label: 'Forearm mount' });
        b.group({ at: [0, -low, 0] }, () => hand(b, { size: 1.12, claw: true, plate: 'primary' }));
      },
    });
  },
});
