import { choice, definePart, range, type PartBuilder, type Slot, type V2 } from '#engine';
import { facade } from './town.ts';

/**
 * What a city is known by. One bone each, so a landmark is one draw call. They are built bigger than the streets around
 * them, since from the cockpit of something ten storeys tall the real sizes would not impress anybody.
 */

/** Four legs that lean together, with crossed bracing. `at(y)` is half the width at a height. */
function lattice(b: PartBuilder, from: number, to: number, at: (y: number) => number, floors: number, r: number, mat: Slot) {
  const ys = Array.from({ length: floors + 1 }, (_, i) => from + (to - from) * (1 - (1 - i / floors) ** 1.35));
  for (let i = 0; i < floors; i++) {
    const [y0, y1] = [ys[i]!, ys[i + 1]!], [w0, w1] = [at(y0), at(y1)], thick = r * (0.55 + 0.45 * (1 - y0 / to));
    b.radial(4, () => {
      b.tube([[w0, y0, w0], [w1, y1, w1]], thick, { mat, seg: 4, smooth: false });
      b.tube([[-w0, y0, w0], [w1, y1, w1]], thick * 0.45, { mat, seg: 3, smooth: false });
      b.tube([[w0, y0, w0], [-w1, y1, w1]], thick * 0.45, { mat, seg: 3, smooth: false });
      b.box([w1 * 2, thick * 0.9, thick * 0.9], { at: [0, y1, w1], mat, bevel: 0 });
    });
  }
}
/** Walls with windows. */
const walls = (style: Parameters<typeof facade>[0], own = 0.5) => ({ circuit: facade(style, own), panel: 1, bevel: 0 });
/** A spike with a light on it. */
const needle = (b: PartBuilder, y: number, h: number, r = 0.22, at: V2 = [0, 0]) => { b.cyl(r, h, { r2: r * 0.3, seg: 5, at: [at[0], y + h / 2, at[1]], mat: 'steel' }); b.box([0.5, 0.5, 0.5], { at: [at[0], y + h, at[1]], mat: 'heat', bevel: 0 }); };

export const latticeTower = definePart({
  id: 'scene.lattice', kind: 'scene', name: 'Lattice tower', blurb: 'Eighteen thousand pieces of iron, still counting.',
  params: { height: range('Height', 20, 90, 60), width: range('Width', 6, 34, 20), look: choice('Look', ['eiffel', 'tokyo', 'sutro']) },
  build(b, p) {
    const h = p.height, w = p.width / 2;
    if (p.look === 'sutro') {
      const at = (y: number) => w * (1 - 0.62 * Math.sin(Math.min(1, y / (h * 0.62)) * Math.PI * 0.5));
      b.radial(3, (i) => {
        for (let k = 0; k < 8; k++) { const [y0, y1] = [(k / 8) * h * 0.72 - 1, ((k + 1) / 8) * h * 0.72]; b.tube([[0, y0, at(y0)], [0, y1, at(y1)]], 0.42, { mat: k % 2 ? 'white' : 'hazard', seg: 5, smooth: false }); }
        b.cyl(0.24, h * 0.3, { r2: 0.1, seg: 5, at: [0, h * 0.86, at(h)], mat: i ? 'white' : 'hazard' });
      });
      for (const y of [0.3, 0.52, 0.72]) b.torus(at(h * y), 0.3, { axis: 'y', at: [0, h * y, 0], seg: 3, tube: 4, start: 90, mat: 'hazard' });
      return;
    }
    const eiffel = p.look === 'eiffel', iron: Slot = eiffel ? 'gold' : 'hazard', at = (y: number) => w * (0.03 + 0.97 * (1 - Math.min(1, y / (h * 0.94))) ** (eiffel ? 2.5 : 1.9));
    b.group({ bias: eiffel ? -0.6 : 0.2 }, () => {
      lattice(b, -1, h * 0.9, at, 11, eiffel ? 0.62 : 0.5, iron);
      if (eiffel) {
        // The feet, and the arches between them that hold nothing up.
        b.radial(4, () => {
          b.box([w * 0.34, 2.4, w * 0.34], { at: [w * 0.94, 0, w * 0.94], mat: 'joint', bevel: 0.1 });
          b.tube([[w * 0.74, 0.5, w * 0.9], [w * 0.5, h * 0.09, w * 0.78], [0, h * 0.135, w * 0.66], [-w * 0.5, h * 0.09, w * 0.78], [-w * 0.74, 0.5, w * 0.9]], 0.34, { mat: iron, seg: 4 });
        });
      }
    });
    for (const [y, k, tall] of eiffel ? [[0.18, 1.2, 1.7], [0.36, 1.35, 1.5], [0.9, 2.2, 1.6]] as const : [[0.42, 1.7, 3.6], [0.74, 2.1, 2.2]] as const) {
      const s = at(h * y) * 2 * k;
      b.box([s, tall, s], { at: [0, h * y, 0], mat: eiffel ? 'gold' : 'white', ...walls('glass', y) });
      b.box([s * 1.06, 0.3, s * 1.06], { at: [0, h * y - tall / 2, 0], mat: iron, bevel: 0 });
    }
    if (!eiffel) { b.box([w * 0.9, 4, w * 0.9], { at: [0, 1.4, 0], mat: 'white', ...walls('office') }); b.cyl(0.34, h * 0.14, { seg: 6, at: [0, h * 0.93, 0], mat: 'white' }); }
    needle(b, h * 0.92, h * 0.13, 0.3);
  },
});

export const skytree = definePart({
  id: 'scene.skytree', kind: 'scene', name: 'Broadcast tower', blurb: 'On a clear day it can see the next one coming.',
  params: { height: range('Height', 40, 100, 86) },
  build(b, p) {
    const h = p.height;
    b.group({ panel: 0 }, () => {
      for (let i = 0; i < 12; i++) {
        const y = (k: number) => (k / 12) * h * 0.72 - 1, r = (k: number) => 4.6 - (k / 12) * 2.6;
        b.radial(6, () => { b.tube([[0, y(i), r(i)], [0, y(i + 1), r(i + 1)]], 0.24, { mat: 'white', seg: 4, smooth: false }); const a = Math.PI / 3; b.tube([[0, y(i), r(i)], [Math.sin(i % 2 ? a : -a) * r(i + 1), y(i + 1), Math.cos(a) * r(i + 1)]], 0.13, { mat: 'steel', seg: 3, smooth: false }); });
      }
      b.cyl(1.7, h * 0.76, { r2: 1, seg: 8, at: [0, h * 0.38 - 1, 0], mat: 'joint' });
    });
    for (const [y, r, t] of [[0.6, 4.6, 4], [0.74, 3.4, 3]] as const) { b.lathe([[1, -t * 0.7], [r * 0.7, -t * 0.4], [r, t * 0.2], [r * 0.94, t * 0.5], [0.6, t * 0.6]], { seg: 16, at: [0, h * y, 0], mat: 'white' }); b.torus(r * 0.99, 0.2, { axis: 'y', seg: 20, tube: 4, at: [0, h * y + t * 0.24, 0], mat: 'light' }); }
    needle(b, h * 0.76, h * 0.24, 0.7);
  },
});

