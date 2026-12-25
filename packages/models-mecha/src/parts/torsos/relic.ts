import { definePart, range, squircle, toggle } from '#engine';
import { spine, sweep, type Node } from './_shapes.ts';

export const relicTorso = definePart({
  id: 'torso.relic',
  kind: 'torso',
  name: 'OSSUARY',
  blurb: 'Open rib cage around the reactor. Somebody dug it up, somebody else plugged it in, and it breathes.',
  tags: ['relic'],
  stats: { mass: 15, armor: 26, mobility: 14, output: 20 },
  params: {
    chest: range('Chest width', 0.8, 1.35, 1),
    ribs: range('Rib pairs', 3, 7, 5),
    gape: range('Rib opening', 0, 1, 0.35),
    spines: range('Dorsal spines', 0, 1.8, 0.9),
    waist: range('Waist length', 0.75, 1.6, 1.1),
    organs: toggle('Lit organs', true),
  },
  build(b, p) {
    const w = p.chest, wy = -0.55 - p.waist;

    // Backbone: hollow-bellied S-curve, bare at the waist.
    const back: Node[] = [[0, 1.12, -0.18, 0.13], [0, 0.72, -0.42, 0.16], [0, 0.1, -0.5, 0.17], [0, -0.5, -0.32, 0.16], [0, (wy - 0.6) / 2, -0.12, 0.15], [0, wy, -0.02, 0.17]];
    b.tube(back.map(([x, y, z]) => [x, y, z] as const), 0.1, { mat: 'dark' });
    spine(b, back, 11, { spike: p.spines, out: [0, 0.35, -1] });
    // Sinew strung from ribs to hips. The gaps between are meant to be seen through.
    b.mirror(() => {
      sweep(b, [[0.52 * w, -0.34, 0.2, 0.05], [0.3, (wy - 0.4) / 2, 0.16, 0.1], [0.2, wy + 0.02, 0.12, 0.07]], { mat: 'secondary', circuit: 1 });
      sweep(b, [[0.62 * w, -0.28, -0.1, 0.05], [0.36, (wy - 0.4) / 2, 0, 0.09], [0.26, wy + 0.02, -0.04, 0.07]], { mat: 'frame' });
      sweep(b, [[0.2, -0.5, 0.34, 0.03], [0.12, (wy - 0.5) / 2, 0.26, 0.06], [0.1, wy + 0.02, 0.2, 0.05]], { mat: 'joint' });
    });
    if (p.organs) {
      const g = (wy - 0.5) / 2;
      b.sphere(0.13, { at: [0.02, g + 0.12, 0.1], squash: [1, 1.5, 0.9], mat: 'energy', seg: 8, rows: 6, panel: 0 });
      b.sphere(0.09, { at: [-0.08, g - 0.16, 0.1], squash: [1, 1.3, 1], mat: 'glow', seg: 8, rows: 6, panel: 0 });
      b.flare({ at: [0, g, 0.2], r: 0.3, color: 'energy' });
    }
    b.lathe([[0.2, wy - 0.06], [0.34, wy + 0.02], [0.3, wy + 0.16], [0.18, wy + 0.24]], { seg: 10, mat: 'white', panel: 0, crease: 40 });

    // Dark pleura behind the cage so the ribs read as bone against shadow.
    b.loft(squircle(2.3, 12), [[-0.34, 0.7 * w, 0.4, 0, -0.2], [0.1, 1.2 * w, 0.56, 0, -0.24], [0.6, 1.3 * w, 0.56, 0, -0.22], [1.0, 0.7 * w, 0.4, 0, -0.16]], { mat: 'dark', crease: 60, panel: 0 });
    b.loft(squircle(2.3, 10), [[-0.2, 0.3, 0.16, 0, 0.1], [0.18, 0.56, 0.2, 0, 0.12], [0.56, 0.3, 0.16, 0, 0.1]], { mat: 'secondary', circuit: 1, crease: 60, panel: 0 });

    // Ribs hinge at the backbone: breathing at rest, thrown wide in combat.
    const n = p.ribs;
    b.mirror((s) => {
      b.joint(`cage${s}`, { at: [0.12, 0, -0.42], axis: 'y', min: -8, max: 55, rest: p.gape * 16, deploy: 16 + p.gape * 24, sway: [2.6, 0.24, 0], label: 'Rib cage' }, () => {
        for (let i = 0; i < n; i++) {
          const t = i / (n - 1), y = 0.82 - t * 1.12;
          const o = (0.74 + 0.34 * Math.sin((0.25 + t * 0.62) * Math.PI)) * w * (1 - 0.16 * t);
          const reach = 1 - Math.max(0, t - 0.55) * 1.15; // floating ribs stop short
          const r = 0.104 - 0.022 * t;
          sweep(b, [
            [0, y, 0, r * 0.9, r * 0.7],
            [o * 0.72, y + 0.05, 0.02, r * 1.15, r * 0.8],
            [o * 0.94, y - 0.07, 0.46, r * 1.2, r * 0.75],
            [o * 0.78 - 0.02, y - 0.2, 0.86 * reach + 0.06, r, r * 0.7],
            [o * (1 - reach) * 0.6 + 0.24 * reach, y - 0.3, 1.12 * reach + 0.02, 0.012],
          ], { mat: 'white', seg: 6, steps: 3, up: [0.2, 0, 1], k: 1.6 });
        }
        // Intercostal strand ties the cage together at the flank.
        sweep(b, [[0.62 * w, 0.8, 0.2, 0.04], [0.84 * w, 0.3, 0.34, 0.06], [0.7 * w, -0.3, 0.34, 0.03]], { mat: 'secondary', circuit: 1 });
      });

      // Collar bone, shoulder blade and a hooded socket for the arm.
      sweep(b, [[0.08, 0.86, 0.46, 0.08, 0.12], [0.5 * w, 1.06, 0.42, 0.09, 0.13], [0.92 * w, 0.98, 0.1, 0.11, 0.17], [1.16 * w, 0.78, -0.02, 0.14]], { mat: 'primary', k: 1.5, seg: 8, crease: 40 });
      sweep(b, [[0.1, 1.2, -0.12, 0.07], [0.42 * w, 1.08, -0.14, 0.17], [0.9 * w, 0.86, -0.12, 0.2], [1.12 * w, 0.72, -0.04, 0.16]], { mat: 'secondary', circuit: 1, seg: 8 });
      b.prism([[0.24, 0.98], [0.78 * w, 1.12], [1.12 * w, 0.92], [0.92 * w, 0.5], [0.5, -0.16], [0.34, 0.3]], 0.14, { at: [0, 0, -0.52], rot: [6, -14, 0], mat: 'primary', bevel: 0.05 });
      sweep(b, [[0.92 * w, 1.02, -0.46, 0.1], [1.08 * w, 1.22, -0.62, 0.07], [1.12 * w, 1.52, -0.66, 0.01]], { mat: 'white', k: 1, seg: 4 });
      b.sphere(0.27, { at: [1.06 * w, 0.72, -0.02], mat: 'joint', panel: 0 });
    });

    // Breastbone: stops short, leaving the heart exposed.
    b.joint('sternum', { slide: 'z', min: -0.1, max: 0.2, sway: [0.018, 0.24, 0.05], hidden: true }, () => {
      b.prism([[0.2, 0.98], [0.52, 0.94], [0.66, 0.74], [0.62, 0.5], [0.72, 0.28], [0.5, 0.46], [0.36, 0.66]], 0.2, { axis: 'x', mat: 'primary', bevel: 0.05, panel: 0 });
      b.mirror(() => b.prism([[0.04, 0.96], [0.26, 0.9], [0.2, 0.68], [0.06, 0.56]], 0.14, { at: [0, 0, 0.54], rot: [-8, 16, 0], mat: 'primary', bevel: 0.04, panel: 0 }));
      // Wax seal of whoever keeps the bones.
      b.cyl(0.17, 0.08, { axis: 'z', at: [0, 0.82, 0.7], rot: [-10, 0, 0], seg: 9, mat: 'gold', bevel: 0.02, panel: 0 });
      b.cyl(0.14, 0.1, { axis: 'z', at: [0, 0.82, 0.7], rot: [-10, 0, 0], seg: 9, mat: 'secondary', bevel: 0.01, panel: 0 });
      b.decal('emblem', [0.2, 0.2], { at: [0, 0.83, 0.754], rot: [-10, 0, 0], mat: 'white' });
    });
    b.cyl(0.17, 0.4, { at: [0, 1.06, -0.1], mat: 'frame', panel: 0 });
    b.mirror(() => sweep(b, [[0.12, 0.9, 0.3, 0.05], [0.17, 1.08, 0.1, 0.06], [0.14, 1.26, -0.04, 0.04]], { mat: 'joint' }));
    b.motes({ at: [0, 0.2, 0.3], r: 0.7, n: 16, color: 'energy', rise: 0.9 });

    b.socket('head', { at: [0, 1.24, 0], accepts: 'head', label: 'Head', default: 'head.relic' });
    b.socket('core', { at: [0, 0.16, 0.42], accepts: 'core', label: 'Energy core', default: 'core.heart' });
    b.mirror((s) => b.socket(`arm.${s}`, { at: [1.24 * w, 0.72, -0.02], accepts: 'arm', label: `Arm ${s}`, default: 'arm.relic' }));
    b.mirror((s) => b.socket(`mount.${s}`, { at: [0.72 * w, 1.16, -0.3], accepts: 'mount', label: `Shoulder mount ${s}`, room: [2.8, 5, 3.8] }));
    b.socket('back', { at: [0, 0.45, -0.72], accepts: 'backpack', label: 'Backpack', default: null });
    b.socket('waist', { at: [0, wy, 0], accepts: 'pelvis', label: 'Lower body', default: 'pelvis.naga', optional: false });
  },
});
