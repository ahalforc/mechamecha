import * as THREE from 'three';
import { PartRegistry, SLOTS, seeded, type ParamValue, type PartDef } from '#engine';
import { sectors, type Sector } from '../content/sectors.ts';
import type { Front } from '../net/protocol.ts';
import * as landmarks from '../scenery/landmarks.ts';
import { PAD } from '../scenery/pad.ts';
import * as wild from '../scenery/props.ts';
import { Mason, boat, car, house, rubble, tree } from '../scenery/town.ts';
import { LAND, SEA } from './ground.ts';
import { Plan, WATER, spot, type Plot } from './plan.ts';
import { ROW } from './rows.ts';
import type { View } from './view.ts';

export interface Prop {
  /** Place in the list. The same on the server and on every page, since the same front builds the same city. */
  n: number;
  /** A mesh of its own, for landmarks and for houses that are coming down. Null on the server. */
  mesh: THREE.Mesh | null;
  /** Its share of the mesh of its quarter, for houses. */
  part: { mesh: THREE.Mesh; from: number; count: number; plot: Plot } | null;
  x: number;
  z: number;
  /** Half its width along its own X and Z, and `c`, `s` for the way it is turned. Round things have none, only a radius. */
  half: readonly [number, number];
  c: number;
  s: number;
  round: number;
  /** About as wide as this. With 0 it can be walked through. */
  r: number;
  base: number;
  top: number;
  hp: number;
  /** Seconds since it started to fall. */
  falling: number;
  tilt: THREE.Vector3;
  own: THREE.Matrix4;
}

/** How a place is laid out. Mechs and ships share it: wide enough for a ship to turn, with streets a mech can hide in. */
export const FIELD = { radius: 210, cell: 4.6, fog: [95, 390] as const, pad: 1.7, room: 34 };

/** Size of the squares in which props are looked up, and of the quarters whose houses share a mesh. */
const SQUARE = 16, QUARTER = 56;
/** How deep things are set into the ground, so that no gap shows on a slope. */
const SUNK = 0.15;
const byName = { ...landmarks, lattice: landmarks.latticeTower } as unknown as Record<string, PartDef>;
const number = (text: string) => { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 8; };

export class World {
  readonly object = new THREE.Group();
  readonly layout = FIELD;
  registry = new PartRegistry();
  props: Prop[] = [];
  /** What stands on the landing pad. Only the small run into it. */
  private crates: Prop[] = [];
  plan!: Plan;
  sector: Sector = sectors[0]!;
  /** Goes up whenever a building falls or the city changes, for whoever keeps a map of it. */
  changes = 0;
  /** Land, water and houses. */
  private scape: THREE.Mesh[] = [];
  /** Props by square of the map, so that a shot does not have to ask each of them. */
  private squares = new Map<number, Prop[]>();
  /** Called when something comes down. */
  onCollapse: (p: Prop) => void = () => {};
  /** If set, damage goes here instead of being taken: a page asks the server, which knows what the others have broken. */
  report: ((p: Prop, amount: number, from: THREE.Vector3) => void) | null = null;

  /** The server builds the same world without a view, and gets everything but the picture. */
  constructor(private view: View | null) {
    this.object.matrixAutoUpdate = false;
    view?.scene.add(this.object);
  }

  /** Height of the land. Under water that is the bed, which is never deep. */
  height(x: number, z: number) { return this.plan.height(x, z); }
  /** Where a shot lands: on the ground, or on the water over it. */
  surface(x: number, z: number) { const h = this.plan.height(x, z); return this.plan.wet ? Math.max(h, WATER) : h; }
  /**
   * What somebody at height `y` stands on, which may be a roof. To the `small`, who are no taller than a crate, the landing
   * pad is a step and the crates on it are in the way. Everybody else walks over them without noticing.
   */
  floor(x: number, z: number, y: number, small = false) {
    let h = this.plan.height(x, z);
    if (small) { const k = this.layout.pad, r = Math.hypot(x, z); h += (PAD.rise * k - SUNK) * Math.max(0, Math.min(1, (PAD.rim * k - r) / ((PAD.rim - PAD.deck) * k))); }
    for (const o of this.near(x, z, small)) if (o.falling < 0 && o.top > h && y > o.top - 0.6 && this.gap(o, x, z) < 0.4) h = o.top;
    return h;
  }

