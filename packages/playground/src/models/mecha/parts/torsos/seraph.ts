import { PROFILE, definePart, hose, range, squircle, strip, symmetric, toggle, vent, type V2 } from '#engine';
import { shell } from './_shapes.ts';

/** Intake section, points are (x, y): flat brow, bevelled shoulders, narrow chin. */
const WEDGE: V2[] = symmetric([[0.3, -0.5], [0.46, -0.3], [0.5, 0.1], [0.4, 0.42], [0.24, 0.5]]);

export const seraph = definePart({
  id: 'torso.seraph',
  kind: 'torso',
  name: 'SERAPH',
  blurb: 'Orbital-frame chassis. Narrow waist, forward intakes, open reactor cradle.',
  tags: ['seraph'],
  stats: { mass: 14, armor: 32, power: 0, mobility: 14 },
  params: {
    chest: range('Chest width', 0.8, 1.35, 1),
    waist: range('Waist length', 0.7, 1.5, 1),
    intakes: range('Intake reach', 0.4, 1.6, 1),
    ribs: toggle('Exposed spine plates', true),
  },
  build(b, p) {
    const w = p.chest, wy = -0.55 - p.waist;
    const limb = squircle(2.8, 14);

    // Abdomen: dark inner body with traces, ceramic plates down the front.
    b.loft(limb, [[wy - 0.1, 0.62, 0.5], [wy + 0.25, 0.6, 0.48], [-0.85, 0.8, 0.62, 0, 0.02], [-0.45, 1.16 * w, 0.82, 0, 0.05], [-0.2, 1.3 * w, 0.8]], { mat: 'secondary', circuit: 1, panel: 1.2, crease: 50 });
    if (p.ribs) {
      const n = 5, h = p.waist / n;
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1), q = 1 - t * 0.26;
        b.group({ at: [0, -0.6 - i * h, 0.4 - t * 0.11], rot: [8 - t * 16, 0, 0] }, () => {
          b.prism([[0, -0.11 * q], [0.23 * q, 0.02], [0.2 * q, 0.13], [0, 0.04], [-0.2 * q, 0.13], [-0.23 * q, 0.02]], 0.16, { mat: 'white', bias: 0.6, bevel: 0.035, panel: 0 });
          b.box([0.09 * q, 0.13, 0.17], { at: [0, 0.03, 0.01], mat: 'joint', bevel: 0.02, panel: 0 });
        });
      }
    }
    b.mirror(() => {
      hose(b, [0.34, wy + 0.08, -0.1], [0.52, -0.5, -0.12], [0.14, 0, 0], 0.045, 'joint');
      hose(b, [0.24, wy + 0.06, -0.17], [0.42, -0.42, -0.2], [0.12, 0, -0.04], 0.03, 'dark');
      // Flank plate over the oblique, stepping down toward the hip.
      b.prism([[0.0, 0.0], [0.3, 0.06], [0.24, -0.34], [0.08, -0.56], [-0.02, -0.3]], 0.1, { at: [0.34 * w, -0.42, 0.24], rot: [6, 52, 0], mat: 'primary', bevel: 0.035, panel: 0 });
    });

    // Ribcage: dark core. Everything lighter is a separate plate, so the seams between them stay black.
    b.loft(PROFILE.oct, [[-0.4, 1.16 * w, 0.88, 0, 0.02], [0.05, 1.86 * w, 1.16, 0, 0.02], [0.55, 2.1 * w, 1.2, 0, -0.04], [0.92, 1.66 * w, 0.96, 0, -0.1], [1.1, 0.9 * w, 0.68, 0, -0.08]], { mat: 'frame' });
    b.loft(PROFILE.plate, [[0.7, 1.45 * w, 1.0, 0, -0.32], [1.02, 1.2 * w, 0.8, 0, -0.38], [1.2, 0.8 * w, 0.4, 0, -0.42]], { mat: 'primary' });
    // Gorget: stepped neck ring, open at the throat.
    shell(b, 0.31, 0.42, 1.22, 1.0, { arc: 296, squash: 0.96, dip: 0.05, t: 0.07, at: [0, 0, -0.06], mat: 'primary', bias: -0.4, panel: 0 });
    b.torus(0.27, 0.035, { at: [0, 1.2, -0.06], mat: 'gold', seg: 18, tube: 5, panel: 0 });

    b.mirror(() => {
      // Breast plates above the intakes, rib plates hooking under them.
      b.group({ at: [0, 0, -0.03], scale: [w, 1, 1] }, () => {
        shell(b, 0.46, 0.86, 1.1, 0.74, { arc: 60, turn: 34, squash: 0.7, belly: 0.05, t: 0.08, mat: 'tertiary', panel: 1.2 });
        shell(b, 0.89, 1.02, 0.7, 0.42, { arc: 58, turn: 37, squash: 0.65, belly: 0.03, t: 0.08, mat: 'tertiary', bias: -0.3, panel: 0.8 });
        shell(b, 1.02, 0.9, 0.16, -0.14, { arc: 84, turn: 50, squash: 0.68, belly: 0.03, dip: 0.1, t: 0.08, mat: 'tertiary', bias: 0.7, panel: 1 });
        shell(b, 0.88, 0.68, -0.16, -0.42, { arc: 70, turn: 46, squash: 0.74, belly: 0.03, dip: 0.24, t: 0.08, mat: 'tertiary', bias: 0.6, panel: 0.8 });
      });
      // Pectoral wedge reaching forward, with a real mouth.
      const z = 0.62 + 0.62 * p.intakes, q = w;
      b.group({ at: [0.54 * w, 0.33, 0.28], rot: [9, 9, 0] }, () => {
        b.loft(WEDGE, [[-0.1, 0.92 * q, 0.7], [0.28, 0.9 * q, 0.62, 0, 0.02], [z * 0.74, 0.76 * q, 0.44, -0.03, 0.02], [z, 0.68 * q, 0.35, -0.04, 0.01], [z + 0.015, 0.56 * q, 0.25, -0.04, 0.01], [z - 0.16, 0.5 * q, 0.21, -0.04, 0.01]], { axis: 'z', mat: 'white', panel: 0.8 });
        b.box([0.52 * q, 0.23, 0.04], { at: [-0.04, 0.01, z - 0.145], mat: 'dark', bevel: 0, panel: 0 });
        for (const x of [-0.13, 0.05]) b.box([0.028, 0.23, 0.12], { at: [x * q, 0.01, z - 0.08], rot: [0, 12, 0], mat: 'joint', bevel: 0.006, panel: 0 });
        // Top spine, side slab and chin.
        b.prism([[0.04, 0.3], [0.4, 0.34], [z * 0.82, 0.24], [z * 0.7, 0.19], [0.1, 0.24]], 0.26 * q, { axis: 'x', at: [-0.03, 0, 0], mat: 'primary', bevel: 0.04, panel: 0 });
        b.prism([[-0.06, 0.24], [0.34, 0.2], [z * 0.76, 0.06], [z * 0.7, -0.1], [0.3, -0.22], [-0.06, -0.26]], 0.1, { axis: 'x', at: [0.45 * q, 0, 0], rot: [0, -7, 0], mat: 'primary', bevel: 0.035, panel: 0.5 });
        strip(b, [0.34, 0.04], { at: [0.45 * q + 0.018, 0.03, 0.3], rot: [0, 83, 0] });
        b.prism([[0.2, -0.4], [z * 0.82, -0.2], [z * 0.95, -0.11], [0.0, -0.16]], 0.6 * q, { axis: 'x', at: [-0.03, 0, 0], mat: 'secondary', bevel: 0.04, panel: 0 });
      });
      // Collar and clavicle: two plates with a seam, and a bearing on the front.
      b.loft(PROFILE.plate, [[0.2, 0.54, 0.36, -0.05, 1.02], [0.56 * w, 0.6, 0.42, -0.04, 1.02]], { axis: 'x', mat: 'primary', bias: 0.2, panel: 0.6 });
      b.loft(PROFILE.plate, [[0.6 * w, 0.68, 0.46, -0.02, 0.99], [1.08 * w, 0.6, 0.5, 0, 0.86]], { axis: 'x', mat: 'primary', circuit: 0.6 });
      b.cyl(0.13, 0.08, { axis: 'z', at: [0.84 * w, 0.92, 0.31], rot: [0, 6, 0], mat: 'joint', seg: 14, bevel: 0.02, panel: 0 });
      b.cyl(0.055, 0.12, { axis: 'z', at: [0.84 * w, 0.92, 0.315], rot: [0, 6, 0], mat: 'gold', seg: 8, bevel: 0.015, panel: 0 });
      b.prism([[0.18, 1.0], [0.34, 1.42], [0.5, 1.46], [0.62, 1.06]], 0.3, { at: [0, 0, -0.18], rot: [-10, 0, 0], mat: 'secondary', bevel: 0.05 });
      vent(b, [0.42, 0.3], { at: [0.62 * w, 0.62, -0.72], rot: [0, 180, 0], slats: 4 });
      b.cyl(0.34, 0.3, { at: [1.02 * w, 0.72, -0.02], axis: 'x', mat: 'joint', bevel: 0.05, panel: 0 });
    });

    // Reactor cradle between the intakes, sternum above, prow below.
    b.torus(0.3, 0.06, { at: [0, 0.18, 0.72], axis: 'z', mat: 'joint', tube: 5, panel: 0 });
    b.cyl(0.28, 0.24, { at: [0, 0.18, 0.62], axis: 'z', mat: 'dark', panel: 0 });
    b.prism([[0.2, 0.7], [0.5, 0.72], [0.78, 0.54], [0.76, 0.46], [0.4, 0.42]], 0.24, { axis: 'x', mat: 'secondary', bevel: 0.04, panel: 0 });
    b.group({ at: [0, 0.76, 0.54], rot: [-40, 0, 0] }, () => {
      b.prism([[-0.12, 0.16], [0.12, 0.16], [0.25, 0.05], [0.13, -0.2], [0, -0.27], [-0.13, -0.2], [-0.25, 0.05]], 0.16, { mat: 'primary', bias: 0.3, bevel: 0.05, panel: 0 });
      b.prism([[-0.15, 0.045], [0, -0.03], [0.15, 0.045], [0.13, 0.085], [0, 0.02], [-0.13, 0.085]], 0.19, { mat: 'glow', bevel: 0.01, panel: 0 });
    });
    b.prism([[0.4, -0.06], [0.76, -0.12], [0.74, -0.26], [0.42, -0.52]], 0.3, { axis: 'x', mat: 'gold', bevel: 0.05, panel: 0 });
    b.cyl(0.2, 0.3, { at: [0, 1.15, -0.06], mat: 'frame', bevel: 0.03, panel: 0 });

    b.socket('head', { at: [0, 1.24, 0], accepts: 'head', label: 'Head', default: 'head.seraph' });
    b.socket('core', { at: [0, 0.18, 0.74], accepts: 'core', label: 'Energy core', default: 'core.orb' });
    b.mirror((s) => b.socket(`arm.${s}`, { at: [1.24 * w, 0.72, -0.02], accepts: 'arm', label: `Arm ${s}`, default: 'arm.seraph' }));
    b.mirror((s) => b.socket(`mount.${s}`, { at: [0.72 * w, 1.2, -0.3], accepts: 'mount', label: `Shoulder mount ${s}`, room: [2.8, 5, 3.8] }));
    b.socket('back', { at: [0, 0.45, -0.72], accepts: 'backpack', label: 'Backpack', default: 'backpack.seraph' });
    b.socket('waist', { at: [0, wy, 0], accepts: 'pelvis', label: 'Lower body', default: 'pelvis.seraph', optional: false });
  },
});
