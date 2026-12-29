import * as THREE from 'three';
import { SLOTS, seeded } from '#engine';
import { planetOf } from '../content/planets.ts';
import { Mason, house, plant } from '../scenery/town.ts';
import { Globe, WATER } from './globe.ts';
import { PAINT, SKYLINE, dice, spot } from './plan.ts';

/**
 * Hammers the ground of a planet into shape, one piece at a time: land, sea and whatever grows on it, pictures of the
 * streets, and towns as they look from far away. It runs in a worker (see `game/forge.ts`), so that flying around a
 * planet never waits for it.
 */

/** Squares along one side of a piece, and how often the side of a cube is halved until a piece is as fine as it gets. */
export const GRID = 32, FINEST = 4;
/** In `aDat.w`: this triangle is land with paint on it, or water. */
export const LAND = -2, SEA = -3;
/** Texels of the small pictures of all sites, and how many of them are side by side. */
export const ATLAS = { tile: 512, across: 4 };

export type Order =
  | { k: 'tile'; planet: string; face: number; level: number; i: number; j: number }
  | { k: 'paint'; planet: string; site: number; size: number }
  | { k: 'town'; planet: string; site: number }
  | { k: 'portrait'; planet: string; wide: number };
export interface Lists { pos: Float32Array; nor: Float32Array; uv: Float32Array; dat: Float32Array }
export interface Ware { land?: Lists; cover?: Lists | null; paint?: Uint8Array[]; portrait?: Uint8Array; /** Highest and lowest point above the sea. */ high?: number; low?: number }

type V = THREE.Vector3;
const FACES: readonly (readonly [V, V, V])[] = ([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as const).map(([x, y, z]) => {
  const n = new THREE.Vector3(x, y, z), u = y ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0).cross(n);
  return [n, u, n.clone().cross(u)] as const;
});
/** From a face of the cube to a direction. `u` and `v` go from 0 to 1. The tangent keeps the squares about the same size. */
export function facing(face: number, u: number, v: number, target: V) {
  const [n, a, b] = FACES[face]!, s = Math.tan((u - 0.5) * (Math.PI / 2)), t = Math.tan((v - 0.5) * (Math.PI / 2));
  return target.copy(n).addScaledVector(a, s).addScaledVector(b, t).normalize();
}
/** The frame that a piece is built in: its middle on the ground, with +Y up. */
export function frameOf(radius: number, face: number, level: number, i: number, j: number) {
  const n = 2 ** level, up = facing(face, (i + 0.5) / n, (j + 0.5) / n, new THREE.Vector3()), x = new THREE.Vector3(0, 1, 0).cross(up);
  if (x.lengthSq() < 1e-4) x.set(1, 0, 0);
  const z = x.normalize().clone().cross(up).normalize();
  return new THREE.Matrix4().makeBasis(x, up, z).setPosition(up.clone().multiplyScalar(radius));
}

const lists = (m: Mason): Lists => ({ pos: new Float32Array(m.pos), nor: new Float32Array(m.nor), uv: new Float32Array(m.uv), dat: new Float32Array(m.dat) });
const globes = new Map<string, Globe>();
const globeOf = (id: string) => { let g = globes.get(id); if (!g) { globes.clear(); globes.set(id, (g = new Globe(planetOf(id)))); } return g; };

export function forge(o: Order): Ware {
  if (o.k === 'portrait') return { portrait: portrait(globes.get(o.planet) ?? new Globe(planetOf(o.planet)), o.wide) };
  const g = globeOf(o.planet);
  if (o.k === 'tile') return tile(g, o.face, o.level, o.i, o.j);
  if (o.k === 'town') return { cover: town(g, o.site) };
  return { paint: mips(g.plan(o.site).paint(o.size), o.size) };
}

/** What the alpha of a portrait says about a texel. */
export const TINT = { lights: 0, lava: 80, sea: 160, land: 255 };

