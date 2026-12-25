import { PROFILE, bolts, choice, definePart, lens, range, squircle, toggle } from '#engine';
import { shell } from '../torsos/_shapes.ts';

/** No head at all: the collar carries either a caged camera or the pilot. */
export const domeHead = definePart({
  id: 'head.dome',
  kind: 'head',
  name: 'BELL JAR',
  blurb: 'No head at all: a caged camera, a pilot under glass or a small caged star. Terrible hats.',
  tags: ['vulture', 'bastion'],
  stats: { mass: 2, sensors: 28, armor: 6, firepower: 6 },
  params: {
    style: choice('Fitting', ['camera', 'canopy', 'reliquary'], 'camera'),
    size: range('Size', 0.8, 1.5, 1.1),
    bars: range('Cage bars', 3, 12, 7, 1),
    collar: range('Collar', 0.3, 1.5, 0.8),
    beacon: toggle('Beacon', true),
  },
  build(b, p) {
    b.group({ scale: p.size }, () => {
      b.cyl(0.5, 0.12, { at: [0, -0.02, 0], mat: 'frame', seg: 18, bevel: 0.03, panel: 0 });
      shell(b, 0.5, 0.62, 0.1 + 0.16 * p.collar, -0.1, { arc: 250, turn: 180, seg: 14, t: 0.09, mat: 'primary', panel: 0.8 });
      shell(b, 0.52, 0.52, 0.13, 0.04, { arc: 360, seg: 20, t: 0.07, mat: 'steel', panel: 0 });
      b.radial(10, () => bolts(b, [[0, 0.02]], 0.026, { at: [0, 0, 0.535] }));
      b.mirror(() => b.box([0.12, 0.2, 0.3], { at: [0.56, 0.06, 0], mat: 'secondary', bevel: 0.03, panel: 0 }));
    });

    const inner = (fn: () => void, y = 0.3) => b.joint('neckYaw', { axis: 'y', min: -170, max: 170, label: 'Camera turn', aim: 'yaw' }, () => {
      b.joint('neckPitch', { at: [0, y * p.size, 0], axis: 'x', min: -50, max: 50, label: 'Camera nod', aim: 'pitch' }, () => b.group({ scale: p.size }, fn));
    });

    if (p.style === 'canopy') {
      // Fighter canopy, pilot lit from below.
      b.group({ scale: p.size }, () => {
        b.loft(squircle(2.4, 14), [[-0.52, 0.42, 0.2, 0, 0.12], [-0.24, 0.72, 0.52, 0, 0.22], [0.12, 0.72, 0.56, 0, 0.24], [0.48, 0.5, 0.34, 0, 0.14], [0.74, 0.2, 0.12, 0, 0.04]], { axis: 'z', mat: 'glass', crease: 60, panel: 0 });
        for (const z of [-0.3, 0.02, 0.32]) b.loft(squircle(2.4, 14), [[z - 0.025, 0.76 - Math.max(0, z) * 0.44, 0.58 - Math.max(0, z) * 0.5, 0, 0.24 - Math.max(0, z) * 0.16], [z + 0.025, 0.755 - Math.max(0, z) * 0.44, 0.575 - Math.max(0, z) * 0.5, 0, 0.24 - Math.max(0, z) * 0.16]], { axis: 'z', mat: 'trim', panel: 0 });
        b.prism([[-0.66, 0.06], [-0.6, 0.4], [-0.3, 0.55], [0.1, 0.55], [-0.2, 0.46], [-0.4, 0.06]], 0.2, { axis: 'x', mat: 'secondary', bevel: 0.04, panel: 0 });
        b.box([0.18, 0.04, 0.04], { at: [0, 0.12, 0.66], mat: 'light', bevel: 0, panel: 0 });
        b.mirror((s) => {
          b.pipe(0.05, 0.03, 0.4, { axis: 'z', at: [0.32, 0.02, 0.6], mat: 'steel', seg: 8, panel: 0 });
          b.muzzle({ at: [0.32, 0.02, 0.86], shot: 'bolt', rate: 4, delay: s === 'L' ? 0 : 0.125, size: 0.5, color: 'glow' });
        });
      });
      // Tracking still needs something to turn: a periscope on the canopy spine.
      b.cyl(0.09 * p.size, 0.12 * p.size, { at: [0, 0.54 * p.size, 0], r2: 0.055 * p.size, mat: 'joint', seg: 8, panel: 0 });
      inner(() => {
        b.cyl(0.045, 0.12, { at: [0, -0.04, 0], mat: 'steel', seg: 6, panel: 0 });
        b.box([0.18, 0.16, 0.22], { at: [0, 0.04, 0], mat: 'frame', bevel: 0.03, panel: 0 });
        b.box([0.24, 0.05, 0.14], { at: [0, 0.12, -0.02], mat: 'secondary', bevel: 0.02, panel: 0 });
        b.box([0.12, 0.07, 0.03], { at: [0, 0.04, 0.11], mat: 'glow', bevel: 0, panel: 0 });
      }, 0.65);
    } else {
      b.group({ scale: p.size }, () => {
        const n = p.bars, H = 0.6;
        b.radial(n, () => {
          const arc: [number, number, number][] = [];
          for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI * 0.5; arc.push([0, 0.1 + Math.sin(a) * H, Math.cos(a) * 0.47]); }
          b.tube(arc, 0.026, { mat: 'steel', smooth: false, seg: 5, panel: 0 });
        }, { start: 180 / n });
        b.torus(0.4, 0.022, { at: [0, 0.42, 0], seg: 20, tube: 4, mat: 'steel', panel: 0 });
        b.cyl(0.1, 0.08, { at: [0, 0.71, 0], mat: 'primary', seg: 8, bevel: 0.02, panel: 0 });
        if (p.beacon) { b.sphere(0.055, { at: [0, 0.77, 0], mat: 'heat', seg: 8, rows: 5, panel: 0 }); b.flare({ at: [0, 0.79, 0], r: 0.2, color: 'heat', blink: 0.8 }); }
      });
      if (p.style === 'camera') inner(() => {
        b.sphere(0.24, { mat: 'white', seg: 14, rows: 8, panel: 0 });
        b.torus(0.245, 0.03, { axis: 'x', seg: 18, tube: 4, mat: 'tertiary', panel: 0 });
        lens(b, 0.17, { at: [0, 0, 0.2], color: 'glow' });
        b.mirror(() => b.loft(PROFILE.plate, [[0.2, 0.2, 0.2], [0.3, 0.12, 0.12]], { axis: 'x', mat: 'joint', panel: 0 }));
      });
      else inner(() => {
        // A small burning core kept where a skull would be.
        b.sphere(0.13, { at: [0, 0.02, 0], mat: 'energy', seg: 10, rows: 7, panel: 0 });
        b.orb({ at: [0, 0.02, 0], r: 0.2 });
        b.radial(4, () => b.blade([[-0.18, -0.02, 0.02, 0.03], [0.1, -0.05, 0.05, 0.04], [0.26, -0.004, 0.004, 0.01]], { at: [0.27, 0, 0], rot: [0, 0, 12], mat: 'gold', panel: 0 }));
        b.motes({ r: 0.4, n: 10, color: 'energy' });
        b.muzzle({ at: [0, 0.02, 0.56], shot: 'pulse', rate: 0.7, size: 0.8 });
      });
    }
    b.mirror((s) => b.socket(`crest.${s}`, { at: [0.6 * p.size, 0.12 * p.size, -0.06], accepts: 'crest', label: `Antenna ${s}` }));
  },
});
