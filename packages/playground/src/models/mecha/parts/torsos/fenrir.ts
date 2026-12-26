import { PROFILE, definePart, range, strip, toggle, vent } from '#engine';

export const fenrirTorso = definePart({
  id: 'torso.fenrir',
  kind: 'torso',
  name: 'FENRISULFR',
  blurb: 'Knight frame. Deep prow of a chest, wasp waist, and not one plate that is not also an edge.',
  tags: ['fenrir'],
  stats: { mass: 13, armor: 34, mobility: 18 },
  params: {
    chest: range('Chest width', 0.8, 1.35, 1),
    waist: range('Waist length', 0.7, 1.5, 1.05),
    prow: range('Breastplate', 0.6, 1.5, 1),
    collar: range('Collar', 0, 1.6, 1),
    seams: toggle('Lit seams', true),
  },
  build(b, p) {
    const w = p.chest, wy = -0.55 - p.waist, d = p.prow;
    // Waist: a dark column under chevrons that point down.
    b.loft(PROFILE.oct, [[wy - 0.1, 0.62, 0.5], [wy + 0.3, 0.58, 0.46], [-0.8, 0.78, 0.58], [-0.4, 1.2 * w, 0.84]], { mat: 'frame', panel: 1 });
    for (let i = 0; i < 4; i++) {
      const t = i / 3, y = -0.6 - t * (p.waist - 0.22), q = 1 - t * 0.2;
      b.mirror(() => b.group({ at: [0.01, y, 0.33 - t * 0.07], rot: [4 - t * 10, 24, 0] }, () => {
        b.prism([[0, -0.2 * q], [0.12, -0.1 * q], [0.36 * q, 0.06], [0.33 * q, 0.2], [0.1, 0.12], [0, 0.02]], 0.13, { mat: i % 2 ? 'tertiary' : 'secondary', bevel: 0.035, panel: 0 });
      }));
    }
    b.mirror(() => {
      // Oblique blades that carry the taper from the ribs to the hip.
      b.prism([[0.5 * w, -0.3], [0.74 * w, -0.34], [0.6 * w, -0.82], [0.36, wy + 0.16], [0.3, wy + 0.3], [0.42, -0.8]], 0.34, { rot: [0, 16, 0], mat: 'primary', bevel: 0.06, panel: 0.6 });
    });

    // Ribcage. The bright plates float on it, so every gap stays black.
    b.loft(PROFILE.oct, [[-0.44, 1.1 * w, 0.8, 0, 0.02], [0.05, 1.8 * w, 1.1], [0.6, 2.02 * w, 1.14, 0, -0.04], [0.94, 1.6 * w, 0.9, 0, -0.1], [1.08, 0.8 * w, 0.6, 0, -0.08]], { mat: 'frame' });
    b.mirror(() => {
      // Breastplate: two facets that meet in a keel.
      b.group({ at: [0, 0.36, 0.62 + 0.14 * d], rot: [-10, 30, 0] }, () => {
        b.prism([[0, 0.5], [0.46 * w, 0.52], [0.98 * w, 0.32], [1.02 * w, 0.06], [0.7 * w, -0.2], [0, -0.66]], 0.26 * d, { mat: 'primary', bevel: 0.07, bias: 0.4 });
        b.prism([[0.1, 0.4], [0.44 * w, 0.42], [0.82 * w, 0.27], [0.8 * w, 0.2], [0.42 * w, 0.32], [0.1, 0.28]], 0.26 * d + 0.05, { mat: 'white', bevel: 0.015, panel: 0 });
        if (p.seams) strip(b, [0.3, 0.035], { at: [0.62 * w, -0.03, 0.13 * d + 0.012], rot: [0, 0, 33] });
      });
      // Rib plates under it, stepped back.
      b.group({ at: [0.06, -0.1, 0.42], rot: [12, 40, 0] }, () => b.prism([[0.0, 0.1], [0.84 * w, 0.2], [0.8 * w, -0.08], [0.4 * w, -0.34], [0.06, -0.46]], 0.24, { mat: 'tertiary', bevel: 0.06, panel: 0 }));
      b.group({ at: [0.84 * w, 0.02, -0.04], rot: [0, 78, 0] }, () => {
        b.prism([[-0.44, 0.3], [0.4, 0.34], [0.34, -0.1], [0.06, -0.42], [-0.3, -0.24]], 0.18, { mat: 'secondary', bevel: 0.05, panel: 0.6 });
        vent(b, [0.34, 0.3], { at: [0, 0.06, 0.1], slats: 4 });
      });
      // Clavicle, and the collar that hides the neck from the side.
      b.prism([[0.24, 0.86], [0.42, 1.16], [1.0 * w, 1.1], [1.14 * w, 0.9], [0.9 * w, 0.72]], 0.76, { at: [0, 0, -0.08], mat: 'primary', bevel: 0.08 });
      b.prism([[0.4, 1.06], [0.56, 1.22], [0.94 * w, 1.15], [0.98 * w, 1.0]], 0.5, { at: [0, 0, -0.06], mat: 'secondary', bevel: 0.03, panel: 0 });
      if (p.collar > 0.05) b.group({ at: [0.34, 1.0, -0.06], rot: [0, 0, -20] }, () => {
        const h = 0.62 * p.collar;
        b.prism([[-0.44, 0], [0.36, 0], [0.5, h * 0.5], [0.16, h * 0.66], [-0.3, h * 1.15], [-0.56, h * 0.9]], 0.1, { axis: 'x', mat: 'tertiary', bevel: 0.03, panel: 0 });
        b.prism([[-0.4, h * 0.2], [0.24, h * 0.16], [0.36, h * 0.4], [-0.28, h * 0.8]], 0.14, { axis: 'x', mat: 'primary', bevel: 0.02, panel: 0 });
      });
      b.cyl(0.33, 0.3, { at: [1.02 * w, 0.72, -0.02], axis: 'x', mat: 'joint', bevel: 0.05, panel: 0 });
      // Shoulder blades with a thruster slot between them.
      b.group({ at: [0.42 * w, 0.42, -0.58], rot: [8, -16, 0] }, () => {
        b.prism([[-0.3, 0.5], [0.34, 0.56], [0.42, 0.1], [0.12, -0.5], [-0.2, -0.3]], 0.2, { mat: 'primary', bevel: 0.05 });
        vent(b, [0.3, 0.34], { at: [0.04, 0.14, -0.11], rot: [0, 180, 0], slats: 4, glow: 'heat' });
      });
    });
    // Sternum cradle and throat.
    b.prism([[-0.24, 0.24], [0.24, 0.24], [0.3, 0.06], [0, -0.42], [-0.3, 0.06]], 0.3, { at: [0, 0.12, 0.76], rot: [8, 0, 0], mat: 'secondary', bevel: 0.05, panel: 0 });
    b.torus(0.25, 0.045, { axis: 'z', at: [0, 0.16, 0.9], mat: 'gold', seg: 6, tube: 4, panel: 0 });
    b.prism([[0.1, 0.98], [0.46, 0.9], [0.66, 0.66], [0.4, 0.62]], 0.3, { axis: 'x', mat: 'secondary', bevel: 0.05, panel: 0 });
    b.cyl(0.2, 0.34, { at: [0, 1.1, -0.06], mat: 'frame', bevel: 0.03, panel: 0 });
    b.decal('number', [0.26, 0.26], { at: [0.44 * w, 1.0, 0.33], rot: [-20, 0, 0], mat: 'secondary' });

    b.socket('head', { at: [0, 1.24, 0], accepts: 'head', label: 'Head', default: 'head.fenrir' });
    b.socket('core', { at: [0, 0.16, 0.92], accepts: 'core', label: 'Energy core', default: 'core.crystal' });
    b.mirror((s) => b.socket(`arm.${s}`, { at: [1.24 * w, 0.72, -0.02], accepts: 'arm', label: `Arm ${s}`, default: 'arm.fenrir' }));
    b.mirror((s) => b.socket(`mount.${s}`, { at: [0.74 * w, 1.2, -0.3], accepts: 'mount', label: `Shoulder mount ${s}`, room: [2.8, 5, 3.8] }));
    b.socket('back', { at: [0, 0.45, -0.72], accepts: 'backpack', label: 'Backpack', default: 'backpack.fenrir' });
    b.socket('waist', { at: [0, wy, 0], accepts: 'pelvis', label: 'Lower body', default: 'pelvis.fenrir', optional: false });
  },
});
