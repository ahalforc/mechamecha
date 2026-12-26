import * as THREE from 'three';
import { PartRegistry, SLOTS, seeded, type ParamValue, type PartDef } from '#engine';
import type { Craft } from '../roster.ts';
import * as props from '../scenery/props.ts';
import { noise2D } from './noise.ts';
import { ROW, type View } from './view.ts';

export interface Prop {
  mesh: THREE.Mesh;
  x: number;
  z: number;
  /** Solid cylinder. Radius 0 can be walked through. */
  r: number;
  top: number;
  hp: number;
  /** Seconds since it started to fall. */
  falling: number;
  tilt: THREE.Vector3;
  base: THREE.Matrix4;
}

/** How a place is laid out for each craft. A ship sees the same land from further away, so everything on it is smaller and there is more of it. */
export interface Layout { radius: number; cell: number; relief: number; feature: number; scale: number; towns: number; fog: readonly [number, number]; pad: number }
export const LAYOUT: Record<Craft, Layout> = {
  mecha: { radius: 135, cell: 3.4, relief: 3.4, feature: 34, scale: 1, towns: 7, fog: [55, 235], pad: 1 },
  dreadnought: { radius: 250, cell: 6, relief: 9, feature: 62, scale: 0.42, towns: 15, fog: [120, 420], pad: 1.7 },
};

const { tower, rock, pylon, ribs, crystal, pad } = props;

export class World {
  readonly object = new THREE.Group();
  readonly registry = new PartRegistry();
  layout: Layout = LAYOUT.mecha;
  props: Prop[] = [];
  private ground: THREE.Mesh | null = null;
  private noise = noise2D('land');
  /** Props by square of the map, so that a shot does not have to ask each of them. */
  private squares = new Map<number, Prop[]>();
  /** Called when something comes down. */
  onCollapse: (p: Prop) => void = () => {};

  constructor(private view: View) {
    for (const p of Object.values(props) as PartDef[]) this.registry.add(p);
    this.object.matrixAutoUpdate = false;
    view.scene.add(this.object);
  }

  /** Height of the land. */
  height(x: number, z: number) {
    const { radius, relief, feature } = this.layout, n = this.noise, r = Math.hypot(x, z);
    const roll = (n(x / feature + 40, z / feature + 9) - 0.5) * 2 + (n(x / (feature * 0.36), z / (feature * 0.36)) - 0.5) * 0.5;
    const rim = Math.max(0, r - radius * 0.94) / (radius * 0.3), wall = Math.min(1, rim) ** 1.5 * (0.45 + 0.85 * n(x / (feature * 0.55) + 7, z / (feature * 0.55))) * radius * 0.42;
    return roll * relief * Math.min(1, Math.max(0, (r - 16 * this.layout.pad) / 30)) + wall;
  }

