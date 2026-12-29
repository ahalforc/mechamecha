import { SLOTS, type Slot } from '#engine';
import type { Area, City, District, Field, Spot, Style } from '../content/cities.ts';
import { noise2D } from './noise.ts';

/**
 * Turns the map of a city (see `content/cities.ts`) into ground: how high it is, where the water stands, where the houses
 * go and what is painted on the streets. The server and every page do this on their own, from the same map and seed, and
 * have to arrive at the same houses in the same order. So nothing here may look at the view or roll its own dice.
 *
 * On the map east is right. In the world +Z is north and +X is west, which is the same map seen from above.
 */

/** Level of the water, and of the ground under it. Shallow enough that everything can wade. */
export const WATER = -0.85, BED = -1.9;
/** Half the width of the painted part of the ground, and its texels across. */
export const PAINT = { reach: 300, size: 2048 };
/** Houses stand out to here. The kaiju keep to the field in the middle, but the town goes on. */
export const SKYLINE = 318;
const CELL = 4, HALF = 344, SIDE = (HALF / CELL) * 2 + 1;

type P = readonly [x: number, z: number];
type Loop = readonly P[];
const { sin, cos, PI, max, min, hypot, floor, round } = Math;
const RAD = PI / 180;
const clamp = (v: number, a: number, b: number) => min(b, max(a, v));
const ease = (t: number) => { const k = clamp(t, 0, 1); return k * k * (3 - 2 * k); };

/** A building that stands somewhere. `w` runs along its local X, `d` along its local Z. */
export interface Plot { x: number; z: number; turn: number; w: number; d: number; h: number; y: number; style: Style; dice: number }

/** The same number for the same four, between 0 and 1. */
export function dice(a: number, b: number, c: number, d: number) {
  let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x7f4a7c15, 0xc2b2ae35) ^ Math.imul(c + 0x165667b1, 0x27d4eb2f) ^ Math.imul(d + 0x2545f491, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

const inside = (l: Loop, x: number, z: number) => {
  let odd = false;
  for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const a = l[i]!, b = l[j]!; if (a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) odd = !odd; }
  return odd;
};
/** Distance to a line of points. */
const reach = (l: Loop, x: number, z: number, closed = false) => {
  let best = Infinity;
  if (l.length === 1) return hypot(x - l[0]![0], z - l[0]![1]);
  for (let i = closed ? 0 : 1; i < l.length; i++) {
    const a = l[(i + l.length - 1) % l.length]!, b = l[i]!, dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1), ex = x - a[0] - dx * t, ez = z - a[1] - dz * t, d = ex * ex + ez * ez;
    if (d < best) best = d;
  }
  return Math.sqrt(best);
};
/** Rounds the corners off a course, as rivers have none. */
const bend = (l: Loop): Loop => {
  for (let n = 0; n < 2; n++) l = l.flatMap((p, i) => { const q = l[i + 1]; return !q ? [p] : [...(i ? [] : [p]), [p[0] * 0.75 + q[0] * 0.25, p[1] * 0.75 + q[1] * 0.25] as const, [p[0] * 0.25 + q[0] * 0.75, p[1] * 0.25 + q[1] * 0.75] as const]; });
  return l;
};

export const spot = ([east, north]: Spot): P => [-east, north];
const loop = (a: Area): Loop => a.map(spot);

export class Plan {
  readonly plots: Plot[] = [];
  /** Houses past the edge of the field. */
  readonly skyline: Plot[] = [];
  readonly wet: boolean;
  private noise;
  private land; private rivers; private lakes; private islands; private hills;
  readonly avenues: { path: Loop; width: number }[];
  readonly parks: { area: Loop; trees: number; palms: boolean }[];
  readonly sand: Loop[];
  /** Fields, with half their width and length, turned like a district. */
  readonly fields: (Omit<Field, 'at' | 'turn' | 'size'> & { x: number; z: number; turn: number; c: number; s: number; w: number; d: number })[];
  private heights = new Float32Array(SIDE * SIDE);
  private claims: { n: number; x: number; z: number; half: number }[] = [];
  private blocks: { x: number; z: number; c: number; s: number; w: number; d: number; street: readonly [number, number] }[] = [];

