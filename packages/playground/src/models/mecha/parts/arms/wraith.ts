import { definePart, range, squircle, strip, toggle, type PartBuilder } from '#engine';
import { hand } from './_hand.ts';
import { armRig } from './_rig.ts';

/** Ring joint: a white band around a dark bearing, lit from inside. Shared by the arm and the leg. */
export function ringJoint(b: PartBuilder, r: number, w: number, lit = true) {
  b.cyl(r * 0.82, w, { axis: 'x', mat: 'joint', seg: 16, bevel: 0.02, panel: 0 });
  b.mirror(() => {
    b.torus(r * 0.82, r * 0.2, { axis: 'x', at: [w / 2, 0, 0], mat: 'white', seg: 20, tube: 6, panel: 0 });
    b.cyl(r * 0.6, 0.03, { axis: 'x', at: [w / 2, 0, 0], mat: 'dark', seg: 14, panel: 0 });
    if (lit) b.torus(r * 0.56, r * 0.07, { axis: 'x', at: [w / 2 + 0.02, 0, 0], mat: 'glow', seg: 16, tube: 4, panel: 0 });
  });
}

export const wraithArm = definePart({
  id: 'arm.wraith',
  kind: 'arm',
  name: 'WRAITH',
  blurb: 'A bare arm with just enough shell on it to be called armour. Fast hands.',
  tags: ['wraith'],
  stats: { mass: 1, armor: 3, mobility: 14, strength: 4 },
  params: {
    length: range('Length', 0.85, 1.4, 1.02),
    bulk: range('Bulk', 0.7, 1.4, 1),
    shells: range('Shell cover', 0.5, 1.3, 1),
    cords: range('Muscle cords', 0, 4, 3, 1),
    lit: toggle('Lit rings', true),
  },
  build(b, p) {
    const up = 1.5 * p.length, low = 1.62 * p.length, k = p.bulk, soft = squircle(2.3, 14), c = p.shells;
    armRig(b, {
      up, spread: 11, elbow: -18,
      pauldron: null, pauldronAt: [0.08, 0.12, 0],
      shoulder: () => {
        b.sphere(0.25 * k, { mat: 'joint', panel: 0 });
        // Deltoid shell is part of the arm, so it can go without a pauldron.
        b.loft(soft, [[-0.3, 0.42 * k, 0.5 * k, 0.08, 0], [0.0, 0.56 * k, 0.64 * k, 0.05, 0], [0.22, 0.42 * k, 0.48 * k, 0.01, 0], [0.31, 0.18 * k, 0.22 * k, 0, 0]], { mat: 'primary', crease: 56, panel: 0.6 });
      },
      upper: () => {
        b.loft(soft, [[-0.1, 0.32 * k, 0.34 * k], [-0.6, 0.34 * k, 0.38 * k], [-up + 0.1, 0.24 * k, 0.27 * k]], { mat: 'dark', crease: 60, panel: 0 });
        for (let i = 0; i < p.cords; i++) { const a = (i / 4) * Math.PI * 2 + 0.7; b.tube([[Math.cos(a) * 0.15 * k, -0.24, Math.sin(a) * 0.17 * k], [Math.cos(a) * 0.19 * k, -0.7, Math.sin(a) * 0.21 * k], [Math.cos(a) * 0.12 * k, -up + 0.12, Math.sin(a) * 0.13 * k]], 0.035, { mat: 'joint', seg: 6, panel: 0 }); }
        b.prism([[-0.16 * k, -0.4], [0.16 * k, -0.36], [0.2 * k, -0.62], [0.08, -0.4 - 0.72 * c], [-0.1 * k, -0.4 - 0.62 * c]], 0.08, { axis: 'x', at: [0.17 * k, 0, 0], rot: [0, 0, 2], mat: 'primary', bevel: 0.03, panel: 0 });
      },
      fore: () => {
        ringJoint(b, 0.21 * k, 0.32 * k, p.lit);
        b.loft(soft, [[-0.08, 0.24 * k, 0.26 * k], [-0.5, 0.3 * k, 0.34 * k, 0, 0.01], [-low + 0.06, 0.18 * k, 0.2 * k]], { mat: 'dark', crease: 60, panel: 0 });
        // Vambrace: closed outside and in front, open where the muscle is.
        b.loft([[-0.2, -0.5], [0.3, -0.46], [0.5, -0.1], [0.44, 0.3], [0.1, 0.5], [-0.34, 0.42], [-0.2, 0.2], [0.0, -0.2]], [[-0.26, 0.42 * k, 0.44 * k, 0.03, 0.02], [-0.56, 0.52 * k, 0.56 * k, 0.04, 0.02], [-0.26 - (low - 0.5) * Math.min(1, c * 0.92), 0.34 * k, 0.36 * k, 0.02, 0.01]], { mat: 'primary', crease: 36, panel: 0.8 });
        strip(b, [0.025, 0.44], { at: [0.27 * k, -0.76, 0.0], rot: [0, 90, -3] });
        b.torus(0.13 * k, 0.03, { at: [0, -low + 0.12, 0], mat: 'white', seg: 16, tube: 5, panel: 0 });
        b.socket('forearm', { at: [0.27 * k, -0.74, 0], accepts: 'forearm', label: 'Forearm mount' });
        b.group({ at: [0, -low, 0] }, () => hand(b, { size: 0.86, plate: 'white' }));
      },
    });
  },
});
