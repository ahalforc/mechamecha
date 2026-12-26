import { definePart, hose, range, squircle, strip, symmetric, toggle, type V2 } from '#engine';
import { shell, spine } from './_shapes.ts';

/** Ribcage from above: a shallow keel in front, flat behind. */
const CAGE: V2[] = symmetric([[0.3, -0.5], [0.5, -0.18], [0.46, 0.2], [0.24, 0.44], [0, 0.5]]);

export const wraithTorso = definePart({
  id: 'torso.wraith',
  kind: 'torso',
  name: 'WRAITH',
  blurb: 'Porcelain over black muscle. Weighs less than its own shadow and is about as easy to hit.',
  tags: ['wraith'],
  stats: { mass: 8, armor: 18, mobility: 26, sensors: 6 },
  params: {
    chest: range('Chest width', 0.75, 1.25, 0.9),
    waist: range('Waist length', 0.8, 1.6, 1.2),
    plates: range('Porcelain', 0.7, 1.3, 1),
    muscle: range('Muscle cords', 0, 6, 5, 1),
    spine: toggle('Bare spine', true),
    seams: toggle('Lit seams', true),
  },
  build(b, p) {
    const w = p.chest, wy = -0.55 - p.waist, q = p.plates, soft = squircle(2.3, 18);
    // Black body all the way through. Narrowest a hand above the hips.
    b.loft(soft, [[wy - 0.08, 0.72, 0.52], [wy + 0.32, 0.6, 0.44], [wy + 0.62, 0.58, 0.44, 0, 0.01], [-0.6, 0.86 * w, 0.62, 0, 0.02], [-0.1, 1.34 * w, 0.82, 0, 0.02], [0.5, 1.7 * w, 0.92, 0, -0.03], [0.9, 1.5 * w, 0.72, 0, -0.08], [1.12, 0.52, 0.42, 0, -0.06]], { mat: 'dark', crease: 60, panel: 0 });
    b.mirror(() => {
      // Muscle: cords from the ribs down to the hip, front and side.
      for (let i = 0; i < p.muscle; i++) {
        const t = i / 5, a = 0.16 + t * 1.35;
        b.tube([[Math.sin(a) * 0.62 * w, -0.18, Math.cos(a) * 0.42], [Math.sin(a) * 0.36, (wy - 0.4) / 2 - 0.1, Math.cos(a) * 0.27], [Math.sin(a) * 0.35, wy + 0.06, Math.cos(a) * 0.27]], 0.045, { mat: i % 2 ? 'frame' : 'joint', seg: 6, panel: 0 });
      }
      // Breast: one smooth shell from collarbone to rib, open at the armpit.
      b.group({ scale: [w * q, 1, 1] }, () => {
        shell(b, 0.46, 0.86, 1.04, 0.52, { arc: 78, turn: 40, squash: 0.66, belly: 0.06, t: 0.07, mat: 'primary', panel: 0.6 });
        shell(b, 0.88, 0.8, 0.5, -0.06, { arc: 82, turn: 42, squash: 0.68, belly: 0.05, dip: 0.12, t: 0.07, mat: 'primary', panel: 0.8 });
        shell(b, 0.76, 0.54, -0.12, -0.52, { arc: 64, turn: 50, squash: 0.74, belly: 0.03, dip: 0.24, t: 0.06, mat: 'white', panel: 0 });
      });
      // Hip shell reaching up the side of the waist.
      b.group({ at: [0.3, wy + 0.1, 0.02], rot: [0, 78, 0] }, () => b.prism([[-0.24, -0.12], [0.2, -0.12], [0.18, 0.12], [0.02, 0.46], [-0.16, 0.2]], 0.1, { mat: 'primary', bevel: 0.035, panel: 0 }));
      // Shoulder ring.
      b.cyl(0.25, 0.26, { axis: 'x', at: [1.02 * w, 0.72, -0.02], mat: 'joint', seg: 18, bevel: 0.05, panel: 0 });
      b.torus(0.25, 0.03, { axis: 'x', at: [1.12 * w, 0.72, -0.02], mat: 'white', seg: 20, tube: 5, panel: 0 });
      b.prism([[0.26, 0.98], [0.42, 1.12], [0.98 * w, 0.98], [0.98 * w, 0.86]], 0.44, { at: [0, 0, -0.06], mat: 'primary', bevel: 0.07, panel: 0 });
      hose(b, [0.14, 1.12, 0.12], [0.4 * w, 0.86, 0.3], [0.04, -0.02, 0.1], 0.035, 'joint');
      hose(b, [0.16, 1.16, -0.02], [0.52 * w, 0.92, 0.12], [0.06, 0, 0.06], 0.03, 'dark');
      if (p.seams) {
        strip(b, [0.34, 0.025], { at: [0.44 * w * q, 0.505, 0.55 * q], rot: [0, 40, 0] });
      }
      // Shoulder blade.
      b.group({ at: [0.4 * w, 0.52, -0.44], rot: [6, -14, 0] }, () => b.prism([[-0.24, 0.36], [0.28, 0.4], [0.34, 0.06], [0.04, -0.52], [-0.18, -0.2]], 0.12, { mat: 'primary', bevel: 0.04, panel: 0.6 }));
    });
    // Sternum with the core sunk in it.
    b.loft(CAGE, [[-0.2, 0.2, 0.2, 0, 0.5], [0.1, 0.36, 0.26, 0, 0.52], [0.5, 0.26, 0.2, 0, 0.5]], { mat: 'frame', panel: 0 });
    b.torus(0.19, 0.03, { axis: 'z', at: [0, 0.14, 0.66], mat: 'white', seg: 20, tube: 5, panel: 0 });
    b.cyl(0.16, 0.3, { at: [0, 1.14, -0.06], mat: 'joint', seg: 12, panel: 0 });
    b.row(3, [0, 0.08, 0], () => b.torus(0.16, 0.022, { at: [0, 1.14, -0.06], mat: 'dark', seg: 14, tube: 4, panel: 0 }));
    if (p.spine) spine(b, [[0, 0.98, -0.42, 0.07], [0, 0.2, -0.46, 0.08], [0, -0.6, -0.34, 0.075], [0, wy + 0.06, -0.26, 0.07]], 9, { mat: 'steel', spike: 0 });

    b.socket('head', { at: [0, 1.24, 0], accepts: 'head', label: 'Head', default: 'head.wraith' });
    b.socket('core', { at: [0, 0.14, 0.66], accepts: 'core', label: 'Energy core', default: 'core.orb' });
    b.mirror((s) => b.socket(`arm.${s}`, { at: [1.24 * w, 0.72, -0.02], accepts: 'arm', label: `Arm ${s}`, default: 'arm.wraith' }));
    b.mirror((s) => b.socket(`mount.${s}`, { at: [0.66 * w, 1.0, -0.26], accepts: 'mount', label: `Shoulder mount ${s}`, room: [2.8, 5, 3.8], ...(s === 'L' ? { default: 'mount.shoulder-gun' } : {}) }));
    b.socket('back', { at: [0, 0.45, -0.56], accepts: 'backpack', label: 'Backpack' });
    b.socket('waist', { at: [0, wy, 0], accepts: 'pelvis', label: 'Lower body', default: 'pelvis.wraith', optional: false });
  },
});