const roofed = (b: PartBuilder, w: number, d: number, y: number, h: number, mat: Slot) => {
  // Eaves that turn up at the corners.
  b.box([w, h * 0.3, d], { at: [0, y + h * 0.12, 0], taper: [0.86, 0.84], mat, bevel: 0 });
  b.box([w * 0.8, h * 0.75, d * 0.78], { at: [0, y + h * 0.55, 0], taper: [0.62, 0.18], mat, bevel: 0 });
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.box([w * 0.1, h * 0.16, d * 0.1], { at: [(x * w) / 2.02, y + h * 0.16, (z * d) / 2.02], rot: [z * -18, 0, x * 18], mat, bevel: 0 });
};

export const pagoda = definePart({
  id: 'scene.pagoda', kind: 'scene', name: 'Pagoda', blurb: 'Built to survive earthquakes. This is a different kind.',
  params: { height: range('Height', 12, 34, 22), tiers: range('Tiers', 3, 7, 5) },
  build(b, p) {
    const n = Math.round(p.tiers), t = (p.height * 0.76) / n;
    b.box([p.height * 0.42, 1.4, p.height * 0.42], { at: [0, 0.2, 0], mat: 'joint', bevel: 0.08 });
    for (let i = 0; i < n; i++) {
      const w = p.height * (0.24 - i * 0.022), y = 0.9 + i * t;
      b.box([w, t * 0.62, w], { at: [0, y + t * 0.31, 0], mat: 'hazard', ...walls('house', i / n) });
      roofed(b, w * 1.75, w * 1.75, y + t * 0.6, t * 0.5, 'secondary');
    }
    b.cyl(0.18, p.height * 0.24, { r2: 0.08, seg: 6, at: [0, p.height * 0.9, 0], mat: 'gold' });
    for (let i = 0; i < 5; i++) b.torus(0.5 - i * 0.05, 0.08, { axis: 'y', seg: 8, tube: 4, at: [0, p.height * (0.84 + i * 0.03), 0], mat: 'gold' });
  },
});

export const temple = definePart({
  id: 'scene.temple', kind: 'scene', name: 'Temple hall', blurb: 'The lanterns are still lit every evening. By whom?',
  params: { width: range('Width', 8, 28, 18) },
  build(b, p) {
    const w = p.width, d = w * 0.6, h = w * 0.3;
    b.box([w * 1.1, 1.5, d * 1.15], { at: [0, 0.1, 0], mat: 'joint', bevel: 0.1 });
    b.box([w * 0.82, h, d * 0.78], { at: [0, h / 2 + 0.8, 0], mat: 'white', ...walls('house', 0.3) });
    for (let i = 0; i <= 6; i++) for (const z of [-1, 1]) b.cyl(0.3, h, { seg: 6, at: [(i / 6 - 0.5) * w * 0.9, h / 2 + 0.8, z * d * 0.44], mat: 'hazard' });
    roofed(b, w * 1.16, d * 1.2, h + 0.7, h * 1.3, 'secondary');
    b.box([w * 0.56, 0.5, 0.5], { at: [0, h * 1.95 + 0.7, 0], mat: 'gold', bevel: 0.05 });
    b.sphere(0.9, { at: [0, h * 0.8, d * 0.56], squash: [1, 1.25, 1], seg: 10, rows: 6, mat: 'heat' });
  },
});

export const tocho = definePart({
  id: 'scene.tocho', kind: 'scene', name: 'City hall', blurb: 'The queue for permits has never been shorter.',
  params: { height: range('Height', 24, 70, 56) },
  build(b, p) {
    const h = p.height, g = { mat: 'joint' as Slot, bias: 0.3 };
    b.box([20, 5, 11], { at: [0, 1, 0], ...g, ...walls('office', 0.2) });
    b.box([19, h * 0.62, 8], { at: [0, h * 0.31, 0], ...g, ...walls('office', 0.4) });
    b.mirror((_, s) => {
      b.box([7, h * 0.3, 7.4], { at: [5.6, h * 0.75, 0], ...g, ...walls('office', 0.5 + s * 0.1) });
      b.box([5, h * 0.12, 5], { at: [5.6, h * 0.92, 0], rot: [0, 45, 0], ...g, ...walls('office', 0.8) });
      b.box([1, h * 0.96, 8.6], { at: [9.2, h * 0.36, 0], mat: 'steel', bevel: 0 });
      b.cyl(1.3, 0.5, { seg: 10, at: [5.6, h, 0], mat: 'steel' });
      needle(b, h, 5, 0.16, [5.6, 0]);
    });
  },
});