  build(front: Pick<Front, 'sector' | 'seed'>) {
    this.clear();
    const { layout, view } = this, { radius } = layout, sector = (this.sector = sectors.find((s) => s.id === front.sector) ?? sectors[0]!), { city } = sector, rng = seeded(`${front.seed}props`), span = (a: number, b: number) => a + (b - a) * rng();
    const plan = (this.plan = new Plan(city, number(front.seed), radius, layout.room));
    this.changes++;
    this.stand(wild.pad, {}, 0, 0, 0, this.layout.pad, { half: [0, 0], round: 0 }, Infinity);
    // Not among the props: their numbers are what page and server talk about, and to everybody else these are not there.
    this.crates = [];
    for (let i = 0; i < PAD.crates; i++) { const k = layout.pad, a = ((PAD.start + (i * 360) / PAD.crates) * Math.PI) / 180; this.add({ x: Math.sin(a) * PAD.out * k, z: Math.cos(a) * PAD.out * k, turn: a, half: [PAD.half[0] * k, PAD.half[1] * k], round: 0, base: -SUNK, top: PAD.top * k - SUNK, hp: Infinity }, this.crates); }

    for (const l of city.landmarks) {
      const part = byName[l.part], [x, z] = spot(l.at), turn = -(l.turn ?? 0), params = l.params ?? {};
      if (!part) throw new Error(`there is no landmark "${l.part}"`);
      this.stand(part, params, x, z, turn, 1, { half: l.solid ?? [0, 0], round: 0 }, l.solid ? l.hp ?? 2000 : Infinity, l.afloat ? WATER : undefined);
      if (part !== landmarks.bridge && part !== landmarks.towerbridge) continue;
      // Of a bridge only the towers are in the way, and nothing brings those down.
      const a = (turn * Math.PI) / 180, long = Number(params.length) * (part === landmarks.bridge ? 0.29 : 0.22), tall = Number(params.height), thick: readonly [number, number] = part === landmarks.bridge ? [1.6, 4] : [2.8, 3.4];
      for (const s of [-1, 1]) this.add({ x: x + Math.cos(a) * long * s, z: z - Math.sin(a) * long * s, turn: a, half: thick, round: 0, base: WATER, top: WATER + tall, hp: Infinity });
    }

    const quarters = new Map<number, Mason>(), quarter = (x: number, z: number) => { const key = Math.floor(x / QUARTER) * 4096 + Math.floor(z / QUARTER); let m = quarters.get(key); if (!m) quarters.set(key, (m = new Mason())); return m; };
    const shares: { o: Prop; m: Mason; from: number; count: number; plot: Plot }[] = [];
    for (const p of plan.plots) {
      const o = this.add({ x: p.x, z: p.z, turn: p.turn, half: [p.w / 2, p.d / 2], round: 0, base: p.y, top: p.y + p.h, hp: 90 + p.h * p.w * p.d * 0.09 });
      if (view) { const m = quarter(p.x, p.z), from = m.count; house(m, p); shares.push({ o, m, from, count: m.count - from, plot: p }); }
    }

    // What was here before the city, and what the brood has left in it.
    const scatter = (n: number, gap: number, place: (x: number, z: number) => void) => {
      for (let i = 0; i < n; i++) for (let t = 0; t < 12; t++) {
        const a = rng() * Math.PI * 2, r = Math.sqrt(rng()) * radius * 0.96, x = Math.sin(a) * r, z = Math.cos(a) * r;
        if (plan.wild(x, z, gap) && this.props.every((p) => Math.hypot(p.x - x, p.z - z) > Math.hypot(...p.half) + p.round + gap)) { place(x, z); break; }
      }
    };
    scatter(22, 3, (x, z) => { const h = span(2, 7) * (plan.height(x, z) > 9 ? 1.6 : 1), w = Math.max(2, h * span(0.5, 0.8)); this.stand(wild.rock, { height: h, width: w, lean: rng() }, x, z, span(0, 360), 1, { half: [0, 0], round: w * 0.5 }, 700); });
    scatter(8, 4, (x, z) => this.stand(wild.ribs, { size: span(5, 10), pairs: Math.round(span(4, 7)) }, x, z, span(0, 360), 1, { half: [0, 0], round: 0 }, Infinity));
    scatter(16, 3, (x, z) => { const s = span(2, 5); this.stand(wild.crystal, { size: s, count: Math.round(span(4, 8)) }, x, z, span(0, 360), 1, { half: [0, 0], round: s * 0.3 }, 90); });

    for (const p of this.props) if (p.r) {
      const b = Math.hypot(...p.half) + p.round + 0.5;
      for (let i = Math.floor((p.x - b) / SQUARE); i <= Math.floor((p.x + b) / SQUARE); i++) for (let j = Math.floor((p.z - b) / SQUARE); j <= Math.floor((p.z + b) / SQUARE); j++) {
        const key = i * 4096 + j, list = this.squares.get(key);
        if (list) list.push(p); else this.squares.set(key, [p]);
      }
    }
    if (!view) return;

    view.setFog(...layout.fog);
    view.setGround(plan.paint());
    this.dress(quarter);
    const meshes = new Map<Mason, THREE.Mesh>();
    for (const m of quarters.values()) meshes.set(m, this.show(m.geometry(), 251, ROW.town));
    for (const { o, m, from, count, plot } of shares) o.part = { mesh: meshes.get(m)!, from, count, plot };
    this.show(this.makeLand(), 250, ROW.ground).frustumCulled = false;
    if (plan.wet) this.show(this.makeSea(), 249, ROW.ground).frustumCulled = false;
  }

