import { PROFILE, bolts, definePart, hub, piston, range, toggle, vent } from '#engine';
import { hand } from './_hand.ts';
import { armRig } from './_rig.ts';

export const bastionArm = definePart({
  id: 'arm.bastion',
  kind: 'arm',
  name: 'BASTION',
  blurb: 'Ram-driven gauntlet arm. Punches through what it cannot shoot.',
  tags: ['bastion'],
  stats: { mass: 9, armor: 22, mobility: -2, strength: 26 },
  params: {
    length: range('Length', 0.85, 1.3, 1),
    gauntlet: range('Gauntlet', 0.75, 1.5, 1),
    slab: toggle('Applique slabs', true),
    hazard: toggle('Hazard cuff', true),
  },
  build(b, p) {
    const up = 1.5 * p.length, low = 1.6 * p.length, g = p.gauntlet;
    armRig(b, {
      up,
      pauldron: 'pauldron.bastion',
      pauldronAt: [0.16, 0.18, 0],
      shoulder: () => {
        b.cyl(0.4, 0.5, { axis: 'x', at: [0.02, 0, 0], mat: 'joint', seg: 14, bevel: 0.06, panel: 0 });
        b.cyl(0.24, 0.62, { axis: 'x', at: [0.02, 0, 0], mat: 'dark', seg: 8, bevel: 0.04, panel: 0 });
      },
      upper: () => {
        b.box([0.36, up - 0.1, 0.4], { at: [0.02, -up / 2, 0], mat: 'frame' });
        // Barrel-chested sleeve, cut short so the ram and elbow drum stay visible.
        b.loft(PROFILE.plate, [[-0.26, 0.52, 0.6, 0.04], [-0.42, 0.8, 0.86, 0.06], [-up * 0.6, 0.8, 0.88, 0.06], [-up * 0.7, 0.58, 0.66, 0.05]], { mat: 'primary' });
        if (p.slab) {
          b.prism([[-0.3, -0.34], [0.3, -0.34], [0.38, -0.5], [0.3, -up * 0.74], [0.02, -up * 0.82], [-0.28, -up * 0.74], [-0.38, -0.5]], 0.15, { axis: 'x', at: [0.5, 0, 0], mat: 'tertiary', bevel: 0.05 });
          bolts(b, [[-0.24, -0.5], [0.24, -0.5], [-0.2, -up * 0.66], [0.2, -up * 0.66]], 0.04, { at: [0.59, 0, 0], rot: [0, 90, 0], mat: 'dark' });
        }
        piston(b, [0.1, -up * 0.5, 0.42], [0.1, -up - 0.24, 0.44 * g], 0.085, { mat: 'joint' });
      },
      fore: () => {
        hub(b, 0.3, 0.76, { cap: 'secondary' });
        b.box([0.4, 0.5, 0.44], { at: [0.02, -0.26, 0], mat: 'frame' });
        // Fist housing: widest at the wrist, square cut, like a sledgehammer head.
        b.loft(PROFILE.plate, [[-0.26, 0.5 * g, 0.56 * g, 0.03], [-0.46, 0.8 * g, 0.92 * g, 0.05], [-low * 0.68, 0.94 * g, 1.1 * g, 0.07], [-low * 0.8, 0.94 * g, 1.1 * g, 0.07], [-low * 0.9, 0.7 * g, 0.84 * g, 0.05]], { mat: 'primary' });
        if (p.hazard) {
          b.loft(PROFILE.plate, [[-low * 0.65, 0.99 * g, 1.15 * g, 0.07], [-low * 0.77, 0.99 * g, 1.15 * g, 0.07]], { mat: 'hazard', panel: 0 });
          for (const [x, z, ry] of [[0.57, 0, 90], [0.07, 0.58, 0], [0.07, -0.58, 180]] as const) b.decal('stripes', [0.8 * g, low * 0.12], { at: [x * g, -low * 0.71, z * g], rot: [0, ry, 0], mat: 'dark' });
        }
        if (p.slab) {
          b.prism([[-0.4 * g, -0.36], [0.34 * g, -0.36], [0.5 * g, -0.54], [0.5 * g, -low * 0.56], [0.36 * g, -low * 0.62], [-0.44 * g, -low * 0.62], [-0.56 * g, -0.6]], 0.16, { axis: 'x', at: [0.5 * g, 0, 0], mat: 'secondary', bevel: 0.05 });
          vent(b, [0.44 * g, 0.3], { at: [0.59 * g, -0.62, -0.04], rot: [0, 90, 0], slats: 4 });
          // Knuckle prow on the front face.
          b.prism([[-0.3 * g, -0.42], [0.36 * g, -0.42], [0.3 * g, -low * 0.5], [0.1 * g, -low * 0.6], [-0.22 * g, -low * 0.5]], 0.14, { at: [0.03, 0, 0.5 * g], mat: 'tertiary', bevel: 0.04 });
        }
        b.mirror(() => {
          piston(b, [0.17, -0.02, -0.34], [0.2 * g, -low * 0.5, -0.56 * g], 0.075, { mat: 'joint' });
          b.cyl(0.075, 0.34, { r2: 0.1, at: [0.22 * g, -0.3, -0.58 * g], rot: [-24, 0, 0], mat: 'dark', seg: 8, panel: 0 });
        });
        b.cyl(0.2, 0.2, { at: [0, -low + 0.1, 0], mat: 'dark', panel: 0 });
        b.socket('forearm', { at: [0.6 * g, -0.72, 0], accepts: 'forearm', label: 'Forearm mount' });
        b.group({ at: [0.03, -low + 0.06, 0] }, () => hand(b, { size: 1.55 * Math.sqrt(g), block: true, plate: 'primary' }));
      },
    });
  },
});