export const spire = definePart({
  id: 'scene.spire', kind: 'scene', name: 'Old skyscraper', blurb: 'Something large climbed it once. Nobody was surprised this time.',
  params: { height: range('Height', 30, 90, 74), width: range('Width', 8, 20, 16), look: choice('Look', ['empire', 'chrysler', 'plain']) },
  build(b, p) {
    const h = p.height, w = p.width, d = w * (p.look === 'chrysler' ? 1 : 0.8), stone = { mat: 'tertiary' as Slot, bias: 0.4 };
    if (p.look === 'plain') {
      b.box([w, h, d], { at: [0, h / 2 - 2, 0], mat: 'frame', bias: 0.6, ...walls('office', 0.3) });
      b.box([w * 0.8, 1.6, d * 0.8], { at: [0, h - 1.4, 0], mat: 'joint', bevel: 0.1 });
      return;
    }
    const steps = p.look === 'empire' ? [[1, -4, 0.1], [0.82, 0.08, 0.36], [0.68, 0.34, 0.72], [0.52, 0.7, 0.8]] as const : [[1.1, -4, 0.14], [0.86, 0.12, 0.4], [0.64, 0.38, 0.74]] as const;
    for (const [k, from, to] of steps) { const y0 = from < 0 ? from : from * h, y1 = to * h; b.box([w * k, y1 - y0, d * k], { at: [0, (y0 + y1) / 2, 0], ...stone, ...walls('deco', k) }); }
    if (p.look === 'empire') {
      for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) b.box([x ? 0.4 : w * 0.26, h * 0.7, x ? d * 0.26 : 0.4], { at: [x * w * 0.35, h * 0.37, z * d * 0.35], mat: 'white', ...walls('glass', 0.6) });
      b.box([w * 0.3, h * 0.06, d * 0.36], { at: [0, h * 0.82, 0], ...stone, bevel: 0.1 });
      b.cyl(w * 0.13, h * 0.08, { r2: w * 0.1, seg: 8, at: [0, h * 0.88, 0], mat: 'steel' });
      b.cyl(w * 0.1, h * 0.03, { r2: w * 0.03, seg: 8, at: [0, h * 0.935, 0], mat: 'light' });
      needle(b, h * 0.94, h * 0.12, 0.26);
    } else {
      // The crown: sunbursts of steel, each narrower than the last, with triangles of light.
      for (let i = 0; i < 6; i++) {
        const k = w * (0.62 - i * 0.092), y = h * (0.74 + i * 0.03), t = h * 0.04;
        b.box([k, t, k], { at: [0, y + t / 2, 0], taper: [0.82, 0.82], mat: 'steel', bevel: 0.05, bias: 0.5 });
        b.radial(4, () => { for (const x of [-0.26, 0, 0.26]) b.prism([[-k * 0.08, 0], [k * 0.08, 0], [0, t * 0.8]], 0.1, { at: [x * k, y + t * 0.05, k * 0.49], mat: 'light', bevel: 0 }); });
      }
      b.radial(4, () => b.box([0.7, 0.5, 2.2], { at: [w * 0.3, h * 0.735, w * 0.4], rot: [0, 45, 0], mat: 'steel', bevel: 0.05 }));
      b.cyl(w * 0.05, h * 0.2, { r2: 0.05, seg: 6, at: [0, h * 1.01, 0], mat: 'steel' });
    }
  },
});

export const freedom = definePart({
  id: 'scene.freedom', kind: 'scene', name: 'Glass giant', blurb: 'Its top turns against its foot, floor by floor.',
  params: { height: range('Height', 40, 100, 82), width: range('Width', 8, 20, 15) },
  build(b, p) {
    const h = p.height, w = p.width / 2, base = h * 0.1, body = h * 0.8, k = w * 0.98, q = w * 0.98;
    b.box([w * 2, base + 4, w * 2], { at: [0, base / 2 - 2, 0], mat: 'steel', ...walls('glass', 0.1) });
    // Square below, square above and turned by 45 degrees: eight tall triangles between them.
    const low: V2[] = [[k, k], [0, k], [-k, k], [-k, 0], [-k, -k], [0, -k], [k, -k], [k, 0]], high: V2[] = [[q / 2, q / 2], [0, q], [-q / 2, q / 2], [-q, 0], [-q / 2, -q / 2], [0, -q], [q / 2, -q / 2], [q, 0]], p3: number[] = [], uv: number[] = [];
    for (let i = 0; i < 8; i++) {
      const [a, c, d, e] = [low[i]!, low[(i + 1) % 8]!, high[(i + 1) % 8]!, high[i]!];
      const put = (v: V2, y: number, u: number) => { p3.push(v[0], base + y, v[1]); uv.push(u * w + i * w, y); };
      for (const [v, y, u] of [[a, 0, 0], [d, body, 1], [c, 0, 1], [a, 0, 0], [e, body, 0], [d, body, 1]] as const) put(v, y, u);
    }
    b.solid({ p: p3, uv }, { mat: 'steel', ...walls('glass', 0.4), crease: 4 });
    b.cyl(q, 1.6, { seg: 4, at: [0, h * 0.9 + 0.6, 0], mat: 'frame' });
    b.torus(q * 0.5, 0.2, { axis: 'y', seg: 12, tube: 4, at: [0, h * 0.94, 0], mat: 'light' });
    needle(b, h * 0.9, h * 0.2, 0.4);
  },
});

export const facet = definePart({
  id: 'scene.facet', kind: 'scene', name: 'Prism tower', blurb: 'Designed after bamboo. It did not bend.',
  params: { height: range('Height', 30, 80, 64), width: range('Width', 8, 18, 13) },
  build(b, p) {
    const h = p.height, w = p.width;
    b.box([w * 1.1, 6, w * 1.1], { at: [0, 0, 0], mat: 'joint', bevel: 0.1 });
    // Four triangular shafts, each of which stops at another height.
    b.radial(4, (i) => {
      const t = h * [1, 0.76, 0.56, 0.38][i]!, tri: V2[] = [[0, 0], [w / 2, w / 2], [-w / 2, w / 2]];
      b.prism(tri, t, { axis: 'y', at: [0, t / 2, 0], mat: 'steel', bias: i * 0.35 - 0.3, ...walls('glass', 0.2 + i * 0.2) });
      b.tube([[w / 2, 2, w / 2], [-w / 2, t * 0.5, w / 2], [w / 2, t, w / 2]], 0.16, { mat: 'white', seg: 4, smooth: false });
      b.tube([[-w / 2, 2, w / 2], [w / 2, t * 0.5, w / 2], [-w / 2, t, w / 2]], 0.16, { mat: 'white', seg: 4, smooth: false });
    });
    for (const x of [-1, 1]) needle(b, h, h * 0.16, 0.2, [x, w * 0.3]);
  },
});

