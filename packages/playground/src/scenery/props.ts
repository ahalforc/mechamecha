import { choice, definePart, greeble, range, squircle, windows, type PartBuilder, type V2 } from '#engine';
import { horn } from '../monsters/_kit.ts';

/** What stands around. One bone each, so a prop is one draw call. A person here would be 0.62 units tall. */

const storey = (b: PartBuilder, w: number, d: number, y: number, h: number, lit: number) => {
  const cols = Math.max(3, Math.round(w / 0.75)), rows = Math.max(2, Math.round(h / 0.95));
  for (const [rot, size, off] of [[0, w, d], [180, w, d], [90, d, w], [-90, d, w]] as const) b.group({ at: [0, y + h / 2, 0], rot: [0, rot, 0] }, () => windows(b, [size * 0.82, h * 0.84], Math.round((cols * size) / w), rows, { at: [0, 0, off / 2 + 0.03], lit }));
};

export const tower = definePart({
  id: 'scene.tower', kind: 'scene', name: 'Tower', blurb: 'Used to have a view.',
  params: { height: range('Height', 8, 40, 20), width: range('Width', 3, 9, 5), ruin: range('Ruin', 0, 1, 0.5), crown: choice('Crown', ['torn', 'plant', 'step']) },
  build(b, p) {
    const w = p.width, d = w * (0.75 + b.rng() * 0.4), h = p.height, lit = 0.28 * (1 - p.ruin);
    b.box([w * 1.25, 2.4, d * 1.25], { at: [0, 0.2, 0], mat: 'frame', bevel: 0.15 });
    const cut = p.crown === 'step' ? h * 0.62 : h;
    b.box([w, cut, d], { at: [0, cut / 2, 0], mat: 'joint', bevel: 0.12 });
    storey(b, w, d, 1.6, cut - 2.4, lit);
    for (const x of [-1, 1]) for (const z of [-1, 1]) b.box([0.4, cut, 0.4], { at: [(x * w) / 2, cut / 2, (z * d) / 2], mat: 'frame', bevel: 0.05 });
    if (p.crown === 'step') {
      b.box([w * 0.68, h - cut, d * 0.68], { at: [0, (h + cut) / 2, 0], mat: 'frame', bevel: 0.1 });
      storey(b, w * 0.68, d * 0.68, cut + 0.4, h - cut - 1, lit);
      b.cyl(0.09, h * 0.22, { at: [w * 0.12, h * 1.1, 0], seg: 5, mat: 'steel' });
      b.box([0.26, 0.26, 0.26], { at: [w * 0.12, h * 1.21, 0], mat: 'heat', bevel: 0 });
    } else if (p.crown === 'plant') greeble(b, [w * 0.9, d * 0.9], { at: [0, h, 0], rot: [-90, 0, 0], unit: 0.8, height: 0.9, density: 0.8 });
    else {
      // Broken off: a jagged rim of wall, bent rebar and what is left of a floor.
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2, k = b.rng(), x = Math.max(-1, Math.min(1, Math.cos(a) * 1.4)) * w * 0.44, z = Math.max(-1, Math.min(1, Math.sin(a) * 1.4)) * d * 0.44;
        b.box([w * 0.3, 1 + k * 3.2 * p.ruin + 0.4, 0.5], { at: [x, h + k * 1.2 * p.ruin, z], rot: [b.rand(-9, 9), (-a * 180) / Math.PI + 90, b.rand(-14, 14)], mat: k > 0.5 ? 'joint' : 'frame', bevel: 0.06, taper: [0.5 + k * 0.4, 1] });
        if (i % 2) b.tube([[x, h, z], [x * 1.05, h + 1.6 + k * 2, z * 1.05], [x * 1.3, h + 2 + k * 3, z * 1.35]], 0.05, { mat: 'dark', seg: 4 });
      }
    }
    if (p.ruin > 0.3) for (let i = 0; i < 4; i++) b.box([1.1, 0.7, 0.9], { at: [b.rand(-1, 1) * w, 0.1, (b.rng() > 0.5 ? 1 : -1) * d * b.rand(0.7, 1.1)], rot: [b.rand(-30, 30), b.rand(0, 90), b.rand(-30, 30)], mat: 'joint', bevel: 0.08 });
  },
});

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

export const pylon = definePart({
  id: 'scene.pylon', kind: 'scene', name: 'Pylon', blurb: 'Still humming. Nobody knows what feeds it.',
  params: { height: range('Height', 10, 30, 18) },
  build(b, p) {
    const h = p.height, w = 2.2;
    for (const x of [-1, 1]) for (const z of [-1, 1]) b.tube([[x * w, -0.5, z * w], [x * w * 0.4, h * 0.6, z * w * 0.4], [x * 0.24, h, z * 0.24]], 0.14, { mat: 'steel', seg: 4, smooth: false });
    for (let i = 0; i < 5; i++) {
      const y = h * (0.12 + i * 0.17), r = y < h * 0.6 ? w * (1 - (0.6 * y) / (h * 0.6)) : w * 0.4 * (1 - ((y - h * 0.6) / (h * 0.4)) * 0.75);
      b.radial(4, () => { b.box([r * 2, 0.12, 0.12], { at: [0, y, r], mat: 'steel', bevel: 0 }); b.box([r * 2.5, 0.09, 0.09], { at: [0, y + h * 0.075, r * 0.93], rot: [0, 0, i % 2 ? 42 : -42], mat: 'joint', bevel: 0 }); });
    }
    for (const y of [0.72, 0.88]) {
      b.box([5.4, 0.2, 0.3], { at: [0, h * y, 0], mat: 'steel', bevel: 0.03 });
      b.mirror(() => { for (const x of [1.5, 2.6]) { b.cyl(0.12, 0.8, { at: [x, h * y - 0.5, 0], seg: 6, mat: 'white' }); b.tube([[x, h * y - 0.9, 0], [x + 0.2, h * y - 4, 0.6], [x + 0.6, h * y - 6, 2]], 0.04, { mat: 'dark', seg: 3 }); } });
    }
    b.box([0.34, 0.34, 0.34], { at: [0, h + 0.2, 0], mat: 'heat', bevel: 0 });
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
    b.cyl(12, 1.6, { seg: 32, at: [0, -0.62, 0], mat: 'frame', bevel: 0.2 });
    b.cyl(10.6, 0.1, { seg: 32, at: [0, 0.2, 0], mat: 'joint' });
    b.torus(8.6, 0.05, { axis: 'y', band: [0.5, 0.05], at: [0, 0.27, 0], seg: 40, mat: 'hazard', panel: 0 });
    b.radial(12, () => { b.box([0.7, 0.16, 0.3], { at: [0, 0.22, 11.3], mat: 'light', bevel: 0.03 }); b.box([0.3, 0.05, 1.5], { at: [0, 0.27, 7.0], mat: 'white', bevel: 0 }); });
    b.radial(4, () => { b.box([2.4, 1.1, 1.2], { at: [0, 0.5, 12.6], mat: 'steel', bevel: 0.12 }); b.box([1.6, 0.12, 0.1], { at: [0, 0.8, 11.96], mat: 'light', bevel: 0 }); }, { start: 45 });
  },
});