/** A whole world on one small map, for the star map: colour of the land with its hills, and what shines at night. */
function portrait(g: Globe, wide: number): Uint8Array {
  const tall = wide / 2, { planet, radius: R } = g, { colors } = planet.ground, step = (Math.PI * R) / tall, high = new Float32Array(wide * tall), out = new Uint8Array(wide * tall * 4), d = new THREE.Vector3();
  const paint = SLOTS.map((s) => { const t = parseInt((colors[s] ?? '#808080').slice(1), 16); return [t >> 16, (t >> 8) & 255, t & 255] as const; }), sea = paint[SLOTS.indexOf('glass')]!;
  const dir = (x: number, y: number) => { const lat = ((y + 0.5) / tall - 0.5) * Math.PI, lon = ((x + 0.5) / wide - 0.5) * 2 * Math.PI; return d.set(Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)); };
  for (let y = 0; y < tall; y++) for (let x = 0; x < wide; x++) high[y * wide + x] = g.wild(dir(x, y));
  for (let y = 0; y < tall; y++) for (let x = 0; x < wide; x++) {
    const i = y * wide + x, h = high[i]!, r = hash(x, y, 5), n = dir(x, y), site = g.nearest(n, true), { lit, kind } = g.sites[site]!, near = g.toSite(n, site), o = i * 4;
    // Closer to a pole the texels get narrower.
    const lean = (h - high[y * wide + ((x + wide - 1) % wide)]!) / (step * Math.max(0.15, Math.cos(((y + 0.5) / tall - 0.5) * Math.PI))), rise = (h - high[Math.max(0, y - 1) * wide + x]!) / step, flat = 1 / Math.hypot(1, lean, rise);
    const wet = g.wet && h < WATER && g.floods(n), c = wet ? sea : paint[g.cover(n, h, flat, r)]!, k = wet ? 0.72 + 0.4 * Math.max(0, 1 + h / 14) : Math.min(1.5, Math.max(0.5, 1 + (lean + rise) * 1.6)) * (0.94 + r * 0.12);
    for (let a = 0; a < 3; a++) out[o + a] = Math.min(255, c[a]! * k);
    const town = kind === 'city' ? 215 : kind === 'town' || kind === 'port' ? 130 : 60;
    out[o + 3] = near < town && r < lit * 1.3 ? TINT.lights : wet ? (planet.liquid === 'lava' ? TINT.lava : TINT.sea) : TINT.land;
  }
  return out;
}

/** Ever smaller copies of a picture. Colours are numbers of slots, so they cannot be mixed: one of four has to win. */
function mips(full: Uint8Array, size: number): Uint8Array[] {
  const out = [full];
  for (let s = size, a = full; s > 1; ) {
    const h = s >> 1, b = new Uint8Array(h * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < h; x++) {
      const i = y * 2 * s + x * 2, p = a[i]!, q = a[i + 1]!, r = a[i + s]!, t = a[i + s + 1]!;
      b[y * h + x] = p === q || p === r || p === t ? p : q === r || q === t ? q : r === t ? r : (x + y) & 1 ? p : t;
    }
    out.push(b); s = h; a = b;
  }
  return out;
}

const n = new THREE.Vector3(), e = new THREE.Vector3(), f = new THREE.Vector3(), c = new THREE.Vector3();
const hash = (a: number, b: number, k: number) => { let h = Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(k, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

function tile(g: Globe, face: number, level: number, i: number, j: number): Ware {
  const R = g.radius, parts = 2 ** level, frame = frameOf(R, face, level, i, j), back = frame.clone().invert(), size = (R * Math.PI) / 2 / parts, side = GRID + 1, glass = SLOTS.indexOf('glass');
  const at: V[] = [], sky: V[] = [], high: number[] = [];
  let top = -Infinity, low = Infinity;
  for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) {
    // Corners are moved a little, or the land would look like a chess board. Not on the edge, where the next piece begins.
    const free = x > 0 && y > 0 && x < GRID && y < GRID, a = x + (free ? (hash(i * GRID + x, j * GRID + y, level * 8 + face) - 0.5) * 0.44 : 0), b = y + (free ? (hash(i * GRID + x, j * GRID + y, level * 8 + face + 99) - 0.5) * 0.44 : 0);
    const d = facing(face, (i + a / GRID) / parts, (j + b / GRID) / parts, new THREE.Vector3()), h = g.height(d);
    top = Math.max(top, h); low = Math.min(low, h);
    sky.push(d); high.push(h); at.push(d.clone().multiplyScalar(R + h).applyMatrix4(back));
  }
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], dat: number[] = [], charts = g.charts, q = new THREE.Vector3(), turn = new THREE.Matrix3().setFromMatrix4(back);
  const push = (p: V, m: V, u: number, v: number, slot: number, bias: number, mark: number, kind: number) => { pos.push(p.x, p.y, p.z); nor.push(m.x, m.y, m.z); uv.push(u, v); dat.push(slot, bias, mark, kind); };
  const tri = (A: number, B: number, C: number, dig = 0) => {
    const [a, b, d] = [at[A]!, at[B]!, at[C]!], h = (high[A]! + high[B]! + high[C]!) / 3, deep = Math.max(high[A]!, high[B]!, high[C]!), least = Math.min(high[A]!, high[B]!, high[C]!);
    f.subVectors(b, a).cross(e.subVectors(d, a)).normalize();
    n.copy(sky[A]!).add(sky[B]!).add(sky[C]!).normalize();
    const floods = least < WATER && g.floods(n);
    if (floods) for (const k of [A, B, C]) push(q.copy(sky[k]!).multiplyScalar(R + WATER).applyMatrix4(back), c.copy(sky[k]!).applyMatrix3(turn), 0, 0, glass, 0, 0, SEA);
    if (floods && deep < WATER - 0.45) return;
    const r1 = hash(A + i * 1089, B + j * 1089, level * 8 + face), r2 = hash(C + i * 1089, A + j * 1089, level * 8 + face + 50), slot = g.cover(n, h, f.dot(c.copy(n).applyMatrix3(turn)), r1);
    const site = g.nearest(n, true), near = !dig && g.toSite(n, site) < PAINT.reach * 1.45 + size / GRID;
    for (const k of [A, B, C]) { if (near) charts[site]!.toMap(e.copy(sky[k]!).multiplyScalar(R), q); push(at[k]!, f, near ? q.x : 0, near ? q.z : 0, slot, r2 * 0.7 - 0.75, near ? 1 + site : 0, LAND); }
  };
  for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) {
    const p = y * side + x, r = p + 1, s = p + side, t = s + 1;
    if ((x + y) & 1) { tri(p, r, t); tri(p, t, s); } else { tri(p, r, s); tri(r, t, s); }
  }
  // A skirt, so that no gap shows where a fine piece meets a coarse one.
  const drop = size * 0.02 + 1, edge = [...Array.from({ length: GRID }, (_, x) => [x + 1, x]), ...Array.from({ length: GRID }, (_, y) => [y * side, (y + 1) * side]), ...Array.from({ length: GRID }, (_, x) => [GRID * side + x, GRID * side + x + 1]), ...Array.from({ length: GRID }, (_, y) => [(y + 1) * side + GRID, y * side + GRID])] as [number, number][];
  for (const [a, b] of edge) {
    const A = at.length; at.push(at[a]!.clone().setY(at[a]!.y - drop), at[b]!.clone().setY(at[b]!.y - drop)); sky.push(sky[a]!, sky[b]!); high.push(high[a]!, high[b]!);
    tri(a, b, A, 1); tri(b, A + 1, A, 1);
  }
  return { land: { pos: new Float32Array(pos), nor: new Float32Array(nor), uv: new Float32Array(uv), dat: new Float32Array(dat) }, cover: level >= FINEST - 1 ? growth(g, face, level, i, j, back) : null, high: top, low };
}