export const gherkin = definePart({
  id: 'scene.gherkin', kind: 'scene', name: 'Round tower', blurb: 'Every city has one that is round and has a nickname.',
  params: { height: range('Height', 10, 90, 44), width: range('Width', 4, 18, 13), look: choice('Look', ['gherkin', 'straight', 'coit', 'lotus']) },
  build(b, p) {
    const h = p.height, r = p.width / 2, glass = { mat: 'steel' as Slot, ...walls('glass', 0.7) };
    if (p.look === 'gherkin' || p.look === 'straight') {
      const bulge = p.look === 'gherkin' ? [[0, 0.8], [0.12, 0.92], [0.34, 1], [0.55, 0.96], [0.74, 0.8], [0.88, 0.54], [0.96, 0.28], [1, 0.05]] : [[0, 1], [0.5, 0.96], [0.72, 0.88], [0.86, 0.74], [0.95, 0.56], [1, 0.42]];
      b.lathe([[r * 0.8, -4], ...bulge.map(([y, k]) => [r * k!, h * y!] as const)], { seg: 16, ...glass, crease: 40 });
      if (p.look === 'gherkin') for (const s of [1, -1]) b.radial(6, () => b.tube(Array.from({ length: 10 }, (_, i) => { const y = i / 9.6, a = s * y * 2.6, k = r * 1.01 * (0.8 + 0.36 * Math.sin(Math.min(1, y * 1.15) * Math.PI * 0.86) - y ** 5 * 0.95); return [Math.sin(a) * k, y * h, Math.cos(a) * k] as const; }), 0.2, { mat: 'frame', seg: 4 }));
      else b.radial(10, () => b.box([0.5, h * 0.12, 0.3], { at: [0, h * 0.99, r * 0.46], rot: [-12, 0, 0], mat: 'white', bevel: 0 }));
      b.sphere(r * 0.24, { at: [0, h, 0], mat: 'light', seg: 8, rows: 5 });
      return;
    }
    if (p.look === 'coit') {
      b.cyl(r, h + 4, { r2: r * 0.88, seg: 12, at: [0, h / 2 - 2, 0], mat: 'white' });
      b.cyl(r * 1.04, 2.4, { seg: 12, at: [0, h - 0.6, 0], mat: 'white' });
      b.radial(8, () => b.box([0.7, 1.6, 0.2], { at: [0, h - 0.7, r * 1.02], mat: 'dark', bevel: 0 }));
      return;
    }
    // A shaft like a stalk with a flower at the top.
    b.cyl(r * 1.4, 5, { seg: 12, at: [0, 0, 0], mat: 'joint' });
    b.cyl(r * 0.62, h * 0.84, { r2: r * 0.5, seg: 12, at: [0, h * 0.42, 0], mat: 'tertiary', panel: 0 });
    for (let i = 0; i < 9; i++) b.torus(r * 0.62, 0.12, { axis: 'y', seg: 12, tube: 3, at: [0, h * (0.1 + i * 0.08), 0], mat: 'white' });
    b.radial(12, () => b.prism([[0, 0], [r * 0.28, h * 0.08], [0, h * 0.13], [-r * 0.28, h * 0.08]], 0.24, { at: [0, h * 0.8, r * 0.6], rot: [24, 0, 0], mat: 'white', bevel: 0 }));
    b.cyl(r * 0.9, h * 0.05, { seg: 14, at: [0, h * 0.88, 0], mat: 'light' });
    b.cyl(r * 0.5, h * 0.05, { seg: 12, at: [0, h * 0.93, 0], mat: 'joint' });
    needle(b, h * 0.95, h * 0.16, 0.26);
  },
});

export const pyramid = definePart({
  id: 'scene.pyramid', kind: 'scene', name: 'Pyramid', blurb: 'The first shape that anybody thought would last.',
  params: { height: range('Height', 5, 80, 44), width: range('Width', 8, 76, 60), look: choice('Look', ['stone', 'capped', 'glass', 'tower', 'shard', 'steps']) },
  build(b, p) {
    const h = p.height, w = p.width;
    if (p.look === 'stone' || p.look === 'capped') {
      const n = Math.max(10, Math.round(h / 2.2));
      b.group({ panel: 0 }, () => {
        for (let i = 0; i < n; i++) {
          const k = 1 - i / n, smooth = p.look === 'capped' && i > n * 0.76;
          b.box([w * k * (smooth ? 1.05 : 1), h / n + (i ? 0 : 4), w * k * (smooth ? 1.05 : 1)], { at: [0, (i + 0.5) * (h / n) - (i ? 0 : 2), 0], mat: smooth ? 'white' : 'gold', bias: (i % 3) * 0.22 - 0.3 + b.rng() * 0.2, bevel: 0, ...(smooth ? { taper: [1 - 1 / (n - i + 0.2), 1 - 1 / (n - i + 0.2)] as const } : {}) });
        }
        b.box([w * 0.07, 3.4, 1.2], { at: [0, 2.6, w * 0.46], mat: 'dark', bevel: 0 });
      });
      return;
    }
    if (p.look === 'glass') {
      b.cyl(w * 0.7, h, { r2: 0.05, seg: 4, at: [0, h / 2, 0], rot: [0, 45, 0], mat: 'steel', ...walls('glass', 0.9) });
      return;
    }
    if (p.look === 'steps') {
      for (let i = 0; i < 12; i++) { const k = 1 - i * 0.052; b.cyl((w / 2) * k, h / 12 - 0.35, { seg: 20, at: [0, (i + 0.5) * (h / 12), 0], mat: i % 2 ? 'joint' : 'tertiary', bias: -0.2 }); b.cyl((w / 2) * k * 0.94, h / 12, { seg: 16, at: [0, (i + 0.5) * (h / 12), 0], mat: 'dark' }); }
      b.radial(4, () => b.box([1.2, h, 0.6], { at: [0, h / 2, w * 0.36], rot: [-16, 0, 0], mat: 'light', bevel: 0, bias: -0.6 }));
      return;
    }
    if (p.look === 'tower') {
      b.box([w, h * 0.84 + 4, w], { at: [0, h * 0.42 - 2, 0], taper: [0.2, 0.2], mat: 'white', bias: 0.3, ...walls('office', 0.45) });
      b.mirror(() => b.box([1.6, h * 0.42, w * 0.22], { at: [w * 0.24, h * 0.6, 0], rot: [0, 0, 5], taper: [0.3, 0.6], mat: 'white', bevel: 0 }));
      b.cyl(w * 0.14, h * 0.18, { r2: 0.05, seg: 4, at: [0, h * 0.92, 0], rot: [0, 45, 0], mat: 'steel' });
      b.box([0.5, 0.5, 0.5], { at: [0, h * 1.01, 0], mat: 'heat', bevel: 0 });
      return;
    }
    // Splinters of glass that never quite meet.
    b.radial(4, (i) => b.loft([[-0.5, 0], [0.5, 0], [0.42, -0.4], [-0.42, -0.4]], [[-4, w * 0.9, w * 0.9, 0, w * 0.5], [h * (0.92 + i * 0.03), w * 0.08, w * 0.3, 0, w * 0.06]], { mat: 'steel', bias: i * 0.3 - 0.2, ...walls('glass', 0.2 + i * 0.2), crease: 8 }));
    b.box([w * 0.2, h * 0.8, w * 0.2], { at: [0, h * 0.4, 0], taper: [0.4, 0.4], mat: 'light', bevel: 0, bias: -1 });
  },
});

