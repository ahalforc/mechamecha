import { definePart, range, squircle, type V2 } from '#engine';
import { horn } from '../monsters/_kit.ts';
import { PAD } from './pad.ts';

/** What a city does not build itself. One bone each, so a prop is one draw call. A person here would be 0.62 units tall. */

export const rock = definePart({
  id: 'scene.rock', kind: 'scene', name: 'Rock', blurb: 'Older than the war.',
  params: { height: range('Height', 2, 26, 9), width: range('Width', 2, 12, 5), lean: range('Lean', 0, 1, 0.4) },
  build(b, p) {
    b.group({ panel: 0, crease: 0 }, () => {
      for (let i = 0; i < 4; i++) {
        const k = i ? b.rand(0.25, 0.65) : 1, a = b.rand(0, 360), h = p.height * k, w = p.width * (i ? 0.55 : 1), out = i ? p.width * 0.42 : 0, ring: V2[] = squircle(2.4, 7).map(([x, z]) => [x * b.rand(0.78, 1.18), z * b.rand(0.78, 1.18)]);
        b.group({ rot: [0, a, 0] }, () => b.loft(ring, [[-2.5, w * 1.15, w], [h * 0.25, w * b.rand(0.8, 1), w * 0.86, h * 0.03 * p.lean, 0], [h * 0.6, w * b.rand(0.5, 0.75), w * 0.6, h * 0.12 * p.lean, 0], [h * 0.9, w * 0.34, w * 0.36, h * 0.24 * p.lean, 0.2], [h, w * 0.1, w * 0.14, h * 0.28 * p.lean, 0.1]], { at: [0, 0, out], mat: i % 2 ? 'secondary' : 'primary' }));
      }
    });
  },
});

export const ribs = definePart({
  id: 'scene.ribs', kind: 'scene', name: 'Ribs', blurb: 'Something big lay down here once.',
  params: { size: range('Size', 4, 12, 7), pairs: range('Pairs', 3, 8, 5) },
  build(b, p) {
    b.group({ panel: 0 }, () => {
      for (let i = 0; i < p.pairs; i++) {
        const k = Math.sin(((i + 1) / (p.pairs + 1)) * Math.PI) * 0.5 + 0.5, s = p.size * k, z = (i - (p.pairs - 1) / 2) * p.size * 0.42;
        b.mirror(() => horn(b, [[s * 0.72, -1.4, z, s * 0.09], [s * 0.95, s * 0.5, z, s * 0.085], [s * 0.7, s * 1.05, z + 0.2, s * 0.06], [s * 0.16, s * 1.3, z + 0.5, s * 0.012]], { mat: 'white', seg: 6 }));
        b.sphere(s * 0.13, { at: [0, 0.2, z], mat: 'white', seg: 7, rows: 5 });
      }
    });
  },
});

export const crystal = definePart({
  id: 'scene.crystal', kind: 'scene', name: 'Crystal', blurb: 'Grows where the brood has fed.',
  params: { size: range('Size', 1.5, 7, 3.5), count: range('Shards', 3, 9, 6) },
  build(b, p) {
    b.group({ panel: 0, crease: 0 }, () => {
      for (let i = 0; i < p.count; i++) {
        const h = p.size * (i ? b.rand(0.35, 0.8) : 1), r = h * 0.13;
        b.group({ rot: [0, (i * 360) / p.count + b.rand(-20, 20), 0] }, () => b.group({ at: [0, 0, i ? p.size * 0.16 : 0], rot: [i ? b.rand(14, 46) : 4, 0, 0] }, () => {
          b.cyl(r * 0.8, h, { r2: r * 1.15, seg: 5, at: [0, h / 2 - 0.4, 0], mat: 'glow', bias: -1.3 });
          b.cyl(r * 1.15, h * 0.28, { r2: 0.01, seg: 5, at: [0, h * 1.14 - 0.4, 0], mat: 'glow' });
        }));
      }
      b.cyl(p.size * 0.42, 0.8, { r2: p.size * 0.28, seg: 7, at: [0, 0.1, 0], mat: 'secondary' });
    });
  },
});

/** Where every fight starts: a landing pad with a lit rim. */
export const pad = definePart({
  id: 'scene.pad', kind: 'scene', name: 'Landing pad', blurb: 'Home plate.',
  build(b) {
    b.cyl(PAD.rim, 1.6, { seg: 32, at: [0, -0.62, 0], mat: 'frame', bevel: 0.2 });
    b.cyl(PAD.deck, 0.1, { seg: 32, at: [0, PAD.rise - 0.05, 0], mat: 'joint' });
    b.torus(8.6, 0.05, { axis: 'y', band: [0.5, 0.05], at: [0, 0.27, 0], seg: 40, mat: 'hazard', panel: 0 });
    b.radial(12, () => { b.box([0.7, 0.16, 0.3], { at: [0, 0.22, 11.3], mat: 'light', bevel: 0.03 }); b.box([0.3, 0.05, 1.5], { at: [0, 0.27, 7.0], mat: 'white', bevel: 0 }); });
  },
});

/** Stands on the rim of the pad, with a lamp on it. */
export const crate = definePart({
  id: 'scene.crate', kind: 'scene', name: 'Supply crate', blurb: 'Nobody has asked what is in it.',
  build(b) {
    b.box([PAD.half[0] * 2, 1.1, PAD.half[1] * 2], { at: [0, PAD.top - 0.55, 0], mat: 'steel', bevel: 0.12 });
    b.box([1.6, 0.12, 0.1], { at: [0, 0.8, 11.96 - PAD.out], mat: 'light', bevel: 0 });
  },
});
