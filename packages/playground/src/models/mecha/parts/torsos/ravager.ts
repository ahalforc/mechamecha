import { definePart, hose, piston, range, strip, symmetric, toggle, vent, type V2 } from '#engine';
import { spine, sweep } from './_shapes.ts';

const HULL: V2[] = symmetric([[0.16, -0.5], [0.42, -0.3], [0.5, 0.06], [0.3, 0.42], [0, 0.5]]);

export const ravagerTorso = definePart({
  id: 'torso.ravager',
  kind: 'torso',
  name: 'RAVAGER',
  blurb: 'All shoulders and no manners. It was built to stand up straight and has never once done it.',
  tags: ['ravager'],
  stats: { mass: 12, armor: 26, mobility: 20, firepower: 6 },
  params: {
    chest: range('Chest width', 0.8, 1.35, 1),
    waist: range('Waist length', 0.7, 1.5, 1.05),
    hunch: range('Hunch', 0.4, 1.5, 1),
    spikes: range('Back spikes', 0, 1.8, 1),
    furnace: toggle('Open furnace', true),
    seams: toggle('Lit seams', true),
  },
  build(b, p) {
    const w = p.chest, wy = -0.55 - p.waist, k = p.hunch;
    // Waist: bare spine and tendons, bent like a bow.
    spine(b, [[0, wy, -0.02, 0.15], [0, wy + 0.5 * p.waist, -0.12 * k, 0.16], [0, -0.4, -0.06, 0.17]], 6, { mat: 'steel', spike: 0.2 });
    b.mirror(() => {
      sweep(b, [[0.2, wy + 0.02, 0.1, 0.06], [0.24, (wy - 0.4) / 2, 0.06, 0.1], [0.42 * w, -0.34, 0.24, 0.07]], { mat: 'frame', seg: 7 });
      sweep(b, [[0.28, wy + 0.02, -0.06, 0.05], [0.34, (wy - 0.4) / 2, -0.12, 0.09], [0.6 * w, -0.3, -0.1, 0.07]], { mat: 'dark', seg: 7 });
      piston(b, [0.14, wy + 0.06, 0.2], [0.24 * w, -0.4, 0.44], 0.05);
    });
    // Chest: a wedge that leans out over the hips.
    b.group({ rot: [10 * k, 0, 0] }, () => {
      b.loft(HULL, [[-0.72, 0.42 * w, 0.4, 0, 0.12], [-0.3, 1.04 * w, 0.86, 0, 0.12], [0.24, 1.6 * w, 1.22, 0, 0.08], [0.7, 1.66 * w, 1.2, 0, -0.04], [1.0, 1.1 * w, 0.8, 0, -0.12]], { mat: 'frame', crease: 34 });
      b.mirror(() => {
        // Breast blades: overlapping, raked forward, red underneath.
        b.group({ at: [0.05, 0.34, 0.6], rot: [-4, 38, 0] }, () => {
          b.prism([[0, 0.34], [0.5 * w, 0.42], [0.94 * w, 0.16], [0.8 * w, -0.16], [0.3 * w, -0.4], [0, -0.24]], 0.16, { mat: 'primary', bevel: 0.05, panel: 0.7 });
          b.prism([[0.06, 0.12], [0.66 * w, 0.2], [0.78 * w, 0.1], [0.2 * w, -0.06]], 0.21, { mat: 'tertiary', bevel: 0.02, panel: 0 });
        });
        b.group({ at: [0.05, -0.16, 0.5], rot: [16, 42, 0] }, () => {
          b.prism([[0, 0.24], [0.76 * w, 0.3], [0.7 * w, 0.02], [0.26 * w, -0.34], [0, -0.44]], 0.14, { mat: 'primary', bevel: 0.05, panel: 0 });
          if (p.seams) strip(b, [0.44, 0.04], { at: [0.38 * w, 0.0, 0.08], rot: [0, 0, 24] });
        });
        b.group({ at: [0.72 * w, 0.02, -0.1], rot: [0, 84, 0] }, () => b.prism([[-0.4, 0.34], [0.36, 0.38], [0.3, -0.08], [-0.04, -0.46], [-0.3, -0.14]], 0.16, { mat: 'secondary', bevel: 0.05, panel: 0.6 }));
        // Hump: the shoulders stand higher than the head.
        b.prism([[-0.56, 0.5], [-0.5, 1.0 + 0.14 * k], [-0.1, 1.24 + 0.14 * k], [0.4, 1.02], [0.72, 0.62], [0.2, 0.5]], 0.62 * w, { axis: 'x', at: [0.5 * w, 0, 0], rot: [0, 0, -8], mat: 'primary', bevel: 0.09 });
        b.prism([[-0.3, 1.02], [-0.06, 1.3 + 0.14 * k], [0.36, 1.08], [0.66, 0.7], [0.4, 0.8]], 0.2 * w, { axis: 'x', at: [0.52 * w, 0, 0], rot: [0, 0, -8], mat: 'tertiary', bevel: 0.04, panel: 0 });
        if (p.spikes > 0.05) for (let i = 0; i < 2; i++) sweep(b, [[(0.36 + i * 0.32) * w, 1.02 - i * 0.08, -0.3, 0.1, 0.14], [(0.42 + i * 0.36) * w, 1.2 + 0.24 * p.spikes, -0.5 - 0.16 * p.spikes, 0.06, 0.1], [(0.4 + i * 0.4) * w, 1.3 + 0.74 * p.spikes - i * 0.16, -0.66 - 0.5 * p.spikes, 0.006]], { mat: 'secondary', seg: 4, k: 1, up: [0, 1, 0] });
        vent(b, [0.36, 0.44], { at: [0.42 * w, 0.4, -0.63], rot: [4, 180, 0], slats: 4, glow: 'heat' });
        hose(b, [0.12, 0.86, 0.3], [0.2, 0.44, 0.78], [0.14, 0.02, 0.1], 0.045, 'dark');
      });
      // Furnace mouth in the sternum.
      b.prism([[-0.2, 0.3], [0.2, 0.3], [0.26, 0.04], [0, -0.44], [-0.26, 0.04]], 0.22, { at: [0, -0.02, 0.7], mat: 'dark', bevel: 0.04, panel: 0 });
      if (p.furnace) { b.prism([[-0.13, 0.2], [0.13, 0.2], [0.17, 0.02], [0, -0.32], [-0.17, 0.02]], 0.06, { at: [0, -0.02, 0.8], mat: 'heat', bevel: 0.01, panel: 0, bias: -0.4 }); b.flare({ at: [0, 0, 0.9], r: 0.3, color: 'heat' }); }
    });
    b.mirror(() => b.cyl(0.32, 0.34, { axis: 'x', at: [1.0 * w, 0.72, 0.0], mat: 'joint', seg: 14, bevel: 0.05, panel: 0 }));

    // The head hangs in front of the chest, not on top of it.
    b.cyl(0.19, 0.5, { axis: 'z', at: [0, 0.62, 0.66], rot: [10, 0, 0], mat: 'joint', seg: 12, panel: 0 });
    b.socket('head', { at: [0, 0.52, 0.98], rot: [14, 0, 0], accepts: 'head', label: 'Head', default: 'head.ravager' });
    b.socket('core', { at: [0, -0.12, 0.84], rot: [10 * k, 0, 0], accepts: 'core', label: 'Energy core' });
    b.mirror((s) => b.socket(`arm.${s}`, { at: [1.24 * w, 0.72, 0.0], accepts: 'arm', label: `Arm ${s}`, default: 'arm.ravager' }));
    b.mirror((s) => b.socket(`mount.${s}`, { at: [0.56 * w, 1.12 + 0.1 * k, 0.1], accepts: 'mount', label: `Shoulder mount ${s}`, room: [2.8, 5, 3.8] }));
    b.socket('back', { at: [0, 0.5, -0.72], accepts: 'backpack', label: 'Backpack', default: 'backpack.stacks' });
    b.socket('waist', { at: [0, wy, 0], accepts: 'pelvis', label: 'Lower body', default: 'pelvis.ravager', optional: false });
  },
});