export const dome = definePart({
  id: 'scene.dome', kind: 'scene', name: 'Domed hall', blurb: 'Echoes in here last longer than most buildings outside.',
  params: { width: range('Width', 8, 24, 16), height: range('Height', 10, 36, 24), towers: range('Towers', 0, 4, 2), look: choice('Look', ['white', 'gold', 'mosque']) },
  build(b, p) {
    const w = p.width, h = p.height, r = w * 0.3, base = h * 0.36, mosque = p.look === 'mosque', wall: Slot = mosque ? 'tertiary' : 'white', roof: Slot = p.look === 'gold' ? 'gold' : mosque ? 'joint' : 'white';
    b.box([w * 1.06, 5, w * 1.06], { at: [0, -1.8, 0], mat: 'joint', bevel: 0.1 });
    b.box([w * 0.94, base, w * 0.94], { at: [0, base / 2, 0], mat: wall, ...walls('mansard', 0.6) });
    if (!mosque) {
      for (let i = 0; i < 6; i++) b.cyl(0.36, base * 0.86, { seg: 7, at: [(i / 5 - 0.5) * w * 0.6, base * 0.44, w * 0.56], mat: 'white' });
      b.prism([[-w * 0.36, 0], [w * 0.36, 0], [0, base * 0.34]], w * 0.16, { at: [0, base * 0.88, w * 0.52], mat: 'white', bevel: 0.05 });
    } else b.radial(4, () => b.sphere(r * 0.62, { at: [0, base, w * 0.36], seg: 12, rows: 6, mat: roof }));
    b.cyl(r * 1.02, h * 0.16, { seg: 16, at: [0, base + h * 0.07, 0], mat: wall, ...walls('mansard', 0.3) });
    if (!mosque) b.radial(12, () => b.cyl(0.18, h * 0.14, { seg: 5, at: [0, base + h * 0.08, r * 1.1], mat: 'white' }));
    b.lathe([[r * 1.04, 0], [r * 1.02, r * 0.3], [r * 0.86, r * 0.72], [r * 0.52, r * 1.06], [r * 0.14, r * 1.24], [0.02, r * 1.28]], { seg: 16, at: [0, base + h * 0.15, 0], mat: roof, bias: 0.3 });
    const top = base + h * 0.15 + r * 1.25;
    if (mosque) needle(b, top, h * 0.1, 0.14);
    else { b.cyl(r * 0.17, h * 0.1, { seg: 8, at: [0, top + h * 0.03, 0], mat: 'white' }); b.cyl(r * 0.17, h * 0.1, { r2: 0.03, seg: 8, at: [0, top + h * 0.12, 0], mat: 'gold' }); }
    const n = Math.round(p.towers);
    for (let i = 0; i < n; i++) {
      const x = (i % 2 ? -1 : 1) * w * 0.4, z = (i < 2 ? 1 : -1) * w * 0.42, t = mosque ? h * 1.05 : h * 0.62;
      b.cyl(mosque ? 0.62 : w * 0.085, t, { r2: mosque ? 0.46 : w * 0.075, seg: 8, at: [x, t / 2, z], mat: wall });
      if (mosque) for (const y of [0.55, 0.8]) b.cyl(1, 0.4, { seg: 8, at: [x, t * y, z], mat: 'white' });
      b.sphere(mosque ? 0.6 : w * 0.085, { at: [x, t, z], squash: [1, 1.4, 1], seg: 8, rows: 5, mat: roof });
    }
  },
});

export const cathedral = definePart({
  id: 'scene.cathedral', kind: 'scene', name: 'Cathedral', blurb: 'The bells ring by themselves when something heavy walks past.',
  params: { height: range('Height', 12, 34, 23) },
  build(b, p) {
    const h = p.height, stone = { mat: 'tertiary' as Slot, bias: 0.4 };
    b.box([h * 0.34, h * 0.66 + 4, h * 0.8], { at: [0, h * 0.33 - 2, -h * 0.08], ...stone, ...walls('mansard', 0.4) });
    b.prism([[-h * 0.18, 0], [h * 0.18, 0], [0, h * 0.2]], h * 0.8, { at: [0, h * 0.66, -h * 0.08], mat: 'secondary', bevel: 0 });
    b.box([h * 0.7, h * 0.56, h * 0.2], { at: [0, h * 0.28, -h * 0.12], ...stone, ...walls('mansard', 0.7) });
    b.mirror(() => {
      b.box([h * 0.18, h * 0.96, h * 0.18], { at: [h * 0.15, h * 0.48, h * 0.38], ...stone, ...walls('mansard', 0.2) });
      b.box([h * 0.2, h * 0.03, h * 0.2], { at: [h * 0.15, h * 0.96, h * 0.38], mat: 'white', bevel: 0 });
      // Buttresses that fly over the aisles.
      for (let i = 0; i < 6; i++) b.tube([[h * 0.17, h * 0.58, -h * 0.4 + i * h * 0.1], [h * 0.27, h * 0.5, -h * 0.4 + i * h * 0.1], [h * 0.34, h * 0.2, -h * 0.4 + i * h * 0.1], [h * 0.34, -1, -h * 0.4 + i * h * 0.1]], 0.24, { mat: 'white', seg: 4, smooth: false });
    });
    b.cyl(h * 0.075, 0.3, { axis: 'z', seg: 14, at: [0, h * 0.5, h * 0.35], mat: 'glow' });
    for (const x of [-0.13, 0, 0.13]) b.box([h * 0.07, h * 0.15, 0.3], { at: [x * h, h * 0.08, h * 0.475], mat: 'dark', bevel: 0 });
    b.cyl(h * 0.03, h * 0.5, { r2: 0.03, seg: 6, at: [0, h * 1.02, -h * 0.12], mat: 'secondary' });
  },
});

export const arch = definePart({
  id: 'scene.arch', kind: 'scene', name: 'Triumphal arch', blurb: 'Twelve roads meet here. None of them has right of way.',
  params: { height: range('Height', 8, 28, 17), width: range('Width', 8, 26, 16) },
  build(b, p) {
    const h = p.height, w = p.width, d = w * 0.48, stone = { mat: 'tertiary' as Slot, bias: 0.6, bevel: 0.08 };
    b.mirror(() => {
      b.box([w * 0.32, h * 0.62 + 3, d], { at: [w * 0.34, h * 0.31 - 1.5, 0], ...stone });
      for (const z of [-1, 1]) b.box([w * 0.18, h * 0.28, 0.5], { at: [w * 0.34, h * 0.22, z * d * 0.52], mat: 'white', bevel: 0.1 });
    });
    b.prism([[-w * 0.18, 0], ...Array.from({ length: 9 }, (_, i) => { const a = Math.PI - (i / 8) * Math.PI; return [Math.cos(a) * w * 0.18, Math.sin(a) * w * 0.18] as const; }), [w * 0.18, 0], [w * 0.5, 0], [w * 0.5, h * 0.3], [-w * 0.5, h * 0.3], [-w * 0.5, 0]], d, { at: [0, h * 0.5, 0], ...stone });
    b.box([w * 1.05, h * 0.05, d * 1.08], { at: [0, h * 0.8, 0], mat: 'white', bevel: 0.06 });
    b.box([w * 0.98, h * 0.17, d * 0.96], { at: [0, h * 0.9, 0], ...stone });
    for (let i = 0; i < 9; i++) for (const z of [-1, 1]) b.cyl(0.34, 0.2, { axis: 'z', seg: 8, at: [(i / 8 - 0.5) * w * 0.86, h * 0.9, z * d * 0.49], mat: 'white' });
    b.box([1.4, 0.3, 1.4], { at: [0, 0.4, 0], mat: 'heat', bevel: 0.05 });
  },
});