/** What grows between the sites. The same plants on a piece and on the four that it is cut into. */
function growth(g: Globe, face: number, level: number, i: number, j: number, back: THREE.Matrix4): Lists | null {
  const { planet, radius: R } = g, { flora } = planet, m = new Mason(), k = 2 ** (FINEST - level), parts = 2 ** FINEST, ha = ((R * Math.PI) / 2 / parts / 100) ** 2, d = new THREE.Vector3(), q = new THREE.Vector3(), wooded = flora === 'none' ? 0 : planet.growth * 20 * ha, rock = SLOTS.indexOf(planet.cover.steep);
  for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) {
    const [I, J] = [i * k + a, j * k + b], rng = seeded(`${planet.id} ${face} ${I} ${J}`);
    for (let t = 0; t < wooded + 7 * ha; t++) {
      facing(face, (I + rng()) / parts, (J + rng()) / parts, d);
      const p = rng(), size = rng(), site = g.nearest(d, true);
      if (g.toSite(d, site) < SKYLINE + 2) continue;
      const h = g.height(d);
      if (h < 0.5 || (planet.snow !== undefined && h > planet.snow * 0.8)) continue;
      const lone = t >= wooded;
      if (!lone && g.damp(d) + (p - 0.5) * 0.7 < 0.1) continue;
      q.copy(d).multiplyScalar(R + h).applyMatrix4(back);
      if (lone) { m.stand(q.x, q.y, q.z, p * 6); m.box(1 + size * 2.6, 1 + p * 2.4, -1, 0.7 + size * 2.2, [SLOTS[rock]!, p - 0.8], null, 0, { taper: 0.5, roof: SLOTS[rock]! }); }
      else if (flora !== 'none') plant(m, flora, q.x, q.y - 0.1, q.z, size);
    }
  }
  return m.count ? lists(m) : null;
}

/** A town for somebody who is far away from it: no trees, no cars, and a drum for each landmark. */
function town(g: Globe, site: number): Lists | null {
  const m = new Mason(), plan = g.plan(site), { city } = g.sites[site]!, { ruined = 0 } = city;
  for (const p of [...plan.plots, ...plan.skyline]) if (dice(Math.round(p.x * 8), Math.round(p.z * 8), 3, 1) >= ruined) house(m, p);
  for (const l of city.landmarks) {
    const [x, z] = spot(l.at), { params = {}, solid } = l, height = Number(params.height ?? Number(params.size ?? 8) * 1.1), wide = solid ? (solid[0] + solid[1]) / 2 : 1.5;
    m.stand(x, g.heightAt(site, x, z), z, (-(l.turn ?? 0) * Math.PI) / 180);
    if (l.part === 'greenhouse' && solid) m.box(solid[0] * 2, solid[1] * 2, -1, 5, ['glass', 1], null, 0, { taper: 0.8, roof: 'glass' });
    else m.drum(wide, -1, height, l.part === 'barn' ? 'hazard' : l.part === 'spike' ? 'secondary' : l.part === 'habitat' || l.part === 'greenhouse' ? 'glass' : 'white', { sides: 7, top: l.part === 'silo' || l.part === 'tank' ? 0.9 : l.part === 'habitat' ? 0.4 : 0.3 });
  }
  return m.count ? lists(m) : null;
}
