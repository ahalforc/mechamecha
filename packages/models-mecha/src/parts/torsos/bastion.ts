import { PROFILE, antenna, bolts, choice, definePart, hatch, hose, piston, range, toggle, vent } from '#engine';
import { shell } from './_shapes.ts';

export const bastionTorso = definePart({
  id: 'torso.bastion',
  kind: 'torso',
  name: 'BASTION',
  blurb: 'Gun-truck body with an armoured cab in the chest. The pilot sits behind forty centimetres of glass.',
  tags: ['bastion'],
  stats: { mass: 26, armor: 58, mobility: 4 },
  params: {
    chest: range('Chest width', 0.85, 1.4, 1.08),
    yoke: range('Shoulder yoke', 0.4, 1.8, 1),
    cockpit: choice('Cockpit', ['canopy', 'slit', 'sealed'], 'canopy'),
    drums: range('Ammo drums', 0, 1.3, 1),
    waist: range('Waist length', 0.75, 1.3, 1),
    hazard: toggle('Hazard paint', true),
  },
  build(b, p) {
    const w = p.chest, wy = -0.55 - p.waist;

    // Belly: dark machinery behind three stepped, forward-raked slabs.
    b.loft(PROFILE.block, [[wy - 0.1, 0.72, 0.62], [wy + 0.3, 0.8, 0.66], [-0.45, 1.15 * w, 0.9]], { mat: 'frame' });
    for (let i = 0; i < 3; i++) {
      const t = i / 2, y = -0.62 - t * p.waist * 0.72;
      b.prism([[-0.52 + t * 0.1, 0.13], [0.52 - t * 0.1, 0.13], [0.46 - t * 0.12, -0.12], [0.16, -0.2], [-0.16, -0.2], [-0.46 + t * 0.12, -0.12]], 0.34, { at: [0, y, 0.34 - t * 0.08], rot: [8, 0, 0], mat: i === 1 ? 'tertiary' : 'primary', bevel: 0.05, panel: 0.8 });
    }
    b.mirror(() => {
      piston(b, [0.36, wy + 0.04, 0.12], [0.62 * w, -0.42, 0.2], 0.07);
      piston(b, [0.34, wy + 0.04, -0.24], [0.56 * w, -0.42, -0.3], 0.07);
    });

    // Hull: a wide truck body that overhangs the belly.
    b.loft(PROFILE.plate, [[-0.5, 1.2 * w, 0.9, 0, 0], [-0.16, 1.86 * w, 1.24, 0, 0.02], [0.42, 2.06 * w, 1.34, 0, -0.02], [0.92, 1.9 * w, 1.08, 0, -0.08], [1.06, 1.3 * w, 0.8, 0, -0.1]], { mat: 'primary' });
    b.prism([[-0.62 * w, -0.5], [0.62 * w, -0.5], [0.94 * w, -0.16], [0.9 * w, -0.04], [-0.9 * w, -0.04], [-0.94 * w, -0.16]], 0.3, { at: [0, 0, 0.52], mat: 'secondary', bevel: 0.06 });

    // Reactor well with blast doors that swing clear in combat.
    b.prism([[-0.42, -0.2], [0.42, -0.2], [0.5, 0.12], [0.42, 0.42], [-0.42, 0.42], [-0.5, 0.12]], 0.4, { at: [0, 0.04, 0.56], mat: 'frame', bevel: 0.06, panel: 0 });
    b.pipe(0.35, 0.28, 0.16, { at: [0, 0.14, 0.74], axis: 'z', mat: 'joint', panel: 0, seg: 16 });
    b.cyl(0.28, 0.1, { at: [0, 0.14, 0.7], axis: 'z', mat: 'dark', panel: 0, seg: 16 });
    b.mirror((s) => {
      b.joint(`door${s}`, { at: [0.46, 0.12, 0.72], axis: 'y', min: -10, max: 140, rest: 62, deploy: 128, label: 'Blast door' }, () => {
        b.cyl(0.05, 0.5, { mat: 'joint', panel: 0, seg: 8 });
        b.prism([[-0.02, -0.26], [-0.4, -0.26], [-0.4, 0.16], [-0.26, 0.28], [-0.02, 0.28]], 0.1, { at: [0, 0, 0.05], mat: 'tertiary', bevel: 0.03, panel: 0 });
        b.decal('emblem', [0.3, 0.3], { at: [-0.2, 0.06, 0.104], mat: 'secondary', bias: -0.6 });
        if (p.hazard) b.decal('stripes', [0.3, 0.12], { at: [-0.2, -0.17, 0.105], mat: 'hazard' });
      });
    });

    // Cab.
    if (p.cockpit === 'canopy') {
      b.prism([[0.2, 0.44], [1.02, 0.44], [1.14, 0.56], [1.0, 0.62], [0.2, 1.14]], 0.78, { axis: 'x', mat: 'primary', bevel: 0.05, bias: 0.4 });
      b.prism([[0.3, 0.6], [1.03, 0.6], [1.06, 0.7], [0.66, 1.08], [0.3, 1.16]], 0.64, { axis: 'x', mat: 'glass', bevel: 0.06, panel: 0 });
      for (const x of [-0.33, 0, 0.33]) b.prism([[0.98, 0.58], [1.1, 0.7], [0.68, 1.12], [0.3, 1.2], [0.3, 1.12], [0.64, 1.04]], x ? 0.06 : 0.045, { axis: 'x', at: [x, 0, 0], mat: x ? 'primary' : 'secondary', bevel: 0.01, panel: 0 });
      b.box([0.72, 0.06, 0.07], { at: [0, 0.885, 0.9], rot: [-43, 0, 0], mat: 'secondary', bevel: 0.01, panel: 0 });
      b.box([0.16, 0.05, 0.04], { at: [-0.16, 0.7, 1.02], rot: [-10, 0, 0], mat: 'light', bevel: 0, panel: 0 });
    } else {
      b.prism([[0.2, 0.44], [1.0, 0.44], [1.12, 0.62], [0.86, 1.0], [0.2, 1.16]], 0.78, { axis: 'x', mat: 'primary', bevel: 0.07, bias: 0.4 });
      if (p.cockpit === 'slit') {
        b.box([0.84, 0.13, 0.2], { at: [0, 0.76, 0.94], rot: [-34, 0, 0], mat: 'dark', bevel: 0.02, panel: 0 });
        b.row(3, [0.24, 0, 0], () => b.box([0.2, 0.05, 0.2], { at: [0, 0.76, 0.96], rot: [-34, 0, 0], mat: 'light', bevel: 0, panel: 0 }));
      } else {
        hatch(b, [0.5, 0.42], { at: [0, 0.82, 0.99], rot: [-34, 0, 0], mat: 'secondary' });
        b.decal('emblem', [0.26, 0.26], { at: [0, 0.8, 1.05], rot: [-34, 0, 0], mat: 'white' });
      }
    }
    bolts(b, [[-0.3, 0], [-0.1, 0], [0.1, 0], [0.3, 0]], 0.03, { at: [0, 0.5, 1.09] });

    b.mirror((s) => {
      // Radiator mouth: the chest is half cooling system.
      b.group({ at: [0.74 * w, 0.24, 0.62], rot: [-6, 22, 0] }, () => {
        b.prism([[-0.26, -0.3], [0.3, -0.3], [0.38, -0.12], [0.36, 0.4], [-0.26, 0.4]], 0.4, { mat: 'secondary', bevel: 0.05 });
        vent(b, [0.46, 0.54], { at: [0.05, 0.05, 0.2], slats: 4, depth: 0.08, mat: 'joint' });
        b.box([0.58, 0.08, 0.16], { at: [0.04, 0.4, 0.17], mat: 'tertiary', bevel: 0.02, panel: 0 });
      });
      // Yoke: slab beam over the shoulder that shields the neck.
      const h = 1.02 + 0.44 * p.yoke;
      b.prism([[-0.78, 0.62], [-0.82, h - 0.12], [-0.6, h], [0.24, h], [0.74, h - 0.32], [0.8, 0.92], [0.56, 0.72]], 0.5, { axis: 'x', at: [0.8 * w, 0, -0.06], mat: 'primary', bevel: 0.08 });
      b.prism([[-0.6, 0.98], [-0.56, h - 0.04], [0.2, h + 0.05], [0.8, h - 0.32], [0.86, 1.0]], 0.2, { axis: 'x', at: [0.8 * w, 0, -0.06], mat: 'secondary', bevel: 0.05 });
      b.box([0.36, 0.17, 0.05], { at: [0.8 * w, 0.88, 0.72], rot: [16, 0, 0], mat: p.hazard ? 'hazard' : 'tertiary', bevel: 0.01, panel: 0 });
      if (p.hazard) b.decal('stripes', [0.36, 0.17], { at: [0.8 * w, 0.878, 0.752], rot: [16, 0, 0], mat: 'dark' });
      bolts(b, [[0.62 * w, 0], [0.98 * w, 0]], 0.04, { at: [0, 0.92, 0.7] });
      b.cyl(0.4, 0.3, { at: [1.02 * w, 0.72, -0.02], axis: 'x', mat: 'joint', bevel: 0.05, panel: 0 });

      // Belt drums slung under the radiators. They turn while firing.
      if (p.drums > 0.15) {
        const r = 0.36 * p.drums;
        b.group({ at: [(0.62 + 0.14 * p.drums) * w, -0.42 - 0.12 * p.drums, 0.06] }, () => {
          b.prism([[-0.16, 0.5], [0.16, 0.5], [0.12, 0], [-0.12, 0]], 0.3, { mat: 'joint', bevel: 0.03, panel: 0 });
          b.joint(`drum${s}`, { axis: 'z', spin: 0, fireSpin: 260, hidden: true }, () => {
            b.cyl(r, 0.62, { axis: 'z', seg: 14, bevel: 0.06, mat: 'secondary' });
            b.torus(r * 0.98, 0.035, { axis: 'z', at: [0, 0, 0.16], seg: 14, tube: 4, mat: 'tertiary', panel: 0 });
            b.cyl(r * 0.8, 0.68, { axis: 'z', seg: 14, mat: 'frame', panel: 0 });
            b.radial(6, () => b.cyl(r * 0.17, 0.72, { axis: 'z', at: [0, r * 0.52, 0], seg: 6, mat: 'gold', panel: 0 }), { axis: 'z' });
            b.cyl(r * 0.22, 0.76, { axis: 'z', seg: 6, mat: 'joint', panel: 0 });
          });
        });
        hose(b, [0.7 * w, -0.3, 0.42], [0.36, 0.0, 0.8], [0.02, -0.18, 0.12], 0.045, 'gold');
      }
    });

    // Neck ring, rear armour, lamp and whip aerial.
    shell(b, 0.46, 0.52, 1.24, 0.98, { arc: 360, seg: 14, t: 0.12, at: [0, 0, -0.04], mat: 'secondary', panel: 0 });
    b.cyl(0.32, 0.3, { at: [0, 1.08, -0.04], mat: 'frame', panel: 0 });
    b.box([1.3 * w, 0.8, 0.2], { at: [0, 0.3, -0.62], mat: 'secondary', bevel: 0.06 });
    b.mirror(() => vent(b, [0.34, 0.5], { at: [0.66 * w, 0.2, -0.74], rot: [0, 180, 0], slats: 4, glow: 'heat' }));
    b.group({ at: [0.8 * w, 1.06 + 0.44 * p.yoke, 0.36], rot: [18, 0, 0] }, () => {
      b.cyl(0.13, 0.16, { axis: 'z', mat: 'frame', bevel: 0.03, panel: 0, seg: 10 });
      b.cyl(0.1, 0.18, { axis: 'z', at: [0, 0, 0.01], mat: 'light', panel: 0, seg: 10 });
      b.flare({ at: [0, 0, 0.14], r: 0.24, color: 'light' });
    });
    antenna(b, 1.3, 0.025, { at: [-0.62 * w, 0.98 + 0.44 * p.yoke, -0.62], rot: [-10, 0, 6] });
    b.decal('number', [0.44, 0.44], { at: [0, 0.3, -0.726], rot: [0, 180, 0], mat: 'white' });

    b.socket('head', { at: [0, 1.24, 0], accepts: 'head', label: 'Head', default: 'head.bastion' });
    b.socket('core', { at: [0, 0.14, 0.78], accepts: 'core', label: 'Energy core', default: 'core.furnace' });
    b.mirror((s) => b.socket(`arm.${s}`, { at: [1.24 * w, 0.72, -0.02], accepts: 'arm', label: `Arm ${s}`, default: 'arm.bastion' }));
    b.mirror((s) => b.socket(`mount.${s}`, { at: [0.8 * w, 1.02 + 0.44 * p.yoke, -0.34], accepts: 'mount', label: `Shoulder mount ${s}`, room: [2.8, 5, 3.8] }));
    b.socket('back', { at: [0, 0.45, -0.72], accepts: 'backpack', label: 'Backpack', default: 'backpack.arsenal' });
    b.socket('waist', { at: [0, wy, 0], accepts: 'pelvis', label: 'Lower body', default: 'pelvis.bastion', optional: false });
  },
});