export const statue = definePart({
  id: 'scene.statue', kind: 'scene', name: 'Statue', blurb: 'It has seen everything, and still holds out its arms.',
  params: { height: range('Height', 10, 34, 24), look: choice('Look', ['liberty', 'christ']) },
  build(b, p) {
    const h = p.height, ring: V2[] = Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2; return [Math.cos(a) * (0.5 + (i % 2) * 0.05), Math.sin(a) * (0.42 + (i % 2) * 0.05)] as const; });
    const liberty = p.look === 'liberty', foot = h * (liberty ? 0.44 : 0.2), k = h - foot, cloth = { mat: (liberty ? 'trim' : 'white') as Slot, bias: 0.4, panel: 0, crease: 24 };
    b.box([h * 0.3, foot + 4, h * 0.3], { at: [0, foot / 2 - 2, 0], taper: [0.72, 0.72], mat: 'tertiary', bevel: 0.1 });
    if (liberty) { b.box([h * 0.56, 2, h * 0.56], { at: [0, 0.2, 0], mat: 'joint', bevel: 0.1 }); b.box([h * 0.42, 2.6, h * 0.42], { at: [0, 0.6, 0], rot: [0, 45, 0], mat: 'joint', bevel: 0.1 }); }
    b.loft(ring, [[foot, k * 0.34, k * 0.34], [foot + k * 0.3, k * 0.28, k * 0.28], [foot + k * 0.56, k * 0.26, k * 0.24], [foot + k * 0.68, k * 0.3, k * 0.22], [foot + k * 0.75, k * 0.12, k * 0.12]], cloth);
    b.sphere(k * 0.065, { at: [0, foot + k * 0.81, 0], squash: [0.9, 1.2, 1], seg: 8, rows: 6, ...cloth });
    if (liberty) {
      b.group({ at: [0, foot + k * 0.84, 0] }, () => b.radial(7, () => b.cyl(k * 0.013, k * 0.12, { r2: 0.01, seg: 4, at: [0, k * 0.08, 0], mat: 'trim', bias: 0.6 }), { axis: 'z', start: -66, arc: 132 }));
      b.tube([[-k * 0.13, foot + k * 0.66, 0], [-k * 0.2, foot + k * 0.84, 0.1], [-k * 0.17, foot + k * 1.02, 0.1]], k * 0.045, { seg: 6, ...cloth });
      b.cyl(k * 0.03, k * 0.1, { r2: k * 0.05, seg: 7, at: [-k * 0.17, foot + k * 1.06, 0.1], mat: 'gold' });
      b.cyl(k * 0.05, k * 0.11, { r2: 0.02, seg: 6, at: [-k * 0.17, foot + k * 1.16, 0.1], mat: 'heat' });
      b.box([k * 0.12, k * 0.17, k * 0.04], { at: [k * 0.16, foot + k * 0.55, k * 0.1], rot: [0, 20, -14], mat: 'trim', bevel: 0.02 });
    } else b.mirror(() => { b.tube([[k * 0.1, foot + k * 0.66, 0], [k * 0.3, foot + k * 0.67, 0], [k * 0.48, foot + k * 0.66, 0.1]], k * 0.052, { seg: 6, ...cloth }); b.box([k * 0.3, k * 0.13, k * 0.05], { at: [k * 0.27, foot + k * 0.59, 0], taper: [1.1, 1], ...cloth }); b.sphere(k * 0.04, { at: [k * 0.51, foot + k * 0.66, 0.1], seg: 6, rows: 4, ...cloth }); });
  },
});

export const bridge = definePart({
  id: 'scene.bridge', kind: 'scene', name: 'Suspension bridge', blurb: 'Closed to traffic. Open to everything else.',
  params: { length: range('Length', 30, 120, 90), height: range('Height', 16, 54, 34), look: choice('Look', ['red', 'white', 'steel', 'stone']) },
  build(b, p) {
    const l = p.length, h = p.height, paint: Slot = p.look === 'red' ? 'hazard' : p.look === 'white' ? 'white' : p.look === 'stone' ? 'tertiary' : 'steel', deck = h * 0.32, tower = l * 0.29, w = 6.4, sag = (x: number) => (Math.abs(x) <= tower ? deck + 1.4 + (h * 0.96 - deck - 1.4) * (x / tower) ** 2 : h * 0.96 - (h * 0.96 - deck - 0.6) * ((Math.abs(x) - tower) / (l / 2 - tower)) ** 0.9);
    // Along X.
    b.box([l, 1, w], { at: [0, deck, 0], mat: paint, bevel: 0.05 });
    b.box([l, 0.12, w * 0.82], { at: [0, deck + 0.56, 0], mat: 'frame', bevel: 0 });
    for (let i = 0; i < l / 4.4; i++) b.box([1.6, 0.05, 0.16], { at: [(i + 0.5) * 4.4 - l / 2, deck + 0.64, 0], mat: 'white', bevel: 0 });
    if (p.look !== 'stone') for (const z of [-1, 1]) for (let i = 0; i < l / 3; i++) b.tube([[i * 3 - l / 2, deck - (i % 2) * 1.8 - 0.4, z * w * 0.46], [(i + 1) * 3 - l / 2, deck - ((i + 1) % 2) * 1.8 - 0.4, z * w * 0.46]], 0.14, { mat: paint, seg: 3, smooth: false });
    b.mirror(() => {
      if (p.look === 'stone') {
        b.box([3.6, h + 5, w * 0.34], { at: [tower, h / 2 - 2.5, 0], mat: paint, bias: 0.3, bevel: 0.1 });
        for (const z of [-1, 1]) b.box([3.6, h + 5, w * 0.26], { at: [tower, h / 2 - 2.5, z * w * 0.56], mat: paint, bias: 0.3, bevel: 0.1 });
        b.box([4.2, h * 0.16, w * 1.5], { at: [tower, h * 0.93, 0], mat: paint, bias: 0.5, bevel: 0.1 });
      } else {
        for (const z of [-1, 1]) b.box([2, h + 5, 1.2], { at: [tower, h / 2 - 2.5, z * w * 0.56], taper: [0.72, 0.8], mat: paint, bevel: 0.08 });
        for (const y of [0.52, 0.68, 0.83, 0.97]) b.box([1.7, h * 0.045, w * 1.1], { at: [tower, h * y, 0], mat: paint, bevel: 0.05 });
      }
      b.box([4.6, 3.6, w * 1.7], { at: [tower, -1.4, 0], mat: 'joint', bevel: 0.3 });
      b.box([0.5, 0.5, 0.5], { at: [tower, h + 0.4, 0], mat: 'heat', bevel: 0 });
    });
    for (const z of [-1, 1]) {
      const n = 26, at = (i: number) => (i / n - 0.5) * l * 0.99;
      b.tube(Array.from({ length: n + 1 }, (_, i) => [at(i), sag(at(i)), z * w * 0.5] as const), 0.26, { mat: paint, seg: 4, smooth: false });
      for (let i = 1; i < n; i++) if (sag(at(i)) > deck + 1.8) b.tube([[at(i), deck + 0.5, z * w * 0.5], [at(i), sag(at(i)), z * w * 0.5]], 0.07, { mat: paint, seg: 3, smooth: false });
      for (let i = 0; i < l / 9; i++) b.box([0.24, 0.24, 0.24], { at: [(i + 0.5) * 9 - l / 2, deck + 1.5, z * w * 0.46], mat: 'light', bevel: 0 });
    }
  },
});

