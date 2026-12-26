import { PROFILE, bolts, choice, definePart, nozzle, range, vent } from '#engine';
import { grip, slash } from './_kit.ts';

export const rocketHammer = definePart({
  id: 'weapon.rocket-hammer',
  kind: 'weapon',
  name: 'ANVIL CHORUS',
  blurb: 'One rocket, one striker, one very surprised bulkhead.',
  tags: ['bastion', 'blunt'],
  stats: { mass: 12, firepower: 50, thrust: 12, mobility: -8 },
  params: {
    haft: range('Haft', 1.6, 4.4, 2.8),
    head: range('Head size', 0.65, 1.5, 1),
    face: choice('Face', ['studded', 'wedge', 'flat'], 'studded'),
    rockets: range('Rockets', 1, 3, 1),
  },
  build(b, p) {
    const H = p.haft;
    b.cyl(0.085, H + 0.9, { axis: 'z', at: [0, 0, (H - 0.9) / 2], mat: 'joint', seg: 8, panel: 0 });
    grip(b, -0.45, 0.42, { r: 0.11, band: 'hazard', n: 4 });
    b.cyl(0.17, 0.2, { axis: 'z', at: [0, 0, -0.92], mat: 'steel', seg: 8, bevel: 0.05, panel: 0 });
    b.mirror(() => b.tube([[0.1, 0.1, 0.6], [0.16, 0.16, H * 0.55], [0.2, 0.2, H - 0.3]], 0.04, { mat: 'hazard', seg: 5 }));
    b.cyl(0.17, H * 0.3, { axis: 'z', at: [0, 0, H * 0.66], mat: 'secondary', seg: 8, bevel: 0.04 });

    b.group({ at: [0, 0, H], scale: p.head }, () => {
      // Barrel of the hammer, striking face toward -Y.
      b.loft(PROFILE.oct, [[-0.62, 1.0, 1.06], [-0.4, 1.12, 1.18], [0.16, 1.02, 1.08], [0.5, 0.74, 0.8], [0.62, 0.6, 0.64]], { mat: 'primary' });
      b.loft(PROFILE.oct, [[-0.3, 1.2, 1.26], [-0.02, 1.16, 1.22]], { mat: 'hazard', panel: 0 });
      // Cheeks and the block that clamps the haft.
      b.mirror(() => {
        b.prism([[-0.3, -0.34], [-0.38, 0.16], [-0.2, 0.62], [0.22, 0.62], [0.42, 0.14], [0.3, -0.34]], 0.16, { axis: 'x', at: [0.56, 0, 0], mat: 'secondary', bevel: 0.05 });
        bolts(b, [[-0.16, -0.16], [0.16, -0.16], [0, 0.34]], 0.06, { at: [0.65, 0, 0], rot: [0, 90, 0], mat: 'steel' });
      });
      b.prism([[-0.86, -0.16], [-0.74, 0.24], [-0.4, 0.4], [-0.4, -0.34]], 0.5, { axis: 'x', mat: 'frame', bevel: 0.06 });
      vent(b, [0.5, 0.3], { at: [0, 0.12, 0.6], rot: [-8, 0, 0], slats: 3, glow: 'heat' });
      b.box([0.34, 0.3, 0.2], { at: [0, -0.44, 0.58], mat: 'gold', bevel: 0.05, panel: 0 });
      // Rockets.
      b.cyl(0.36, 0.24, { at: [0, 0.68, 0], mat: 'joint', seg: 10, bevel: 0.05, panel: 0 });
      if (p.rockets === 1) nozzle(b, 0.38, 0.5, { at: [0, 0.74, 0], rot: [90, 0, 0], mat: 'steel', petals: 6, flame: 1.6 });
      else b.row(p.rockets, [0, 0, 0.42], () => nozzle(b, 0.24, 0.42, { at: [0, 0.72, 0], rot: [90, 0, 0], mat: 'steel', flame: 1.3 }));
      b.mirror(() => b.prism([[-0.2, 0.42], [0.2, 0.42], [0.34, 1.0], [0.1, 1.24], [-0.24, 0.96]], 0.09, { axis: 'x', at: [0.44, 0, 0], rot: [0, 0, -8], mat: 'primary', bevel: 0.03 }));
      // Striker slams out of the head on every shot.
      b.joint('striker', { at: [0, -0.6, 0], slide: 'y', min: -0.6, max: 0.2, rest: 0, recoil: -0.55, label: 'Striker' }, () => {
        b.cyl(0.34, 0.5, { at: [0, 0.1, 0], mat: 'joint', seg: 12, panel: 0 });
        b.loft(PROFILE.oct, [[-0.3, 0.96, 1.02], [-0.2, 1.08, 1.14], [-0.04, 1.0, 1.06]], { mat: 'steel', panel: 0 });
        if (p.face === 'studded') for (const x of [-0.27, 0.27]) for (const z of [-0.28, 0.28]) b.cyl(0.02, 0.28, { r2: 0.21, seg: 4, at: [x, -0.42, z], mat: 'steel', bias: 0.4, panel: 0 });
        if (p.face === 'wedge') b.prism([[-0.46, -0.28], [0.46, -0.28], [0.4, -0.5], [0.0, -0.86], [-0.4, -0.5]], 0.5, { axis: 'x', mat: 'steel', bevel: 0.08, panel: 0 });
      });
      b.muzzle({ at: [0, -1.0, 0], rot: [90, 0, 0], shot: 'pulse', rate: 1.4, size: 1.1, color: 'heat' });
    });
    slash(b, H + 0.6 * p.head, 'heat', 'great');
  },
});
