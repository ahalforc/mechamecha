import { PROFILE, bolts, choice, definePart, hatch, hose, piston, range, squircle, toggle } from '#engine';
import { hand } from './_hand.ts';
import { armRig } from './_rig.ts';

export const goliathArm = definePart({
  id: 'arm.goliath',
  kind: 'arm',
  name: 'GOLIATH',
  blurb: 'Forearm like a bridge pier with a fist at the end. Reaches its own knees without bending.',
  tags: ['goliath'],
  stats: { mass: 11, armor: 20, mobility: -5, strength: 24 },
  params: {
    length: range('Length', 0.85, 1.45, 1.2),
    bulk: range('Bulk', 0.75, 1.4, 1),
    slab: choice('Forearm', ['slab', 'skeleton'], 'slab'),
    fist: range('Fist', 1, 1.7, 1.34),
    marks: toggle('Hazard marks', true),
  },
  build(b, p) {
    const up = 1.36 * p.length, low = 1.86 * p.length, k = p.bulk, slab = p.slab === 'slab', soft = squircle(3.4, 16);
    armRig(b, {
      up, spread: 17,
      pauldron: 'pauldron.boulder',
      shoulder: () => { b.sphere(0.36 * k, { mat: 'joint', panel: 0 }); b.cyl(0.26 * k, 0.72 * k, { axis: 'x', mat: 'frame', seg: 14, bevel: 0.05, panel: 0 }); },
      upper: () => {
        b.cyl(0.27 * k, up - 0.1, { at: [0, -up / 2, 0], mat: 'frame', seg: 14, panel: 0 });
        b.loft(soft, [[-0.34, 0.6 * k, 0.68 * k, 0.03, 0], [-0.6, 0.74 * k, 0.8 * k, 0.04, 0], [-up + 0.34, 0.68 * k, 0.74 * k, 0.03, 0]], { mat: 'primary', crease: 44, panel: 0.8 });
        for (const z of [-0.26, 0.26]) piston(b, [-0.12, -0.2, z * k], [-0.12, -up + 0.04, z * k], 0.07);
        if (p.marks) b.decal('warning', [0.24, 0.24], { at: [0.41 * k, -0.68, 0], rot: [0, 90, 0], mat: 'hazard' });
      },
      fore: () => {
        // The elbow is a drum with its bearing face outward.
        b.cyl(0.36 * k, 0.6 * k, { axis: 'x', mat: 'joint', seg: 18, bevel: 0.05, panel: 0 });
        b.cyl(0.28 * k, 0.7 * k, { axis: 'x', mat: 'white', seg: 16, bevel: 0.04, panel: 0 });
        b.cyl(0.12 * k, 0.76 * k, { axis: 'x', mat: 'dark', seg: 10, bevel: 0.02, panel: 0 });
        hose(b, [0.1, 0.18, -0.3 * k], [0.08, -0.5, -0.36 * k], [0, 0, -0.26], 0.05, 'dark');
        hose(b, [-0.08, 0.16, -0.3 * k], [-0.08, -0.5, -0.36 * k], [-0.04, 0, -0.22], 0.04, 'hazard');
        if (slab) {
          b.loft(soft, [[-0.26, 0.62 * k, 0.74 * k, 0.05, 0], [-0.44, 0.86 * k, 1.0 * k, 0.07, 0.01], [-low * 0.62, 0.84 * k, 0.96 * k, 0.07, 0.02], [-low + 0.24, 0.62 * k, 0.74 * k, 0.05, 0.02], [-low + 0.14, 0.52 * k, 0.6 * k, 0.04, 0.02]], { mat: 'primary', crease: 44 });
          // Outer plate, thicker toward the wrist.
          b.prism([[-0.4 * k, -0.42], [0.34 * k, -0.36], [0.44 * k, -0.7], [0.36 * k, -low + 0.34], [-0.24 * k, -low + 0.26], [-0.46 * k, -low * 0.6]], 0.14, { axis: 'x', at: [0.47 * k, 0, 0], rot: [0, 0, 1], mat: 'primary', bias: 0.4, bevel: 0.06 });
          b.cyl(0.13 * k, 0.1, { axis: 'x', at: [0.53 * k, -0.62, 0.02], mat: 'white', seg: 14, bevel: 0.025, panel: 0 });
          hatch(b, [0.34, 0.4], { at: [0.0, -low * 0.56, 0.5 * k], mat: 'secondary' });
          b.box([0.3 * k, 0.34, 0.12], { at: [0.22 * k, -low + 0.38, 0.42 * k], mat: 'dark', bevel: 0.03, panel: 0 });
        } else {
          for (const z of [-0.24, 0.24]) b.box([0.2 * k, low - 0.3, 0.14], { at: [0, -low / 2, z * k], mat: 'joint', bevel: 0.03, panel: 0 });
          piston(b, [0, -0.2, 0], [0, -low + 0.24, 0], 0.1);
          b.row(3, [0, -low * 0.24, 0], () => b.box([0.3 * k, 0.09, 0.66 * k], { at: [0, -low * 0.54, 0], mat: 'steel', bevel: 0.02, panel: 0 }));
          b.prism([[-0.38 * k, -0.36], [0.32 * k, -0.3], [0.42 * k, -0.66], [0.3 * k, -low * 0.7], [-0.3 * k, -low * 0.62]], 0.16, { axis: 'x', at: [0.3 * k, 0, 0], mat: 'primary', bevel: 0.05 });
          bolts(b, [[-0.2, -0.5], [0.2, -0.46], [-0.2, -0.96], [0.2, -0.96]], 0.04, { at: [0.385 * k, 0, 0], rot: [0, 90, 0] });
        }
        if (p.marks) b.decal('stripes', [0.5 * k, 0.14], { at: [(slab ? 0.545 : 0.385) * k, -low * 0.68, 0.0], rot: [0, 90, 0], mat: 'hazard' });
        b.loft(PROFILE.block, [[-low + 0.2, 0.44 * k, 0.52 * k], [-low + 0.02, 0.36 * k, 0.42 * k]], { mat: 'frame', panel: 0 });
        b.socket('forearm', { at: [0.5 * k, -0.82, 0], accepts: 'forearm', label: 'Forearm mount' });
        b.group({ at: [0.02, -low, 0] }, () => hand(b, { size: p.fist, block: true, plate: 'primary' }));
      },
    });
  },
});