export const towerbridge = definePart({
  id: 'scene.towerbridge', kind: 'scene', name: 'Bascule bridge', blurb: 'It opens for ships. It has not been told about these ships.',
  params: { length: range('Length', 24, 60, 40), height: range('Height', 14, 40, 26) },
  build(b, p) {
    const l = p.length, h = p.height, at = l * 0.22, deck = h * 0.22, stone = { mat: 'tertiary' as Slot, bias: 0.5 };
    b.mirror(() => {
      b.box([6.4, 6, 8], { at: [at, -0.6, 0], mat: 'joint', bevel: 0.3 });
      b.box([4.6, h * 0.66, 5.4], { at: [at, deck + h * 0.3, 0], ...stone, ...walls('mansard', 0.4) });
      b.cyl(3.2, h * 0.2, { r2: 0.1, seg: 4, at: [at, deck + h * 0.72, 0], rot: [0, 45, 0], mat: 'secondary' });
      for (const x of [-1, 1]) for (const z of [-1, 1]) { b.cyl(0.6, h * 0.7, { seg: 7, at: [at + x * 2.2, deck + h * 0.32, z * 2.6], ...stone }); b.cyl(0.66, h * 0.13, { r2: 0.03, seg: 7, at: [at + x * 2.2, deck + h * 0.73, z * 2.6], mat: 'secondary' }); }
      b.box([l / 2 - at, 0.8, 5], { at: [(l / 2 + at) / 2, deck, 0], mat: 'steel', bevel: 0.05 });
      b.box([at - 1.4, 0.8, 5], { at: [at / 2 - 0.2, deck + 0.5, 0], rot: [0, 0, 5], mat: 'steel', bevel: 0.05 });
      for (const z of [-1, 1]) b.tube([[at + 2.4, deck + h * 0.56, z * 2.4], [l * 0.36, deck + h * 0.2, z * 2.4], [l / 2, deck + 0.6, z * 2.4]], 0.26, { mat: 'glass', seg: 4 });
      b.box([2.6, h * 0.36, 5.8], { at: [l / 2, deck + h * 0.02, 0], ...stone, ...walls('mansard', 0.8) });
    });
    for (const z of [-1, 1]) b.box([at * 2 - 4.4, 1.2, 1], { at: [0, deck + h * 0.48, z * 1.6], mat: 'glass', bevel: 0.05 });
  },
});

export const wheel = definePart({
  id: 'scene.wheel', kind: 'scene', name: 'Big wheel', blurb: 'One turn takes half an hour. Or one good hit.',
  params: { size: range('Radius', 6, 24, 15) },
  build(b, p) {
    const r = p.size, y = r + 2.4;
    b.group({ at: [0, y, 0], panel: 0 }, () => {
      for (const z of [-0.5, 0.5]) b.torus(r, 0.22, { axis: 'z', seg: 32, tube: 4, at: [0, 0, z], mat: 'white' });
      b.torus(r * 0.94, 0.14, { axis: 'z', seg: 32, tube: 3, mat: 'glow' });
      b.radial(24, () => { b.box([0.09, r, 0.09], { at: [0, r / 2, 0], mat: 'steel', bevel: 0 }); b.sphere(0.62, { at: [0, r + 0.9, 0], squash: [1, 1, 1.5], seg: 6, rows: 4, mat: 'glass' }); }, { axis: 'z' });
      b.cyl(0.8, 3, { axis: 'z', seg: 10, mat: 'white' });
    });
    for (const x of [-1, 1]) b.tube([[x * r * 0.5, -1, 3.6], [0, y, 1]], 0.4, { mat: 'white', seg: 6, smooth: false });
    b.box([r * 1.3, 1.4, 4], { at: [0, 0, 2.6], mat: 'joint', bevel: 0.1 });
  },
});

export const clock = definePart({
  id: 'scene.clock', kind: 'scene', name: 'Clock tower', blurb: 'Stopped at the minute of the first attack.',
  params: { height: range('Height', 10, 40, 30), look: choice('Look', ['gothic', 'brick']) },
  build(b, p) {
    const h = p.height, w = h * 0.14, gothic = p.look === 'gothic', mat: Slot = gothic ? 'gold' : 'primary', stone = { mat, bias: 0.2 };
    b.box([w * 1.2, 5, w * 1.2], { at: [0, -1, 0], mat: 'joint', bevel: 0.1 });
    b.box([w, h * 0.68, w], { at: [0, h * 0.34, 0], ...stone, ...walls('mansard', 0.3) });
    b.box([w * 1.22, h * 0.16, w * 1.22], { at: [0, h * 0.71, 0], mat: gothic ? 'gold' : 'white', bias: 0.4, bevel: 0.1 });
    b.radial(4, () => {
      b.cyl(w * 0.46, 0.2, { axis: 'z', seg: 18, at: [0, h * 0.71, w * 0.63], mat: 'light' });
      b.box([0.16, w * 0.38, 0.1], { at: [0, h * 0.71 + w * 0.16, w * 0.63 + 0.14], mat: 'dark', bevel: 0 });
      b.box([0.16, w * 0.28, 0.1], { at: [w * 0.1, h * 0.71 - w * 0.06, w * 0.63 + 0.14], rot: [0, 0, 60], mat: 'dark', bevel: 0 });
      b.cyl(w * 0.09, h * 0.12, { r2: 0.03, seg: 5, at: [w * 0.56, h * 0.83, w * 0.56], mat: gothic ? 'gold' : 'white' });
    });
    b.box([w * 1.12, h * 0.1, w * 1.12], { at: [0, h * 0.84, 0], taper: [0.62, 0.62], mat: 'secondary', bevel: 0 });
    b.box([w * 0.66, h * 0.03, w * 0.66], { at: [0, h * 0.9, 0], mat: 'light', bevel: 0 });
    b.cyl(w * 0.5, h * 0.13, { r2: 0.03, seg: 4, at: [0, h * 0.98, 0], rot: [0, 45, 0], mat: 'secondary' });
  },
});

