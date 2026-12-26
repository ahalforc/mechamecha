import { PROFILE, antenna, choice, definePart, hose, piston, range, squircle, strip, toggle, vent, type V3 } from '#engine';

export const canopyTorso = definePart({
  id: 'torso.canopy',
  kind: 'torso',
  name: 'GREENHOUSE',
  blurb: 'White shell, one big window. Pilots love the view and hate how well everybody can see them having it.',
  tags: ['goliath', 'wraith'],
  stats: { mass: 18, armor: 40, sensors: 24, mobility: 6 },
  params: {
    chest: range('Hull width', 0.85, 1.4, 1.05),
    waist: range('Waist length', 0.7, 1.4, 1),
    bubble: range('Bubble', 0.7, 1.35, 1),
    lamps: choice('Lamps', ['cuffs', 'bars', 'off'], 'cuffs'),
    drums: toggle('Shoulder turbines', true),
    aerials: range('Aerials', 0, 4, 2, 1),
  },
  build(b, p) {
    const w = p.chest, wy = -0.55 - p.waist, r = 0.8 * p.bubble, disc = squircle(2.4, 24);
    // Spine and belly: nothing but machine.
    b.loft(PROFILE.oct, [[wy - 0.1, 0.6, 0.54], [wy + 0.3, 0.7, 0.6], [-0.3, 1.0 * w, 0.8]], { mat: 'frame' });
    b.row(4, [0, 0.17, 0], (i) => b.torus(0.32 + i * 0.03, 0.045, { at: [0, (wy - 0.36) / 2, 0.06], mat: i % 2 ? 'joint' : 'dark', seg: 16, tube: 5, panel: 0 }));
    b.mirror(() => {
      piston(b, [0.34, wy + 0.04, 0.16], [0.6 * w, -0.26, 0.3], 0.065);
      piston(b, [0.3, wy + 0.04, -0.2], [0.56 * w, -0.26, -0.3], 0.065);
      hose(b, [0.2, wy + 0.1, 0.3], [0.44 * w, -0.24, 0.5], [0.16, -0.1, 0.16], 0.035, 'dark');
      hose(b, [0.12, wy + 0.1, 0.32], [0.24 * w, -0.24, 0.56], [0.1, -0.16, 0.2], 0.028, 'hazard');
    });
    b.prism([[-0.16, 0.2], [0.16, 0.2], [0.22, -0.1], [0, -0.42], [-0.22, -0.1]], 0.2, { at: [0, wy + 0.42, 0.42], mat: 'primary', bevel: 0.05, panel: 0 });

    // Shell: a lens shape that comes to a lip all the way round, longer in front.
    b.loft(disc, [[-0.36, 0.9 * w, 0.8, 0, 0.12], [-0.14, 1.66 * w, 1.42, 0, 0.16], [0.12, 2.08 * w, 1.8, 0, 0.16], [0.2, 2.1 * w, 1.82, 0, 0.15]], { mat: 'secondary', crease: 46 });
    b.loft(disc, [[0.17, 2.18 * w, 1.92, 0, 0.16], [0.3, 2.14 * w, 1.86, 0, 0.14], [0.66, 1.8 * w, 1.54, 0, 0.02], [0.96, 1.28 * w, 1.1, 0, -0.1], [1.1, 0.7 * w, 0.62, 0, -0.18]], { mat: 'primary', crease: 46 });
    b.mirror(() => {
      // Cheeks that run down beside the window to a pointed chin.
      b.group({ at: [0.46 * w, 0.2, 0.86], rot: [14, 34, 0] }, () => b.prism([[-0.3, -0.5], [0.12, -0.34], [0.5 * w, 0.0], [0.44 * w, 0.22], [0.02, 0.18], [-0.26, -0.1]], 0.16, { mat: 'primary', bevel: 0.05, panel: 0.6 }));
      if (p.lamps !== 'off') b.group({ at: [0.72 * w, 0.14, 0.86], rot: [6, 38, 0] }, () => {
        b.box([0.32, 0.22, 0.1], { mat: 'dark', bevel: 0.04, panel: 0 });
        if (p.lamps === 'cuffs') b.tube([[0.1, 0.07, 0.06], [-0.1, 0.07, 0.06], [-0.13, 0, 0.06], [-0.1, -0.07, 0.06], [0.1, -0.07, 0.06]] as V3[], 0.018, { smooth: false, mat: 'light', seg: 5, panel: 0 });
        else b.box([0.24, 0.05, 0.04], { at: [0, 0, 0.05], mat: 'light', bevel: 0, panel: 0 });
        b.flare({ at: [0, 0, 0.1], r: 0.24, color: 'heat' });
      });
      strip(b, [0.36, 0.03], { at: [1.0 * w, 0.42, 0.5], rot: [-28, 52, 0], mat: 'heat' });
      vent(b, [0.5, 0.36], { at: [0.56 * w, 0.44, -0.7], rot: [18, 180, 0], slats: 4 });
      // Turbines on the shoulder, facing forward.
      b.cyl(0.36, 0.34, { axis: 'x', at: [1.02 * w, 0.72, -0.02], mat: 'joint', seg: 14, bevel: 0.05, panel: 0 });
      if (p.drums) b.group({ at: [1.06 * w, 0.94, 0.34] }, () => {
        b.lathe([[0.2, -0.3], [0.27, -0.24], [0.27, 0.12], [0.23, 0.18], [0.18, 0.18], [0.18, 0.04]], { axis: 'z', seg: 18, mat: 'secondary', panel: 0 });
        b.cyl(0.18, 0.04, { axis: 'z', at: [0, 0, 0.04], mat: 'dark', seg: 14, panel: 0 });
        b.radial(8, () => b.box([0.03, 0.15, 0.05], { at: [0, 0.09, 0.08], rot: [0, 34, 0], mat: 'steel', bevel: 0, panel: 0 }), { axis: 'z' });
        b.cyl(0.05, 0.12, { axis: 'z', at: [0, 0, 0.1], mat: 'gold', seg: 8, panel: 0 });
      });
    });

    // Window: dark cockpit inside, glass over it, a frame to hold it.
    b.group({ at: [0, 0.6, 0.5], rot: [30, 0, 0] }, () => {
      b.sphere(r * 0.9, { squash: [0.96, 0.9, 1.06], mat: 'dark', seg: 20, rows: 12, panel: 0 });
      b.sphere(r, { squash: [0.98, 0.94, 1.12], mat: 'glass', seg: 24, rows: 14, panel: 0 });
      b.torus(r * 0.97, 0.05, { axis: 'y', at: [0, -0.04, 0], mat: 'white', seg: 28, tube: 5, panel: 0, scale: [1, 1, 1.13] });
      b.torus(r * 0.985, 0.022, { axis: 'z', at: [0, 0, 0.12], arc: 180, mat: 'secondary', seg: 20, tube: 4, panel: 0 });
      // Instruments glow through the lower rim.
      b.tube([[-r * 0.52, -0.02, r * 0.98], [-r * 0.2, -0.1, r * 1.14], [r * 0.2, -0.1, r * 1.14], [r * 0.52, -0.02, r * 0.98]] as V3[], 0.024, { mat: 'light', seg: 5, panel: 0 });
    });
    b.prism([[0.7, 0.06], [1.12, 0.12], [1.06, -0.12], [0.62, -0.32]], 0.34, { axis: 'x', mat: 'secondary', bevel: 0.05, panel: 0 });
    for (let i = 0; i < p.aerials; i++) antenna(b, 0.7 + (i % 3) * 0.3, 0.018, { at: [(i % 2 ? -1 : 1) * (0.34 + i * 0.09) * w, 0.98, -0.34], rot: [-6, 0, i % 2 ? 5 : -5], tip: true });
    b.decal('code', [0.4, 0.12], { at: [0.62 * w, 0.62, 0.66], rot: [-38, 30, 0], mat: 'dark' });
    b.box([1.1 * w, 0.6, 0.2], { at: [0, 0.4, -0.62], mat: 'secondary', bevel: 0.06 });

    b.socket('head', { at: [0, 1.06, -0.34], accepts: 'head', label: 'Head', default: null });
    b.socket('core', { at: [0, -0.02, 1.08], accepts: 'core', label: 'Energy core', default: 'core.orb' });
    b.mirror((s) => b.socket(`arm.${s}`, { at: [1.24 * w, 0.72, -0.02], accepts: 'arm', label: `Arm ${s}`, default: 'arm.goliath' }));
    b.mirror((s) => b.socket(`mount.${s}`, { at: [0.84 * w, 0.86, -0.36], accepts: 'mount', label: `Shoulder mount ${s}`, room: [2.8, 5, 3.8] }));
    b.socket('back', { at: [0, 0.45, -0.72], accepts: 'backpack', label: 'Backpack', default: 'backpack.booster' });
    b.socket('waist', { at: [0, wy, 0], accepts: 'pelvis', label: 'Lower body', default: 'pelvis.goliath', optional: false });
  },
});