  build(craft: Craft, seed: string) {
    this.clear();
    this.layout = LAYOUT[craft];
    this.noise = noise2D(seed);
    const { radius, scale, towns } = this.layout, rng = seeded(`${seed}props`), span = (a: number, b: number) => a + (b - a) * rng();
    this.view.setFog(...this.layout.fog);
    this.ground = this.makeGround();
    this.object.add(this.ground);
    this.put(pad, {}, 0, 0, 0, this.layout.pad, 0);

    const free = (x: number, z: number, gap: number) => Math.hypot(x, z) > 24 * this.layout.pad + gap && this.props.every((p) => Math.hypot(p.x - x, p.z - z) > (p.r + gap));
    /** Tries a few places before it gives up. */
    const scatter = (n: number, gap: number, where: () => readonly [number, number], place: (x: number, z: number) => void) => {
      for (let i = 0; i < n; i++) for (let t = 0; t < 8; t++) { const [x, z] = where(); if (free(x, z, gap)) { place(x, z); break; } }
    };
    const anywhere = () => { const a = rng() * Math.PI * 2, r = Math.sqrt(rng()) * radius * 0.95; return [Math.sin(a) * r, Math.cos(a) * r] as const; };

    for (let t = 0; t < towns; t++) {
      const a = (t / towns) * Math.PI * 2 + span(-0.3, 0.3), d = radius * span(0.4, 0.84), cx = Math.sin(a) * d, cz = Math.cos(a) * d, dense = Math.round(span(5, 9)), turn = span(0, 90);
      scatter(dense, 4 * scale, () => [cx + span(-22, 22) * Math.sqrt(scale), cz + span(-22, 22) * Math.sqrt(scale)], (x, z) => {
        const h = span(9, 34) * (rng() < 0.2 ? 1.15 : 0.8), w = span(4, 7.5);
        this.put(tower, { height: h, width: w, ruin: rng(), crown: ['torn', 'torn', 'plant', 'step'][Math.floor(rng() * 4)]! }, x, z, turn + (rng() < 0.2 ? span(-20, 20) : 0), scale, w * 0.68, 260 + h * 14);
      });
    }
    const wild = craft === 'mecha' ? 1 : 2.2;
    scatter(26 * wild, 3 * scale, anywhere, (x, z) => { const h = span(3, 17), w = h * span(0.4, 0.75); this.put(rock, { height: h, width: Math.max(2, w), lean: rng() }, x, z, span(0, 360), scale, Math.max(2, w) * 0.55, 900); });
    scatter(7 * wild, 4 * scale, anywhere, (x, z) => this.put(pylon, { height: span(14, 28) }, x, z, span(0, 360), scale, 1.9, 180));
    scatter(5 * wild, 5 * scale, anywhere, (x, z) => this.put(ribs, { size: span(5, 11), pairs: Math.round(span(4, 7)) }, x, z, span(0, 360), scale, 0));
    scatter(12 * wild, 3 * scale, anywhere, (x, z) => { const s = span(2, 6); this.put(crystal, { size: s, count: Math.round(span(4, 8)) }, x, z, span(0, 360), scale, s * 0.3, 90); });

    for (const p of this.props) if (p.r) for (let i = Math.floor((p.x - p.r) / 16); i <= Math.floor((p.x + p.r) / 16); i++) for (let j = Math.floor((p.z - p.r) / 16); j <= Math.floor((p.z + p.r) / 16); j++) {
      const key = i * 4096 + j, list = this.squares.get(key);
      if (list) list.push(p); else this.squares.set(key, [p]);
    }
  }

  private put(part: PartDef, params: Record<string, ParamValue>, x: number, z: number, turn: number, scale: number, r: number, hp = Infinity) {
    const t = this.registry.template(part.id, params), g = t.bones[0]!.geometry!, mesh = new THREE.Mesh(g, this.view.shared.hull);
    mesh.userData.inst = { index: 251, row: ROW.ground, wild: true };
    const base = new THREE.Matrix4().compose(new THREE.Vector3(x, this.height(x, z) - 0.15, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (turn * Math.PI) / 180), new THREE.Vector3(scale, scale, scale));
    Object.assign(mesh, { matrixAutoUpdate: false, matrixWorldAutoUpdate: false });
    mesh.matrixWorld.copy(base);
    this.object.add(mesh);
    this.props.push({ mesh, x, z, r: r * scale, top: base.elements[13]! + g.boundingBox!.max.y * scale, hp, falling: -1, tilt: new THREE.Vector3(), base });
  }