export const palace = definePart({
  id: 'scene.palace', kind: 'scene', name: 'Palace', blurb: 'Debate has been suspended until the roof is back on.',
  params: { width: range('Width', 14, 40, 28) },
  build(b, p) {
    const w = p.width, h = w * 0.26, d = w * 0.28, stone = { mat: 'gold' as Slot, bias: 0.5 };
    b.box([w, h + 4, d], { at: [0, h / 2 - 2, 0], ...stone, ...walls('mansard', 0.5) });
    b.box([w * 1.01, 0.5, d * 1.03], { at: [0, h, 0], mat: 'white', bevel: 0 });
    b.box([w * 0.98, h * 0.34, d * 0.9], { at: [0, h * 1.16, 0], taper: [0.96, 0.4], mat: 'secondary', bevel: 0 });
    b.box([w * 0.2, h * 1.16, d * 1.12], { at: [0, h * 0.58, 0], ...stone, ...walls('mansard', 0.2) });
    b.prism([[-w * 0.11, 0], [w * 0.11, 0], [0, h * 0.3]], d * 1.12, { at: [0, h * 1.16, 0], mat: 'white', bevel: 0 });
    b.mirror(() => { b.box([w * 0.1, h * 1.8, w * 0.1], { at: [w * 0.47, h * 0.9, 0], ...stone, ...walls('mansard', 0.8) }); for (const x of [-1, 1]) for (const z of [-1, 1]) b.cyl(0.4, h * 0.4, { r2: 0.03, seg: 5, at: [w * 0.47 + x * w * 0.045, h * 1.96, z * w * 0.045], ...stone }); });
    for (let i = 0; i < 11; i++) for (const z of [-1, 1]) b.cyl(0.24, h * 0.36, { r2: 0.02, seg: 4, at: [(i / 10 - 0.5) * w * 0.84, h * 1.14, z * d * 0.5], ...stone });
  },
});

export const stadium = definePart({
  id: 'scene.stadium', kind: 'scene', name: 'Stadium', blurb: 'Home side has not lost here since the war began.',
  params: { size: range('Radius', 10, 26, 19) },
  build(b, p) {
    const r = p.size, h = r * 0.36;
    b.lathe([[r * 0.52, 0.4], [r * 0.62, 0.8], [r * 0.94, h * 0.9], [r, h], [r, h * 0.8], [r * 0.96, -4]], { seg: 28, mat: 'joint' });
    b.torus(r * 0.78, 0.3, { axis: 'y', seg: 28, tube: 3, at: [0, h * 0.5, 0], mat: 'trim' });
    b.lathe([[r * 0.7, h * 1.24], [r * 1.05, h * 1.1], [r * 1.05, h * 1.02], [r * 0.7, h * 1.16]], { seg: 28, closed: true, mat: 'white' });
    b.radial(28, () => { b.box([0.5, h * 1.06, 0.7], { at: [0, h * 0.5, r * 1.01], mat: 'white', bevel: 0 }); });
    b.radial(14, () => b.box([0.7, 0.3, 0.3], { at: [0, h * 1.2, r * 0.7], mat: 'light', bevel: 0 }));
    b.cyl(r * 0.53, 0.5, { seg: 24, at: [0, 0.4, 0], mat: 'trim' });
    b.box([r * 0.5, 0.06, 0.16], { at: [0, 0.7, 0], mat: 'white', bevel: 0 });
    b.torus(r * 0.12, 0.06, { axis: 'y', seg: 16, tube: 3, at: [0, 0.7, 0], mat: 'white' });
  },
});

export const sphinx = definePart({
  id: 'scene.sphinx', kind: 'scene', name: 'Sphinx', blurb: 'It has a riddle. The answer is no longer "man".',
  params: { size: range('Length', 8, 24, 16) },
  build(b, p) {
    const s = p.size / 10, stone = { mat: 'gold' as Slot, panel: 0, bias: -0.1 };
    b.box([6 * s, 4, 12 * s], { at: [0, -1.4, 0], mat: 'joint', bevel: 0.1 });
    b.box([3.4 * s, 2.8 * s, 8 * s], { at: [0, 1.8 * s, -1.2 * s], taper: [0.72, 0.94], ...stone, bevel: 0.3 * s });
    b.mirror(() => { b.box([1 * s, 0.9 * s, 4.8 * s], { at: [1.4 * s, 0.9 * s, 4.4 * s], ...stone, bevel: 0.16 * s }); b.box([1.4 * s, 2 * s, 2.6 * s], { at: [1.7 * s, 1.4 * s, -4 * s], ...stone, bevel: 0.3 * s }); });
    b.box([2.6 * s, 2.6 * s, 1.8 * s], { at: [0, 3.2 * s, 2.2 * s], taper: [0.7, 0.8], ...stone, bevel: 0.2 * s });
    b.prism([[-1.7 * s, 0], [-1.3 * s, 2.2 * s], [-0.7 * s, 2.9 * s], [0.7 * s, 2.9 * s], [1.3 * s, 2.2 * s], [1.7 * s, 0]], 1.5 * s, { at: [0, 4.2 * s, 2.1 * s], ...stone, bias: 0.2, bevel: 0.12 * s });
    b.sphere(1 * s, { at: [0, 5.6 * s, 2.7 * s], squash: [0.9, 1.15, 0.85], seg: 9, rows: 7, ...stone, bias: 0.4 });
    for (const x of [-0.32, 0.32]) b.box([0.3 * s, 0.12 * s, 0.1 * s], { at: [x * s, 5.8 * s, 3.52 * s], mat: 'dark', bevel: 0 });
    b.box([0.9 * s, 0.3 * s, 0.4 * s], { at: [0, 6.9 * s, 3 * s], mat: 'white', bevel: 0.05 });
  },
});
