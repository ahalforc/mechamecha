import { PROFILE, definePart, range, squircle, toggle } from '#engine';
import { lames, rope, shell, sweep } from './_shapes.ts';

export const oniTorso = definePart({
  id: 'torso.oni',
  kind: 'torso',
  name: 'DO-MARU',
  blurb: 'Lacquered samurai cuirass. Can carry a second pair of arms, in the lower arm sockets.',
  tags: ['oni'],
  stats: { mass: 18, armor: 44, mobility: 8 },
  params: {
    chest: range('Chest width', 0.85, 1.35, 1.05),
    collar: range('Collar height', 0, 1.7, 1),
    waist: range('Waist length', 0.75, 1.4, 1),
    rays: range('Sun rays', 0, 16, 12, 1),
    rope: toggle('Binding rope', true),
    asura: toggle('Second arm sockets', true),
  },
  build(b, p) {
    const w = p.chest, wy = -0.55 - p.waist;

    // Under-suit, then a pagoda of hoops from the ribs to the waist.
    b.loft(squircle(2.6, 12), [[wy - 0.1, 0.6, 0.54], [-0.4, 0.9 * w, 0.7]], { mat: 'frame', panel: 0 });
    const n = 4, top = -0.34, h = (top - wy - 0.02) / n;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), y = top - i * h, r = (0.66 - 0.2 * t) * (1 + (w - 1) * (1 - t));
      shell(b, r * 0.9, r, y, y - h * 1.12, { arc: 360, seg: 16, squash: 0.8, t: 0.07, mat: i % 2 ? 'secondary' : 'primary', panel: 0 });
      shell(b, r + 0.015, r + 0.025, y - h * 0.86, y - h * 1.14, { arc: 360, seg: 16, squash: 0.81, t: 0.07, mat: 'gold', panel: 0 });
    }

    // Cuirass: deep barrel with a hard keel.
    b.loft(squircle(2.9, 16), [[-0.46, 1.3 * w, 0.96, 0, 0.02], [-0.1, 1.72 * w, 1.24, 0, 0.05], [0.4, 1.96 * w, 1.3, 0, 0.02], [0.82, 1.76 * w, 1.06, 0, -0.06], [1.06, 1.0 * w, 0.74, 0, -0.08]], { mat: 'primary', crease: 44, panel: 0.7 });
    shell(b, 0.7 * w, 0.68 * w, -0.3, -0.52, { arc: 150, squash: 0.76, t: 0.08, at: [0, 0, 0.04], mat: 'gold', panel: 0 });
    b.mirror((s) => {
      // Crossed breast plates, edged in gold, each with a hanging flap over the armpit.
      const v: [number, number][] = [[0.0, -0.22], [0.2, -0.32], [0.74 * w, 0.0], [0.94 * w, 0.42], [0.86 * w, 0.86], [0.52 * w, 0.98], [0.16, 0.52]];
      b.prism(v, 0.22, { at: [0.02, 0, 0.62], rot: [-3, 14, 0], mat: 'secondary', bevel: 0.06, panel: 0.6 });
      b.prism([[0.0, -0.24], [0.2, -0.35], [0.76 * w, -0.03], [0.74 * w, 0.06], [0.2, -0.23], [0.06, -0.14]], 0.3, { at: [0.02, 0, 0.63], rot: [-3, 14, 0], mat: 'gold', bevel: 0.03, panel: 0 });
      b.prism([[0.1, 0.46], [0.18, 0.4], [0.58 * w, 0.92], [0.5 * w, 1.02]], 0.3, { at: [0.02, 0, 0.62], rot: [-3, 14, 0], mat: 'gold', bevel: 0.03, panel: 0 });
      b.joint(`flap${s}`, { at: [0.72 * w, 0.72, 0.66], axis: 'x', min: -30, max: 20, rest: -8, label: 'Breast flap', sway: [1.6, 0.27, s === 'L' ? 0 : 0.2] }, () => {
        lames(b, 3, 0.4, 0.56, { at: [0, 0, -0.36], arc: 62, t: 0.05, flare: 0.012, mat: 'primary', laces: 3 });
      });
      // Shoulder strap and joint boss.
      b.loft(PROFILE.plate, [[0.3, 0.56, 0.24, -0.08, 1.02], [0.8 * w, 0.66, 0.34, -0.06, 0.98], [1.06 * w, 0.56, 0.44, -0.02, 0.8]], { axis: 'x', mat: 'secondary' });
      b.cyl(0.36, 0.28, { at: [1.02 * w, 0.72, -0.02], axis: 'x', mat: 'joint', bevel: 0.05, panel: 0 });
      b.torus(0.34, 0.05, { at: [1.1 * w, 0.72, -0.02], axis: 'x', mat: 'gold', tube: 5, seg: 16, panel: 0 });
      // Tassel cords.
      rope(b, [[0.5 * w, 0.78, 0.76], [0.58 * w, 0.5, 0.9], [0.5 * w, 0.16, 0.86]], 0.045, { mat: 'tertiary', steps: 5 });
      b.cyl(0.05, 0.26, { r2: 0.09, at: [0.5 * w, 0.02, 0.86], rot: [180, 0, 0], seg: 7, mat: 'tertiary', panel: 0 });
      b.cyl(0.07, 0.07, { at: [0.5 * w, 0.17, 0.86], seg: 7, mat: 'gold', panel: 0 });
    });

    // Sun disc around the reactor.
    const cy = 0.16, cz = 0.86;
    b.cyl(0.36, 0.3, { at: [0, cy, cz - 0.17], axis: 'z', seg: 18, bevel: 0.04, mat: 'dark', panel: 0 });
    b.torus(0.36, 0.055, { at: [0, cy, cz - 0.02], axis: 'z', seg: 20, tube: 6, mat: 'gold', panel: 0 });
    b.group({ at: [0, cy, cz - 0.06] }, () => b.radial(p.rays, (i) => b.blade([[0.34, -0.055, 0.055, 0.07], [i % 2 ? 0.52 : 0.66, -0.01, 0.01, 0.03]], { mat: 'gold', panel: 0 }), { axis: 'z' }));

    // Wide war collar, lined, with gold lips. Open at the front.
    if (p.collar > 0.05) {
      const c = p.collar, r = 0.62 + 0.36 * c;
      b.group({ at: [0, 0, -0.1], rot: [-7, 0, 0] }, () => {
        shell(b, r, 0.52, 1.02 + 0.62 * c, 0.9, { arc: 226, turn: 180, seg: 12, squash: 0.86, t: 0.05, peak: -0.26 * c, mat: 'secondary', panel: 0.5 });
        shell(b, r - 0.06, 0.46, 1.0 + 0.6 * c, 0.92, { arc: 218, turn: 180, seg: 12, squash: 0.86, t: 0.03, peak: -0.25 * c, mat: 'tertiary', panel: 0 });
        shell(b, r + 0.03, r - 0.01, 1.07 + 0.62 * c, 0.99 + 0.62 * c, { arc: 228, turn: 180, seg: 12, squash: 0.86, t: 0.1, raise: 0.26 * c, mat: 'gold', panel: 0 });
        // House crest on the back of the collar, above any backpack.
        if (c > 0.5) b.decal('emblem', [0.42, 0.42], { at: [0, 0.98 + 0.4 * c, -0.86 * (0.585 + 0.23 * c) - 0.045], rot: [28, 180, 0], mat: 'gold' });
      });
    }
    b.cyl(0.28, 0.3, { at: [0, 1.1, -0.04], mat: 'frame', bevel: 0.04, panel: 0 });
    b.torus(0.32, 0.05, { at: [0, 1.18, -0.04], mat: 'gold', tube: 5, seg: 16, panel: 0 });

    // Shimenawa: rope round the waist, knot, folded paper streamers.
    if (p.rope) {
      const y = wy + 0.2, R = 0.56, pts: [number, number, number][] = [];
      for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI * 2; pts.push([Math.sin(a) * R, y - 0.05 * Math.cos(a), Math.cos(a) * R * 0.84]); }
      rope(b, pts, 0.1, { mat: 'white', steps: 4 });
      b.sphere(0.15, { at: [0, y - 0.05, 0.52], mat: 'white', seg: 8, rows: 6, squash: [1.2, 0.9, 0.9], panel: 0 });
      b.sphere(0.075, { at: [0, y - 0.05, 0.66], mat: 'gold', seg: 8, rows: 6, panel: 0 });
      b.mirror((s) => b.joint(`streamer${s}`, { at: [0.27, y - 0.08, 0.52], axis: 'x', min: -50, max: 30, rest: -6, sway: [5, 0.33, s === 'L' ? 0 : 0.3], label: 'Streamer' }, () => {
        const z: [number, number][] = [[-0.08, 0.02], [0.08, 0.02], [0.08, -0.16], [0.16, -0.18], [0.16, -0.36], [0.24, -0.38], [0.24, -0.62], [0.08, -0.56], [0.08, -0.34], [0.0, -0.34], [0.0, -0.16], [-0.08, -0.16]];
        b.prism(z, 0.03, { rot: [0, 18, 0], mat: 'white', bevel: 0, panel: 0, bias: 0.6 });
      }));
    }

    // Back plate with hooked ridge spines either side of the pack.
    b.prism([[-0.72 * w, 0.9], [0.72 * w, 0.9], [0.62 * w, 0.0], [0, -0.34], [-0.62 * w, 0.0]], 0.2, { at: [0, 0, -0.62], mat: 'secondary', bevel: 0.06 });
    b.decal('number', [0.7, 0.6], { at: [0, 0.36, -0.724], rot: [0, 180, 0], mat: 'gold' });
    b.mirror(() => {
      for (let i = 0; i < 3; i++) sweep(b, [[0.7 * w, 0.72 - i * 0.3, -0.6, 0.08], [0.78 * w, 0.76 - i * 0.3, -0.84, 0.06], [0.76 * w, 0.92 - i * 0.3, -1.02 + i * 0.05, 0.01]], { mat: 'gold', k: 1, seg: 4 });
    });

    b.socket('head', { at: [0, 1.36, 0.04], accepts: 'head', label: 'Head', default: 'head.oni' });
    b.socket('core', { at: [0, cy, cz], accepts: 'core', label: 'Energy core', default: 'core.tomoe' });
    b.mirror((s) => b.socket(`arm.${s}`, { at: [1.24 * w, 0.72, -0.02], accepts: 'arm', label: `Arm ${s}`, default: 'arm.oni' }));
    if (p.asura) {
      b.mirror((s) => {
        // Without an arm this is a lacquered boss, with one the shoulder ball swallows it.
        b.group({ at: [0.84 * w, 0.02, -0.3], rot: [0, 14, 0] }, () => {
          b.cyl(0.27, 0.4, { axis: 'x', mat: 'secondary', bevel: 0.05, seg: 12, panel: 0 });
          b.torus(0.26, 0.04, { at: [0.17, 0, 0], axis: 'x', mat: 'gold', tube: 4, seg: 14, panel: 0 });
          b.cyl(0.2, 0.1, { at: [0.2, 0, 0], axis: 'x', r2: 0.15, mat: 'primary', seg: 12, panel: 0 });
          b.cyl(0.075, 0.12, { at: [0.23, 0, 0], axis: 'x', mat: 'gold', seg: 6, bevel: 0.02, panel: 0 });
        });
        b.socket(`arm2.${s}`, { at: [1.1 * w, 0.02, -0.34], rot: [24, 14, 26], accepts: 'arm', label: `Lower arm ${s}` });
      });
    }
    b.mirror((s) => b.socket(`mount.${s}`, { at: [0.72 * w, 1.16, -0.3], accepts: 'mount', label: `Shoulder mount ${s}`, room: [2.8, 5, 3.8] }));
    b.socket('back', { at: [0, 0.45, -0.72], accepts: 'backpack', label: 'Backpack', default: 'backpack.banner' });
    b.socket('waist', { at: [0, wy, 0], accepts: 'pelvis', label: 'Lower body', default: 'pelvis.oni', optional: false });
  },
});