  /** Things that are only there to be looked at. They need not be the same for everybody. */
  private dress(quarter: (x: number, z: number) => Mason) {
    const { plan } = this, { city } = this.sector, rng = seeded(`${this.sector.id}dress`), palms = plan.parks.some((p) => p.palms);
    for (const p of plan.skyline) house(quarter(p.x, p.z), p);
    const plant = (x: number, z: number, palm: boolean) => { const y = this.height(x, z); if (y > -0.2) tree(quarter(x, z), x, y, z, rng(), palm); };
    for (const p of plan.parks) {
      const xs = p.area.map((a) => a[0]), zs = p.area.map((a) => a[1]), [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
      for (let i = 0, t = 0; i < p.trees * 5 && t < p.trees * 30; t++) { const x = x0 + rng() * (x1 - x0), z = z0 + rng() * (z1 - z0); if (plan.within(p.area, x, z) && plan.wild(x, z, 1)) { plant(x, z, p.palms); i++; } }
    }
    // Wooded hills.
    if (this.sector.soil[1] === 'trim') for (let i = 0; i < 900; i++) { const a = rng() * Math.PI * 2, r = Math.sqrt(rng()) * 300, x = Math.sin(a) * r, z = Math.cos(a) * r, h = this.height(x, z); if (h > 9 && h < (city.snow ?? 99) * 0.7 && !this.near(x, z).some((o) => this.gap(o, x, z) < 1.5)) plant(x, z, false); }
    const along = (from: readonly [number, number], to: readonly [number, number], step: number, side: number, put: (x: number, z: number, turn: number) => void) => {
      const dx = to[0] - from[0], dz = to[1] - from[1], l = Math.hypot(dx, dz) || 1;
      for (let d = step * rng(); d < l; d += step) put(from[0] + (dx * d - dz * side) / l, from[1] + (dz * d + dx * side) / l, Math.atan2(dx, dz));
    };
    const park = (x: number, z: number, turn: number) => { const y = this.height(x, z); if (Math.hypot(x, z) > FIELD.room - 4 && y > -0.1) car(quarter(x, z), x, y, z, turn, rng()); };
    for (const { path, width } of plan.avenues) for (let i = 1; i < path.length; i++) {
      for (const s of [-1, 1]) {
        along(path[i - 1]!, path[i]!, 13, s * width * 0.14, (x, z, t) => { if (rng() < 0.6) park(x, z, t + (s > 0 ? 0 : Math.PI)); });
        along(path[i - 1]!, path[i]!, 9, s * (width * 0.5 + 0.7), (x, z) => { if (plan.shore(x, z) > 2 && Math.hypot(x, z) > FIELD.room && !this.near(x, z).some((o) => this.gap(o, x, z) < 0.8)) plant(x, z, palms); });
      }
    }
    for (const { from, to, width } of plan.lanes) if (rng() < 0.55) along(from, to, 11, (rng() < 0.5 ? -1 : 1) * (width * 0.5 - 1.7), (x, z, t) => { if (rng() < 0.45 && plan.shore(x, z) > 2 && !this.near(x, z).some((o) => this.gap(o, x, z) < 0.6)) park(x, z, t); });
    for (let i = 0, t = 0; i < (city.boats ?? 0) && t < 900; t++) { const a = rng() * Math.PI * 2, r = 40 + Math.sqrt(rng()) * 220, x = Math.sin(a) * r, z = Math.cos(a) * r; if (plan.shore(x, z) < -5 && this.height(x, z) < WATER) { boat(quarter(x, z), x, WATER, z, rng() * 6.3, rng()); i++; } }
  }

  private show(g: THREE.BufferGeometry, index: number, row: number) {
    const mesh = new THREE.Mesh(g, this.view!.town);
    mesh.userData.inst = { index, row };
    Object.assign(mesh, { matrixAutoUpdate: false, matrixWorldAutoUpdate: false });
    this.object.add(mesh);
    this.scape.push(mesh);
    return mesh;
  }

  private add(o: { x: number; z: number; turn: number; half: readonly [number, number]; round: number; base: number; top: number; hp: number }, list = this.props): Prop {
    const p: Prop = { n: list.length, mesh: null, part: null, x: o.x, z: o.z, half: o.half, c: Math.cos(o.turn), s: Math.sin(o.turn), round: o.round, r: (o.half[0] + o.half[1]) / 2 + o.round, base: o.base, top: o.top, hp: o.hp, falling: -1, tilt: new THREE.Vector3(), own: new THREE.Matrix4() };
    list.push(p);
    return p;
  }

  /** Puts a part somewhere. `turn` in degrees around Y. */
  private stand(part: PartDef, params: Record<string, ParamValue>, x: number, z: number, turn: number, scale: number, solid: { half: readonly [number, number]; round: number }, hp: number, level = this.height(x, z) - SUNK) {
    // The server only has to know how tall a thing is. Shaping every one would hold up the battle.
    const o = this.add({ x, z, turn: (turn * Math.PI) / 180, ...solid, base: level, top: level + Number(params.height ?? params.size ?? 1) * 1.1 * scale, hp });
    if (!this.view) return;
    const g = this.registry.template(part.id, params).bones[0]!.geometry!;
    o.own.compose(new THREE.Vector3(x, level, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (turn * Math.PI) / 180), new THREE.Vector3(scale, scale, scale));
    o.mesh = new THREE.Mesh(g, this.view.town);
    o.mesh.userData.inst = { index: 252, row: ROW.town };
    Object.assign(o.mesh, { matrixAutoUpdate: false, matrixWorldAutoUpdate: false });
    o.mesh.matrixWorld.copy(o.own);
    this.object.add(o.mesh);
  }

  /** Land as flat triangles. Streets are painted on top, by the shader. */
  private makeLand() {
    const { layout: { cell }, plan, sector: { soil, city } } = this, near = 74, more = 11, side = (near + more) * 2 + 1, slots = soil.map((s) => SLOTS.indexOf(s)), white = SLOTS.indexOf('white'), pos: number[] = [], nor: number[] = [], uv: number[] = [], dat: number[] = [];
    // Even squares as far as anybody can go, then wider and wider out to the horizon.
    const line = (i: number) => { const k = i - near - more, a = Math.abs(k); return Math.sign(k) * (Math.min(a, near) * cell + (a > near ? cell * 4.1 * (1.32 ** (a - near) - 1) : 0)); };
    const rng = seeded('land'), at = Array.from({ length: side * side }, (_, n) => { const i = n % side, j = (n / side) | 0, k = cell * 0.42, x = line(i) + (rng() - 0.5) * k, z = line(j) + (rng() - 0.5) * k; return new THREE.Vector3(x, plan.height(x, z), z); });
    const e = new THREE.Vector3(), f = new THREE.Vector3();
    const tri = (p: THREE.Vector3, r: THREE.Vector3, s: THREE.Vector3) => {
      if (plan.wet && Math.max(p.y, r.y, s.y) < WATER - 0.6) return;
      f.subVectors(s, p).cross(e.subVectors(r, p)).normalize();
      const y = (p.y + r.y + s.y) / 3, slot = city.snow && y > city.snow + (rng() - 0.5) * 9 ? white : f.y < 0.5 && y > 3 ? slots[2]! : y > 5 ? slots[1]! : slots[0]!, bias = (rng() - 0.5) * 0.7 - 0.4;
      for (const v of [p, s, r]) { pos.push(v.x, v.y, v.z); nor.push(f.x, f.y, f.z); uv.push(v.x, v.z); dat.push(slot, bias, 0, LAND); }
    };
    for (let j = 0; j < side - 1; j++) for (let i = 0; i < side - 1; i++) {
      const n = j * side + i, p = at[n]!, q = at[n + 1]!, s = at[n + side]!, r = at[n + side + 1]!;
      if ((i + j) & 1) { tri(p, q, r); tri(p, r, s); } else { tri(p, q, s); tri(q, r, s); }
    }
    return shape(pos, nor, uv, dat);
  }
  private makeSea() {
    const k = 700, pos: number[] = [], nor: number[] = [], uv: number[] = [], dat: number[] = [];
    for (const [x, z] of [[-k, -k], [-k, k], [k, k], [-k, -k], [k, k], [k, -k]] as const) { pos.push(x, WATER, z); nor.push(0, 1, 0); uv.push(x, z); dat.push(9, 0, 0, SEA); }
    return shape(pos, nor, uv, dat);
  }

  near(x: number, z: number, small = false): readonly Prop[] {
    const list = this.squares.get(Math.floor(x / SQUARE) * 4096 + Math.floor(z / SQUARE)) ?? [];
    return small && Math.hypot(x, z) < FIELD.room ? [...list, ...this.crates] : list;
  }

  /** Distance from a point to the wall of a prop, seen from above. Below 0 it is inside. */
  gap(o: Prop, x: number, z: number) {
    const dx = x - o.x, dz = z - o.z, a = Math.abs(o.c * dx - o.s * dz) - o.half[0], b = Math.abs(o.s * dx + o.c * dz) - o.half[1];
    return (a > 0 && b > 0 ? Math.hypot(a, b) : Math.max(a, b)) - o.round;
  }

  /** Pushes a round thing out of whatever it stands in, and back from the edge of the map. Returns the prop it touched. */
  collide(p: THREE.Vector3, r: number, small = false): Prop | null {
    let hit: Prop | null = null;
    for (const o of this.near(p.x, p.z, small)) {
      if (o.falling >= 0 || p.y > o.top - 0.6) continue;
      const over = r - this.gap(o, p.x, p.z);
      if (over <= 0) continue;
      // Out through the nearest wall, or away from the corner.
      const dx = p.x - o.x, dz = p.z - o.z, u = o.c * dx - o.s * dz, v = o.s * dx + o.c * dz, a = Math.abs(u) - o.half[0], b = Math.abs(v) - o.half[1];
      let nu = Math.sign(u) || 1, nv = Math.sign(v) || 1;
      if (a > 0 && b > 0) { const l = Math.hypot(a, b); nu *= a / l; nv *= b / l; } else if (a > b) nv = 0; else nu = 0;
      p.x += (o.c * nu + o.s * nv) * over; p.z += (o.c * nv - o.s * nu) * over;
      hit = o;
    }
    const d = Math.hypot(p.x, p.z), most = this.layout.radius;
    if (d > most) { p.x *= most / d; p.z *= most / d; }
    return hit;
  }

  /** The prop around a point, if there is one. */
  solidAt(p: THREE.Vector3, r = 0, small = false): Prop | null {
    for (const o of this.near(p.x, p.z, small)) if (o.falling < 0 && p.y < o.top && this.gap(o, p.x, p.z) < r) return o;
    return null;
  }

  damage(o: Prop, amount: number, from: THREE.Vector3) {
    if (o.falling >= 0 || o.hp === Infinity) return;
    if (this.report) { this.report(o, amount, from); return; }
    if ((o.hp -= amount) <= 0) this.topple(o, o.x - from.x, o.z - from.z);
  }

  /** Brings a prop down, away from what hit it. */
  topple(o: Prop, x: number, z: number) {
    if (o.falling >= 0) return;
    o.falling = 0;
    this.changes++;
    o.tilt.set(x, 0, z).normalize();
    if (o.part) {
      // The house leaves its quarter and falls by itself. What stays is rubble.
      const { mesh, from, count } = o.part, g = new THREE.BufferGeometry();
      for (const [name, a] of Object.entries(mesh.geometry.attributes)) g.setAttribute(name, new THREE.BufferAttribute((a.array as Float32Array).slice(from * a.itemSize, (from + count) * a.itemSize), a.itemSize));
      g.computeBoundingSphere();
      o.mesh = new THREE.Mesh(g, mesh.material);
      o.mesh.userData.inst = { index: 252, row: ROW.town };
      Object.assign(o.mesh, { matrixAutoUpdate: false, matrixWorldAutoUpdate: false, frustumCulled: false });
      this.object.add(o.mesh);
      this.bury(o);
    }
    this.onCollapse(o);
  }

  private bury(o: Prop) {
    if (!o.part) return;
    const { mesh, from, count, plot } = o.part, m = new Mason(), { geometry: { attributes: to } } = mesh;
    rubble(m, plot, count);
    for (const [name, list, size] of [['position', m.pos, 3], ['normal', m.nor, 3], ['uv', m.uv, 2], ['aDat', m.dat, 4]] as const) {
      const a = to[name] as THREE.BufferAttribute, all = a.array as Float32Array;
      all.fill(name === 'position' ? -50 : 0, from * size, (from + count) * size);
      all.set(list, from * size);
      a.needsUpdate = true;
    }
    o.part = null;
  }

  /** For somebody who comes later: what already lies there, without the noise. */
  flatten(list: readonly number[]) { for (const n of list) { const o = this.props[n]; if (o && o.falling < 0) { o.falling = 9; this.changes++; if (o.mesh) o.mesh.visible = false; this.bury(o); } } }

  /** Everything within a blast takes damage. */
  blast(at: THREE.Vector3, r: number, amount: number) {
    for (const o of this.props) if (o.r && o.falling < 0 && at.y < o.top + r && Math.abs(o.x - at.x) < r + 60 && this.gap(o, at.x, at.z) < r) this.damage(o, amount, at);
  }

  update(dt: number) {
    for (const o of this.props) if (o.mesh?.visible && o.falling >= 0) {
      o.falling += dt;
      const h = o.top - o.base, long = 1.5 + h * 0.03, k = Math.min(1, o.falling / long), axis = new THREE.Vector3(o.tilt.z, 0, -o.tilt.x);
      const sink = new THREE.Matrix4().makeTranslation(0, -h * 1.1 * k * k, 0), turn = new THREE.Matrix4().makeRotationAxis(axis, k * k * 0.42);
      const home = new THREE.Vector3(o.x, o.base, o.z), to = new THREE.Matrix4().makeTranslation(home), back = new THREE.Matrix4().makeTranslation(home.clone().negate());
      o.mesh.matrixWorld.copy(sink).multiply(to).multiply(turn).multiply(back).multiply(o.own);
      if (k >= 1) { o.mesh.visible = false; this.object.remove(o.mesh); o.mesh.geometry.dispose(); }
    }
  }

  /** Marches along a ray until it meets the ground or a prop. Returns the distance, or `far`. The first steps are `fine` metres long. */
  cast(from: THREE.Vector3, dir: THREE.Vector3, far: number, fine = 1.5) {
    const p = new THREE.Vector3(), least = Math.min(1.2, fine);
    let step = fine;
    for (let t = fine < 1 ? fine : 2; t < far; t += step) {
      p.copy(from).addScaledVector(dir, t);
      const gap = p.y - this.surface(p.x, p.z);
      if (gap < 0 || this.solidAt(p, 0, fine < 1)) return t - step * 0.5;
      step = Math.max(least, Math.min(p.y > 95 ? 9 : 4, gap * 0.35, fine < 1 ? fine + t * 0.2 : 9));
      if (p.y > 130 && dir.y > 0) return far;
    }
    return far;
  }

  private clear() {
    // No two cities have the same houses, so nothing of the old one is worth keeping.
    for (const { mesh } of this.props) if (mesh) { this.object.remove(mesh); mesh.geometry.dispose(); }
    for (const mesh of this.scape) { this.object.remove(mesh); mesh.geometry.dispose(); }
    this.registry = new PartRegistry();
    for (const p of [...Object.values(wild), ...Object.values(landmarks)] as PartDef[]) this.registry.add(p);
    this.scape = [];
    this.props = [];
    this.squares.clear();
  }
}

function shape(pos: number[], nor: number[], uv: number[], dat: number[]) {
  const g = new THREE.BufferGeometry();
  for (const [name, data, size] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['aDat', dat, 4]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(data, size));
  return g;
}
