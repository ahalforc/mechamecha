import { PROFILE, barrel, choice, definePart, hose, hub, piston, range, strip, toggle, vent } from '#engine';
import { armRig } from './_rig.ts';

export const cannonArm = definePart({
  id: 'arm.cannon',
  kind: 'arm',
  name: 'HOWITZER ARM',
  blurb: 'The hand was in the way, so the hand is gone.',
  tags: ['bastion', 'gun'],
  stats: { mass: 10, armor: 12, firepower: 42, power: -14 },
  params: {
    barrel: choice('Weapon', ['howitzer', 'rotary', 'lance'], 'howitzer'),
    length: range('Barrel length', 0.7, 1.8, 1.1),
    calibre: range('Calibre', 0.7, 1.5, 1),
    feed: toggle('Ammunition feed', true),
  },
  build(b, p) {
    const up = 1.5, k = p.calibre, L = 1.5 * p.length;
    armRig(b, {
      up,
      pauldron: 'pauldron.bastion',
      pauldronAt: [0.16, 0.18, 0],
      shoulder: () => {
        b.cyl(0.38, 0.48, { axis: 'x', at: [0.02, 0, 0], mat: 'joint', bevel: 0.06, panel: 0 });
        b.cyl(0.2, 0.6, { axis: 'x', at: [0.02, 0, 0], mat: 'gold', seg: 8, bevel: 0.04, panel: 0 });
      },
      upper: () => {
        b.box([0.36, up - 0.1, 0.38], { at: [0.02, -up / 2, 0], mat: 'frame' });
        b.loft(PROFILE.plate, [[-0.26, 0.5, 0.56, 0.04], [-0.42, 0.74, 0.8, 0.06], [-0.86, 0.7, 0.76, 0.05], [-1.0, 0.5, 0.56, 0.04]], { mat: 'primary' });
        b.prism([[-0.3, -0.4], [0.28, -0.4], [0.34, -0.7], [0.1, -1.12], [-0.22, -0.98]], 0.12, { axis: 'x', at: [0.44, 0, 0], mat: 'secondary', bevel: 0.04 });
        b.mirror(() => piston(b, [0.15, -0.6, 0.36], [0.17, -up - 0.3, 0.34], 0.06, { mat: 'joint' }));
      },
      fore: () => {
        hub(b, 0.3, 0.74, { cap: 'tertiary' });
        // From here on the arm is a gun lying along -Y, breech at the elbow.
        b.group({ rot: [90, 0, 0] }, () => {
          b.loft(PROFILE.plate, [[-0.5, 0.36, 0.4, 0, 0.1], [-0.3, 0.62 * k, 0.72 * k, 0.02, 0.04], [0.5, 0.86 * k, 0.94 * k, 0.03, 0.02], [0.86, 0.86 * k, 0.94 * k, 0.03, 0.02], [1.02, 0.6 * k, 0.66 * k, 0, 0]], { axis: 'z', mat: 'primary' });
          b.prism([[-0.34, 0.1], [-0.16, 0.52 * k], [0.42, 0.62 * k], [0.94, 0.5 * k], [0.8, 0.1]], 0.4 * k, { axis: 'x', mat: 'secondary', bevel: 0.05 });
          b.prism([[0.0, -0.2 * k], [0.72, -0.24 * k], [0.94, 0.02], [0.72, 0.26 * k], [0.06, 0.26 * k]], 0.12, { axis: 'x', at: [0.47 * k, 0, 0], mat: 'tertiary', bevel: 0.04 });
          vent(b, [0.3 * k, 0.4], { at: [0, -0.49 * k, 0.4], rot: [90, 0, 0], glow: 'heat', slats: 4 });
          b.decal('warning', [0.24, 0.24], { at: [0.54 * k, 0.02, 0.5], rot: [0, 90, 0], mat: 'white' });
          b.joint('recoil', { slide: 'z', min: -0.5, max: 0.2, recoil: -0.34 * p.length, hidden: true }, () => {
            if (p.barrel === 'howitzer') {
              barrel(b, 0.23 * k, L, { at: [0, 0, 0.78], rings: 3, seg: 12 });
              b.box([0.62 * k, 0.34 * k, 0.3], { at: [0, 0, 0.7 + L * 0.95], mat: 'frame', bevel: 0.05, panel: 0 });
              b.cyl(0.16 * k, 0.32, { axis: 'z', at: [0, 0, 0.72 + L * 0.95], mat: 'dark', panel: 0 });
              b.mirror(() => b.cyl(0.07 * k, L * 0.6, { axis: 'z', at: [0.2 * k, 0.22 * k, 0.8 + L * 0.3], mat: 'steel', panel: 0, seg: 8 }));
              b.muzzle({ at: [0, 0, 0.9 + L], shot: 'shell', rate: 1.1, size: 1.5 * k });
            } else if (p.barrel === 'rotary') {
              b.cyl(0.34 * k, 0.24, { axis: 'z', at: [0, 0, 0.94], mat: 'joint', bevel: 0.05, panel: 0 });
              b.joint('cluster', { at: [0, 0, 0.9], axis: 'z', fireSpin: 1100, hidden: true }, () => {
                b.radial(6, () => b.pipe(0.075 * k, 0.045 * k, L, { axis: 'z', at: [0, 0.2 * k, L / 2 + 0.1], seg: 7, mat: 'steel', panel: 0 }), { axis: 'z' });
                b.cyl(0.1 * k, L * 0.9, { axis: 'z', at: [0, 0, L / 2], mat: 'dark', panel: 0, seg: 6 });
                for (const t of [0.35, 0.7, 0.95]) b.cyl(0.3 * k, 0.09, { axis: 'z', at: [0, 0, 0.1 + L * t], mat: t > 0.9 ? 'gold' : 'frame', seg: 12, bevel: 0.02, panel: 0 });
              });
              b.muzzle({ at: [0, 0.18 * k, 1.05 + L], shot: 'bolt', rate: 9, size: 0.8 });
            } else {
              // Rail lance: two tapering prongs with a charged gap.
              b.mirror(() => {
                b.prism([[0.1 * k, 0.86], [0.42 * k, 0.86], [0.4 * k, 1.2], [0.27 * k, 0.8 + L * 1.15], [0.12 * k, 0.8 + L * 1.25], [0.09 * k, 1.2]], 0.3 * k, { axis: 'y', mat: 'white', bevel: 0.04, panel: 0 });
                strip(b, [0.05, L * 0.8], { at: [0.095 * k, 0, 1.0 + L * 0.5], rot: [90, 0, 90], mat: 'energy' });
              });
              for (const t of [0.3, 0.6]) b.torus(0.4 * k * (1.1 - t * 0.4), 0.05, { axis: 'z', at: [0, 0, 0.85 + L * t], mat: 'gold', seg: 14, tube: 4, panel: 0 });
              b.orb({ at: [0, 0, 1.0], r: 0.15 * k });
              b.muzzle({ at: [0, 0, 0.9 + L], shot: 'beam', rate: 0.7, size: 1.3 * k });
            }
          });
        });
        if (p.feed) {
          b.box([0.3, 0.5, 0.46], { at: [-0.02, -0.34, -0.62 * k], mat: 'secondary', bevel: 0.05 });
          hose(b, [0.04, -0.12, -0.72 * k], [0.12, up * 0.62, -0.34], [0.02, 0.05, -0.42], 0.085, 'joint');
        }
        b.socket('forearm', { at: [0.55 * k, -0.42, 0], accepts: 'forearm', label: 'Forearm mount' });
      },
    });
  },
});