  /** `radius` is that of the field, `pad` the room that the landing pad needs. */
  constructor(readonly city: City, private seed: number, private radius: number, private pad: number) {
    this.noise = noise2D(`city${seed}`);
    this.land = city.land?.map(loop);
    this.rivers = (city.rivers ?? []).map((r) => ({ path: bend(loop(r.path)), width: r.width }));
    this.lakes = (city.lakes ?? []).map(loop);
    this.islands = (city.islands ?? []).map(loop);
    this.hills = (city.hills ?? []).map((h) => ({ ...h, path: loop(h.path) }));
    this.avenues = (city.avenues ?? []).map((a) => ({ path: bend(loop(a.path)), width: a.width }));
    this.parks = (city.parks ?? []).map((p) => ({ area: loop(p.area), trees: p.trees, palms: !!p.palms }));
    this.sand = (city.sand ?? []).map(loop);
    this.fields = (city.fields ?? []).map(({ at, turn, size, look, crop }) => { const [x, z] = spot(at), t = -turn * RAD; return { x, z, turn: t, c: cos(t), s: sin(t), w: size[0] / 2, d: size[1] / 2, look, crop }; });
    this.wet = !!(this.land || this.rivers.length || this.lakes.length);
    for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) this.heights[j * SIDE + i] = this.shape(i * CELL - HALF, j * CELL - HALF);
    this.settle();
  }

  /** How far it is to the water. Below 0 it is in it. */
  shore(x: number, z: number) {
    let s = 80;
    const signed = (l: Loop) => (inside(l, x, z) ? 1 : -1) * reach(l, x, z, true);
    if (this.land) { s = -80; for (const l of this.land) s = max(s, signed(l)); }
    for (const r of this.rivers) s = min(s, reach(r.path, x, z) - r.width / 2);
    for (const l of this.lakes) s = min(s, -signed(l));
    for (const l of this.islands) s = max(s, signed(l));
    return s;
  }

  private shape(x: number, z: number) {
    const n = this.noise, { relief, rim } = this.city, r = hypot(x, z), s = this.wet ? this.shore(x, z) : 80;
    if (s < 0) {
      const bed = 0.15 + (BED - 0.15) * min(1, -s / 2.5), road = min(...this.avenues.map((a) => reach(a.path, x, z) - a.width / 2), 9);
      return road < 3 ? max(bed, 0.4 + (BED - 0.4) * ease(road / 3)) : bed;
    }
    let h = relief * ((n(x / 46 + 40, z / 46 + 9) - 0.5) * 2 + (n(x / 17, z / 17) - 0.5) * 0.5);
    for (const k of this.hills) {
      const t = 1 - reach(k.path, x, z) / k.reach;
      if (t > 0) h += ease(k.steep ? t * 1.8 : t) * k.height * (0.84 + 0.32 * n(x / 21 + 5, z / 21));
    }
    h = (this.city.pit ? h : max(h, -0.25)) * ease((r - this.pad * 0.7) / 26);
    if (rim) h += min(1, max(0, r - this.radius * 0.97) / (this.radius * 0.34)) ** 1.5 * (0.45 + 0.85 * n(x / 25 + 7, z / 25)) * this.radius * 0.5 * rim;
    const k = ease(s / 9);
    return h * k + 0.15 * (1 - k);
  }

  height(x: number, z: number) {
    const u = (x + HALF) / CELL, v = (z + HALF) / CELL;
    if (u < 0 || v < 0 || u >= SIDE - 1 || v >= SIDE - 1) return this.shape(x, z);
    const i = floor(u), j = floor(v), a = u - i, b = v - j, h = this.heights, k = j * SIDE + i;
    return (h[k]! * (1 - a) + h[k + 1]! * a) * (1 - b) + (h[k + SIDE]! * (1 - a) + h[k + SIDE + 1]! * a) * b;
  }

  /** Lays the street grid of every district and puts houses on the plots that are free. */
  private settle() {
    const { districts, landmarks } = this.city, areas = districts.map((d) => loop(d.area)), marks = landmarks.map((l) => ({ p: spot(l.at), gap: l.gap ?? 0 }));
    const roads = this.avenues, limit = SKYLINE;
    /** Where two street grids meet, whoever came first keeps the plot. */
    const taken = (n: number, x: number, z: number, half: number) => this.claims.some((c) => c.n !== n && hypot(c.x - x, c.z - z) < c.half + half);
    const open = (x: number, z: number, half: number) => {
      if (hypot(x, z) < this.pad + half || hypot(x, z) > limit) return false;
      for (const m of marks) if (hypot(m.p[0] - x, m.p[1] - z) < m.gap + half * 0.8) return false;
      for (const p of this.parks) if (inside(p.area, x, z) || reach(p.area, x, z, true) < half * 0.7) return false;
      for (const l of this.sand) if (inside(l, x, z)) return false;
      if (this.grown(x, z, half)) return false;
      for (const a of roads) if (reach(a.path, x, z) < a.width / 2 + half) return false;
      return !this.wet || this.shore(x, z) > half + 1.5;
    };
    districts.forEach((q, n) => {
      const t = -q.turn * RAD, c = cos(t), s = sin(t), [pw, pd] = [q.run[0] * q.lot[0] + q.street[0], q.run[1] * q.lot[1] + q.street[1]], most = floor(limit / min(pw, pd)) + 1, shift = dice(this.seed, n, 1, 1) * 0.5;
      for (let i = -most; i <= most; i++) for (let j = -most; j <= most; j++) {
        const u = (i + shift) * pw, v = j * pd, x = c * u + s * v, z = c * v - s * u;
        if (hypot(x, z) > limit || areas.findIndex((a) => inside(a, x, z)) !== n) continue;
        let used = false;
        for (let a = 0; a < q.run[0]; a++) for (let b = 0; b < q.run[1]; b++) {
          const lu = u + (a - (q.run[0] - 1) / 2) * q.lot[0], lv = v + (b - (q.run[1] - 1) / 2) * q.lot[1], lx = c * lu + s * lv, lz = c * lv - s * lu;
          const half = min(q.lot[0], q.lot[1]) * 0.5;
          if (!open(lx, lz, half) || taken(n, lx, lz, half)) continue;
          if (this.raise(q, n, [i, j, a * 7 + b], lx, lz, t)) { used = true; this.claims.push({ n, x: lx, z: lz, half }); }
        }
        if (used) this.blocks.push({ x, z, c, s, w: pw - q.street[0], d: pd - q.street[1], street: q.street });
      }
    });
  }

  /** Returns false where it is too steep even for a street. */
  private raise(q: District, n: number, at: readonly [number, number, number], x: number, z: number, turn: number) {
    const roll = (k: number) => dice(this.seed + k * 131, n * 977 + at[0], at[1], at[2]);
    const style = q.style[floor(roll(2) * q.style.length)]!, tight = style === 'terrace' || style === 'mansard' || style === 'house' || style === 'shack', w = q.lot[0] * (tight ? 0.96 : 0.8 + roll(3) * 0.14), d = q.lot[1] * (tight ? 0.985 : 0.8 + roll(4) * 0.14);
    let h = q.height[0] + (q.height[1] - q.height[0]) * roll(5) ** 1.4;
    if (q.peak) { const [px, pz] = spot(q.peak[0]); h += q.peak[2] * max(0, 1 - hypot(px - x, pz - z) / q.peak[1]) * (0.5 + roll(6)); }
    const c = cos(turn), s = sin(turn), corners = [[1, 1], [1, -1], [-1, 1], [-1, -1], [0, 0]].map(([a, b]) => this.height(x + (c * a! * w + s * b! * d) / 2, z + (c * b! * d - s * a! * w) / 2)), low = min(...corners), high = max(...corners);
    if (high - low > 7) return false;
    if (roll(1) > (q.fill ?? 1)) return true;
    // On a slope it stands on its uphill side, or half of it would be a cellar.
    const p = { x, z, turn, w, d, h: h + (high - low) * 0.6, y: low, style, dice: roll(7) };
    (hypot(x, z) < this.radius + 3 ? this.plots : this.skyline).push(p);
    return true;
  }

  /** The streets between the blocks, for whoever wants to leave a car there. */
  get lanes(): { from: P; to: P; width: number }[] {
    return this.blocks.flatMap((b) => {
      const w = b.w + b.street[0], d = b.d + b.street[1], at = (i: number, j: number): P => [b.x + b.c * i * w * 0.5 + b.s * j * d * 0.5, b.z + b.c * j * d * 0.5 - b.s * i * w * 0.5];
      return [{ from: at(1, 1), to: at(-1, 1), width: b.street[1] }, { from: at(1, 1), to: at(1, -1), width: b.street[0] }];
    });
  }

  /** The field that a spot is in, if there is one. */
  grown(x: number, z: number, gap = 0) {
    return this.fields.find((f) => { const dx = x - f.x, dz = z - f.z; return f.look === 'pivot' ? hypot(dx, dz) < f.w + gap : Math.abs(f.c * dx - f.s * dz) < f.w + gap && Math.abs(f.s * dx + f.c * dz) < f.d + gap; });
  }

  /**
   * What is painted on the ground: one number for each texel, 0 for bare earth, else a colour slot plus one. A small
   * picture is for looking at from far above, and leaves out what would only flicker.
   */
  paint(size = PAINT.size): Uint8Array {
    const { reach: far } = PAINT, small = size < 1024, data = new Uint8Array(size * size), k = size / (far * 2), slot = (s: Slot) => SLOTS.indexOf(s) + 1;
    const fill = (l: Loop, v: number) => {
      let top = Infinity, end = -Infinity;
      for (const p of l) { top = min(top, p[1]); end = max(end, p[1]); }
      for (let j = max(0, floor((top + far) * k)); j <= min(size - 1, floor((end + far) * k)); j++) {
        const z = (j + 0.5) / k - far, cuts: number[] = [];
        for (let i = 0, o = l.length - 1; i < l.length; o = i++) { const a = l[i]!, b = l[o]!; if (a[1] > z !== b[1] > z) cuts.push(((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]); }
        cuts.sort((a, b) => a - b);
        for (let i = 0; i + 1 < cuts.length; i += 2) { const from = max(0, round((cuts[i]! + far) * k)), to = min(size, round((cuts[i + 1]! + far) * k)); if (to > from) data.fill(v, j * size + from, j * size + to); }
      }
    };
    const disc = (x: number, z: number, r: number, v: number) => fill(Array.from({ length: 28 }, (_, i) => [x + sin((i / 28) * PI * 2) * r, z + cos((i / 28) * PI * 2) * r] as const), v);
    const strip = (a: P, b: P, w: number, v: number) => { const l = hypot(b[0] - a[0], b[1] - a[1]) || 1, x = ((b[1] - a[1]) / l) * w * 0.5, z = ((a[0] - b[0]) / l) * w * 0.5; fill([[a[0] + x, a[1] + z], [b[0] + x, b[1] + z], [b[0] - x, b[1] - z], [a[0] - x, a[1] - z]], v); };
    const line = (l: Loop, w: number, v: number) => l.forEach((p, i) => { if (i) strip(l[i - 1]!, p, w, v); disc(p[0], p[1], w / 2, v); });
    /** Broken white line. */
    const dashes = (a: P, b: P, w: number, v: number, on = 2.2, off = 2.6) => { const l = hypot(b[0] - a[0], b[1] - a[1]), n = floor(l / (on + off)); for (let i = 0; i < n; i++) { const f = (i * (on + off) + off / 2) / l, t = f + on / l; strip([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], w, v); } };
    const [asphalt, paving, yard, grass, sand, white] = [slot('frame'), slot('joint'), slot('primary'), slot('trim'), slot('gold'), slot('white')];

    for (const l of this.sand) fill(l, sand);
    for (const f of this.fields) {
      const put = (u: number, v: number): P => [f.x + f.c * u + f.s * v, f.z + f.c * v - f.s * u], rect = (u0: number, v0: number, u1: number, v1: number): Loop => [put(u0, v0), put(u1, v0), put(u1, v1), put(u0, v1)], crop = slot(f.crop), soil = slot(f.crop === 'tertiary' ? 'secondary' : 'tertiary'), { w, d } = f;
      if (f.look === 'pivot') {
        // One machine goes around in here, and what it has watered last is the greenest.
        const a = dice(this.seed, round(f.x), round(f.z), 2) * 6.28, slice = (from: number, to: number, k: number): Loop => [[f.x, f.z], ...Array.from({ length: 13 }, (_, i) => { const t = from + ((to - from) * i) / 12; return [f.x + sin(t) * w * k, f.z + cos(t) * w * k] as const; })];
        disc(f.x, f.z, w + 1.6, soil); disc(f.x, f.z, w, crop);
        fill(slice(a, a + 1.5, 0.98), f.crop === 'trim' ? sand : grass); fill(slice(a + 3.4, a + 4.2, 0.98), soil);
        if (!small) for (let i = 1; i < 7; i++) { const k = (i / 7) * w; for (let j = 0; j < 60; j++) { const t = (j / 60) * PI * 2, u = t + PI / 34; strip([f.x + sin(t) * k, f.z + cos(t) * k], [f.x + sin(u) * k, f.z + cos(u) * k], 0.5, soil); } }
      } else if (f.look === 'paddy') {
        fill(rect(-w, -d, w, d), grass);
        const [a, b] = [Math.max(2, round(w / 9)), Math.max(2, round(d / 13))];
        for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) fill(rect(-w + ((i * 2) / a) * w + 0.9, -d + ((j * 2) / b) * d + 0.9, -w + (((i + 1) * 2) / a) * w - 0.9, -d + (((j + 1) * 2) / b) * d - 0.9), dice(this.seed + i, j, round(f.x), 5) < 0.7 ? slot('glass') : crop);
      } else {
        fill(rect(-w, -d, w, d), small ? crop : soil);
        if (!small) for (let u = -w + 1.5; u < w; u += f.look === 'rows' ? 3 : 7) fill(rect(u, -d, min(w, u + (f.look === 'rows' ? 1.9 : 4)), d), f.look === 'rows' ? crop : grass);
      }
    }
    const quad = (b: (typeof this.blocks)[number], w: number, d: number): Loop => ([[1, 1], [1, -1], [-1, -1], [-1, 1]] as const).map(([i, j]) => [b.x + b.c * i * w * 0.5 + b.s * j * d * 0.5, b.z + b.c * j * d * 0.5 - b.s * i * w * 0.5]);
    for (const b of this.blocks) fill(quad(b, b.w + b.street[0] * 2, b.d + b.street[1] * 2), asphalt);
    for (const b of this.blocks) {
      const [p, , , q] = quad(b, b.w + b.street[0], b.d + b.street[1]) as [P, P, P, P], [, r] = quad(b, b.w + b.street[0], b.d + b.street[1]) as [P, P];
      dashes(p, q, 0.34, white); dashes(p, r, 0.34, white);
    }
    for (const b of this.blocks) { fill(quad(b, b.w + 2.2, b.d + 2.2), paving); fill(quad(b, b.w - 0.4, b.d - 0.4), yard); }
    for (const p of this.parks) { fill(p.area, grass); p.area.forEach((a, i) => strip(a, p.area[(i + 1) % p.area.length]!, 1.4, paving)); }
    for (const a of this.avenues) line(a.path, a.width + 2.6, paving);
    for (const a of this.avenues) line(a.path, a.width, asphalt);
    for (const a of this.avenues) a.path.forEach((p, i) => {
      if (!i) return;
      const o = a.path[i - 1]!, l = hypot(p[0] - o[0], p[1] - o[1]) || 1, x = (p[1] - o[1]) / l, z = (o[0] - p[0]) / l;
      dashes(o, p, 0.4, white);
      for (const s of [-0.27, 0.27]) dashes([o[0] + x * a.width * s, o[1] + z * a.width * s], [p[0] + x * a.width * s, p[1] + z * a.width * s], 0.3, white, 1.4, 3.4);
    });
    for (const l of this.city.landmarks) {
      const [x, z] = spot(l.at);
      if (!l.gap || !l.solid || l.afloat || this.height(x, z) > 9 || this.sand.some((s) => inside(s, x, z)) || this.parks.some((p) => inside(p.area, x, z))) continue;
      disc(x, z, l.gap - 1, paving); disc(x, z, l.gap - 2.4, yard); disc(x, z, l.gap - 4, paving);
    }
    disc(0, 0, this.pad - 2, paving); disc(0, 0, this.pad - 3.4, asphalt); disc(0, 0, this.pad - 6.5, paving);
    return data;
  }

  /** Is this open ground: no street, no water, no beach? */
  wild(x: number, z: number, gap: number) { return hypot(x, z) > this.pad + gap && !this.grown(x, z, gap) && this.shore(x, z) > gap + 2 && !this.avenues.some((a) => reach(a.path, x, z) < a.width / 2 + gap); }
  within(l: Loop, x: number, z: number) { return inside(l, x, z); }
}