  /** Land as flat triangles, coloured by slope and by patches of sand. */
  private makeGround() {
    const { radius, cell } = this.layout, half = Math.ceil((radius * 1.62) / cell), n = this.noise, pos: number[] = [], nor: number[] = [], uv: number[] = [], dat: number[] = [];
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), e = new THREE.Vector3(), f = new THREE.Vector3();
    const jitter = (i: number, j: number, k: number) => (n(i * 7.31 + k * 50, j * 5.77 + k * 20) - 0.5) * cell * 0.6;
    const corner = (i: number, j: number, v: THREE.Vector3) => { const x = i * cell + jitter(i, j, 1), z = j * cell + jitter(i, j, 2); return v.set(x, this.height(x, z), z); };
    const [rockSlot, groundSlot, sandSlot] = [SLOTS.indexOf('secondary'), SLOTS.indexOf('primary'), SLOTS.indexOf('tertiary')];
    const tri = (p: THREE.Vector3, r: THREE.Vector3, s: THREE.Vector3) => {
      f.subVectors(s, p).cross(e.subVectors(r, p)).normalize();
      const x = (p.x + r.x + s.x) / 3, z = (p.z + r.z + s.z) / 3, patch = n(x / (cell * 7) + 90, z / (cell * 7));
      const slot = f.y < 0.86 ? rockSlot : patch > 0.66 ? sandSlot : patch < 0.24 ? rockSlot : groundSlot, bias = (n(x * 1.7, z * 1.7) - 0.5) * 0.9 - 0.5;
      for (const v of [p, s, r]) { pos.push(v.x, v.y, v.z); nor.push(f.x, f.y, f.z); uv.push(v.x, v.z); dat.push(slot, bias, 0, -1); }
    };
    for (let i = -half; i < half; i++) for (let j = -half; j < half; j++) {
      if (Math.hypot(i, j) > half) continue;
      const p = corner(i, j, a.clone()), q = corner(i + 1, j, b.clone()), r = corner(i + 1, j + 1, c.clone()), s = corner(i, j + 1, new THREE.Vector3());
      if ((i + j) & 1) { tri(p, q, r); tri(p, r, s); } else { tri(p, q, s); tri(q, r, s); }
    }
    const g = new THREE.BufferGeometry();
    for (const [name, data, size] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['aDat', dat, 4]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(data, size));
    const mesh = new THREE.Mesh(g, this.view.shared.hull);
    Object.assign(mesh, { matrixAutoUpdate: false, matrixWorldAutoUpdate: false, frustumCulled: false });
    mesh.userData.inst = { index: 250, row: ROW.ground, wild: true };
    return mesh;
  }

  near(x: number, z: number): readonly Prop[] { return this.squares.get(Math.floor(x / 16) * 4096 + Math.floor(z / 16)) ?? []; }

  /** Pushes a round thing out of whatever it stands in, and back from the edge of the map. Returns the prop it touched. */
  collide(p: THREE.Vector3, r: number): Prop | null {
    let hit: Prop | null = null;
    for (const o of this.near(p.x, p.z)) {
      if (o.falling >= 0 || p.y > o.top - 0.6) continue;
      const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz), gap = o.r + r;
      if (d < gap && d > 1e-3) { p.x = o.x + (dx / d) * gap; p.z = o.z + (dz / d) * gap; hit = o; }
    }
    const d = Math.hypot(p.x, p.z), most = this.layout.radius;
    if (d > most) { p.x *= most / d; p.z *= most / d; }
    return hit;
  }

  /** The prop around a point, if there is one. */
  solidAt(p: THREE.Vector3, r = 0): Prop | null {
    for (const o of this.near(p.x, p.z)) if (o.falling < 0 && p.y < o.top && Math.hypot(p.x - o.x, p.z - o.z) < o.r + r) return o;
    return null;
  }

  damage(o: Prop, amount: number, from: THREE.Vector3) {
    if (o.falling >= 0 || (o.hp -= amount) > 0) return;
    o.falling = 0;
    o.tilt.set(o.x - from.x, 0, o.z - from.z).normalize();
    this.onCollapse(o);
  }

  /** Everything within a blast takes damage. */
  blast(at: THREE.Vector3, r: number, amount: number) {
    for (const o of this.props) if (o.r && o.falling < 0 && at.y < o.top + r && Math.hypot(o.x - at.x, o.z - at.z) < o.r + r) this.damage(o, amount, at);
  }

  update(dt: number) {
    for (const o of this.props) if (o.falling >= 0 && o.mesh.visible) {
      o.falling += dt;
      const k = Math.min(1, o.falling / 2.4), axis = new THREE.Vector3(o.tilt.z, 0, -o.tilt.x), h = o.top - o.base.elements[13]!;
      const sink = new THREE.Matrix4().makeTranslation(0, -h * 1.1 * k * k, 0), turn = new THREE.Matrix4().makeRotationAxis(axis, k * k * 0.42);
      const home = new THREE.Vector3().setFromMatrixPosition(o.base), to = new THREE.Matrix4().makeTranslation(home), back = new THREE.Matrix4().makeTranslation(home.clone().negate());
      o.mesh.matrixWorld.copy(sink).multiply(to).multiply(turn).multiply(back).multiply(o.base);
      if (k >= 1) o.mesh.visible = false;
    }
  }

  /** Marches along a ray until it meets the ground or a prop. Returns the distance, or `far`. */
  cast(from: THREE.Vector3, dir: THREE.Vector3, far: number) {
    const p = new THREE.Vector3();
    let step = 1.5;
    for (let t = 2; t < far; t += step) {
      p.copy(from).addScaledVector(dir, t);
      const gap = p.y - this.height(p.x, p.z);
      if (gap < 0 || this.solidAt(p)) return t - step * 0.5;
      step = Math.max(1.2, Math.min(9, gap * 0.35));
      if (p.y > 90 && dir.y > 0) return far;
    }
    return far;
  }

  private clear() {
    for (const p of this.props) this.object.remove(p.mesh);
    if (this.ground) { this.object.remove(this.ground); this.ground.geometry.dispose(); }
    this.props = [];
    this.squares.clear();
  }
}
