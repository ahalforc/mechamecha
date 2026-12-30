import * as THREE from 'three';
import type { JointDef, SocketDef, SocketDefault } from '../assembly/types.ts';
import { MeshSink, type Solid, type V2, type V3 } from './mesh.ts';
import * as S from './solids.ts';
import { slotIndex, type Slot } from './slots.ts';

/* ------------------------------------ options ----------------------------------- */

export interface Placement {
  at?: V3;
  /** Euler degrees, applied X then Y then Z. */
  rot?: V3;
  scale?: number | V3;
}

export interface Style {
  mat?: Slot;
  /** Shift up (+) or down (-) the colour ramp, in steps. Use small values like 0.5. */
  bias?: number;
  /** 0..1 glowing circuit traces on this surface. */
  circuit?: number;
  /** Panel-line density. 1 = default, 2 = twice as fine, 0 = none. */
  panel?: number;
  /** Edges sharper than this stay hard. 0 = fully faceted, 180 = fully smooth. */
  crease?: number;
}

export type Opt = Placement & Style;

export type JointOpt = Placement & Partial<Omit<JointDef, 'channel' | 'axis' | 'slide'>> & {
  /** Hinge axis (degrees)... */
  axis?: S.Axis | V3;
  /** ...or slide axis (units). */
  slide?: S.Axis | V3;
};

export type SocketOpt = Placement & {
  accepts: string | readonly string[];
  label?: string;
  default?: SocketDefault;
  pair?: string;
  group?: string;
  handed?: boolean;
  trails?: boolean;
  room?: readonly [number, number, number];
  optional?: boolean;
};

/* ------------------------------------ template ---------------------------------- */

export const SHOTS = ['beam', 'bolt', 'shell', 'missile', 'homing', 'pulse', 'slash'] as const;
export type ShotKind = (typeof SHOTS)[number];

export interface FxDef { kind: string; [param: string]: unknown }

export interface BoneTemplate {
  name: string;
  parent: number;
  matrix: THREE.Matrix4;
  joint?: JointDef;
  geometry: THREE.BufferGeometry | null;
}

/** Everything a part build produces. Immutable, cached and shared between instances. */
export interface PartTemplate {
  bones: BoneTemplate[];
  sockets: { def: SocketDef; bone: number; matrix: THREE.Matrix4 }[];
  fx: { def: FxDef; bone: number; matrix: THREE.Matrix4 }[];
  triangles: number;
  /** Kinds of decal the part carries. */
  marks: ReadonlySet<Decal>;
}

/* ------------------------------------- helpers ---------------------------------- */

const RAD = Math.PI / 180;

export function placementMatrix(p: Placement): THREE.Matrix4 {
  const s = p.scale ?? 1;
  const sc = typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s);
  const r = p.rot ?? [0, 0, 0];
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0] * RAD, r[1] * RAD, r[2] * RAD, 'ZYX'));
  return new THREE.Matrix4().compose(new THREE.Vector3(...(p.at ?? [0, 0, 0])), q, sc);
}

const axisVec = (a: S.Axis | V3 | undefined): V3 =>
  a === undefined || a === 'x' ? [1, 0, 0] : a === 'y' ? [0, 1, 0] : a === 'z' ? [0, 0, 1] : a;

/** Small, fast, deterministic random generator. */
export function seeded(seed: string | number): () => number {
  let h = 2166136261;
  for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Decal cells available in the atlas. `number`, `name` and `emblem` follow the blueprint. */
export const DECALS = ['number', 'name', 'emblem', 'warning', 'stripes', 'arrow', 'code', 'kanji'] as const;
export type Decal = (typeof DECALS)[number];

/* ------------------------------------- builder ---------------------------------- */

/**
 * The modelling API handed to every part's `build`.
 *
 * Space: +Y up, +Z forward, +X the unit's left. Build limbs for the +X side; the
 * assembler mirrors them for the other side.
 */
export class PartBuilder {
  /** Seeded per part, so greebles are stable between rebuilds. */
  readonly rng: () => number;

  private bones: { name: string; parent: number; matrix: THREE.Matrix4; joint?: JointDef; sink: MeshSink }[] = [
    { name: 'root', parent: -1, matrix: new THREE.Matrix4(), sink: new MeshSink() },
  ];
  private sockets: PartTemplate['sockets'] = [];
  private effects: PartTemplate['fx'] = [];
  private marks = new Set<Decal>();
  private bone = 0;
  private m = new THREE.Matrix4();
  private style: Required<Style> = { mat: 'primary', bias: 0, circuit: 0, panel: 1, crease: 32 };

  constructor(seed: string) {
    this.rng = seeded(seed);
  }

  /* ---- scoping ---- */

  /** Sets the current material slot until changed. */
  mat(slot: Slot) { this.style.mat = slot; return this; }

  /** Runs `fn` with a nested transform and/or style, then restores both. */
  group(o: Opt, fn: () => void) {
    const { m, style } = this;
    this.m = m.clone().multiply(placementMatrix(o));
    this.style = this.styled(o);
    fn();
    this.m = m;
    this.style = style;
    return this;
  }

  /** Builds `fn` twice: as written (side 'L', sx 1) and reflected across X (side 'R', sx -1). */
  mirror(fn: (side: 'L' | 'R', sx: 1 | -1) => void) {
    fn('L', 1);
    this.group({ scale: [-1, 1, 1] }, () => fn('R', -1));
    return this;
  }

  /** Repeats `fn` around an axis. */
  radial(n: number, fn: (i: number) => void, o: { axis?: S.Axis; start?: number; arc?: number } = {}) {
    const { axis = 'y', start = 0, arc = 360 } = o;
    const step = arc >= 360 ? arc / n : arc / Math.max(1, n - 1);
    for (let i = 0; i < n; i++) {
      const a = start + step * i;
      this.group({ rot: axis === 'x' ? [a, 0, 0] : axis === 'y' ? [0, a, 0] : [0, 0, a] }, () => fn(i));
    }
    return this;
  }

  /** Repeats `fn` in a line. */
  row(n: number, step: V3, fn: (i: number) => void, centered = true) {
    const off = centered ? -(n - 1) / 2 : 0;
    for (let i = 0; i < n; i++) {
      const k = i + off;
      this.group({ at: [step[0] * k, step[1] * k, step[2] * k] }, () => fn(i));
    }
    return this;
  }

  rand(min = 0, max = 1) { return min + (max - min) * this.rng(); }

  /* ---- solids ---- */

  /** Chamfered box. `taper` scales the top (+Y) face, `shift` slides it. */
  box(size: V3, o: Opt & S.BoxOpts = {}) { return this.solid(S.box(size[0], size[1], size[2], o), o); }

  /**
   * Skins a profile across stations: `[t, scaleU, scaleV, offsetU, offsetV]`.
   * axis 'y' (default): profile is (x, z). axis 'z': (x, y). axis 'x': (z, y).
   */
  loft(profile: readonly V2[], stations: readonly S.Station[], o: Opt & { axis?: S.Axis; caps?: boolean } = {}) {
    return this.solid(S.loft(profile, stations, o.axis ?? 'y', o.caps ?? true), o);
  }

  /**
   * Extruded silhouette. axis 'z' (default): points (x, y), seen from the front.
   * axis 'x': points (z, y), seen from the side. axis 'y': points (x, z), seen from above.
   */
  prism(pts: readonly V2[], depth: number, o: Opt & { bevel?: number; axis?: S.Axis; taper?: number } = {}) {
    return this.solid(S.prism(pts, depth, o.bevel ?? 0.03, o.axis ?? 'z', o.taper ?? 1), o);
  }

  /** Cylinder or cone. */
  cyl(r: number, h: number, o: Opt & { r2?: number; seg?: number; bevel?: number; axis?: S.Axis } = {}) {
    return this.solid(S.cyl(r, o.r2 ?? r, h, o.seg ?? 12, o.bevel ?? 0, o.axis ?? 'y'), o);
  }

  /** Hollow cylinder. `flare` widens the + end. */
  pipe(rOut: number, rIn: number, h: number, o: Opt & { seg?: number; axis?: S.Axis; flare?: number } = {}) {
    return this.solid(S.pipe(rOut, rIn, h, o.seg ?? 12, o.axis ?? 'y', o.flare ?? 1), o);
  }

  /** Revolves [radius, height] points. */
  lathe(profile: readonly V2[], o: Opt & { seg?: number; axis?: S.Axis; closed?: boolean } = {}) {
    return this.solid(S.lathe(profile, o.seg ?? 16, o.axis ?? 'y', o.closed ?? false), o);
  }

  sphere(r: number, o: Opt & { seg?: number; rows?: number; squash?: V3 } = {}) {
    return this.solid(S.sphere(r, o.seg ?? 14, o.rows ?? 8, o.squash), { crease: 60, ...o });
  }

  /** Ring, partial ring (`arc` degrees) or flat band (`band: [radial, axial]`). */
  torus(R: number, r: number, o: Opt & { seg?: number; tube?: number; arc?: number; start?: number; axis?: S.Axis; band?: V2 } = {}) {
    return this.solid(S.torus(R, r, o), o);
  }

  /** Cable or pipe through points. */
  tube(points: readonly V3[], r: number, o: Opt & { seg?: number; smooth?: boolean; steps?: number } = {}) {
    return this.solid(S.tube(points, r, o.seg ?? 6, o.smooth ?? true, o.steps ?? 4), { crease: 70, ...o });
  }

  /** Sharpened slab along +Y. Stations: [y, leftX, rightX, thickness]. */
  blade(stations: readonly (readonly [number, number, number, number])[], o: Opt & { ridge?: number; flat?: number } = {}) {
    return this.solid(S.blade(stations, o.ridge ?? 0.5, o.flat ?? 0.2), { crease: 12, ...o });
  }

  /** Escape hatch: any BufferGeometry, for example loaded from glTF. */
  mesh(g: THREE.BufferGeometry, o: Opt = {}) {
    const src = g.index ? g.toNonIndexed() : g;
    const pos = src.getAttribute('position'), uv = src.getAttribute('uv');
    const s: Solid = { p: Array.from(pos.array), uv: uv ? Array.from(uv.array) : [] };
    if (!uv) for (let i = 0; i < pos.count; i++) s.uv.push(pos.getX(i) + pos.getZ(i), pos.getY(i));
    return this.solid(s, o);
  }

  /** Pours a raw solid into the current bone. All the methods above end up here. */
  solid(s: Solid, o: Opt = {}) {
    const st = this.styled(o);
    const m = o.at || o.rot || o.scale !== undefined ? this.m.clone().multiply(placementMatrix(o)) : this.m;
    this.bones[this.bone]!.sink.add(
      s, m,
      { slot: slotIndex(st.mat), bias: st.bias, circuit: st.circuit, decal: st.panel === 0 ? -1 : 0 },
      st.crease, [this.rng() * 8, this.rng() * 8], st.panel,
    );
    return this;
  }

  /** Stencil a marking on a surface. Faces +Z before rotation. */
  decal(kind: Decal, size: V2, o: Opt = {}) {
    this.marks.add(kind);
    const m = this.m.clone().multiply(placementMatrix(o));
    const [w, h] = [size[0] / 2, size[1] / 2];
    const [u0, u1] = m.determinant() < 0 ? [1, 0] : [0, 1];
    const s: Solid = {
      p: [-w, -h, 0, w, -h, 0, w, h, 0, -w, -h, 0, w, h, 0, -w, h, 0],
      uv: [u0, 0, u1, 0, u1, 1, u0, 0, u1, 1, u0, 1],
    };
    this.bones[this.bone]!.sink.add(
      s, m,
      { slot: slotIndex(o.mat ?? 'white'), bias: o.bias ?? 0, circuit: 0, decal: DECALS.indexOf(kind) + 1 },
      0, [0, 0], 1,
    );
    return this;
  }

  /* ---- structure ---- */

  /** Opens a movable bone. Everything created inside `fn` moves with it. */
  joint(channel: string, o: JointOpt, fn: () => void) {
    const slide = o.slide !== undefined;
    const joint: JointDef = {
      channel,
      label: o.label ?? channel.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase()),
      axis: axisVec(slide ? o.slide : o.axis),
      slide,
      min: o.min ?? (slide ? 0 : -180),
      max: o.max ?? (slide ? 1 : 180),
      rest: o.rest ?? 0,
    };
    for (const k of ['deploy', 'aim', 'spin', 'fireSpin', 'recoil', 'sway', 'follow', 'hidden'] as const) {
      if (o[k] !== undefined) (joint as unknown as Record<string, unknown>)[k] = o[k];
    }
    const { bone, m, style } = this;
    this.bones.push({ name: channel, parent: bone, matrix: m.clone().multiply(placementMatrix(o)), joint, sink: new MeshSink() });
    this.bone = this.bones.length - 1;
    this.m = new THREE.Matrix4();
    this.style = { ...style };
    fn();
    this.bone = bone;
    this.m = m;
    this.style = style;
    return this;
  }

  /** Declares a mounting point. Children attach with their origin here, +Z forward. */
  socket(id: string, o: SocketOpt) {
    const accepts = typeof o.accepts === 'string' ? [o.accepts] : [...o.accepts];
    const pair = o.pair ?? (/\.L\b/.test(id) ? id.replace(/\.L\b/, '.R') : /\.R\b/.test(id) ? id.replace(/\.R\b/, '.L') : undefined);
    this.sockets.push({
      def: {
        id, accepts, label: o.label ?? id, default: o.default ?? null, optional: o.optional ?? true,
        ...(pair ? { pair } : {}), ...(o.group ? { group: o.group } : {}), ...(o.handed ? { handed: true } : {}), ...(o.trails ? { trails: true } : {}), ...(o.room ? { room: o.room } : {}),
      },
      bone: this.bone,
      matrix: this.m.clone().multiply(placementMatrix(o)),
    });
    return this;
  }

  /**
   * Attaches a visual effect by registered kind. Prefer the typed helpers below. With `deployed: true`
   * any effect only shows in combat mode.
   */
  fx(kind: string, params: Record<string, unknown>, o: Placement = {}) {
    if (params.color !== undefined) slotIndex(params.color as Slot); // throws on a typo, which names the part
    this.effects.push({ def: { kind, ...params }, bone: this.bone, matrix: this.m.clone().multiply(placementMatrix(o)) });
    return this;
  }

  /** Exhaust flame blowing toward -Z. */
  flame(o: Placement & { r: number; len: number; color?: Slot; always?: boolean }) {
    return this.fx('flame', { r: o.r, len: o.len, color: o.color ?? 'heat', always: o.always ?? false }, o);
  }
  /** Swirling energy ball: reactors, charged lenses. */
  orb(o: Placement & { r: number; color?: Slot; swirl?: number; deployed?: boolean }) {
    return this.fx('orb', { r: o.r, color: o.color ?? 'energy', swirl: o.swirl ?? 1, deployed: o.deployed ?? false }, o);
  }
  /** Solid bar of light along +Z with a soft halo: beam sabers, containment rods. */
  beam(o: Placement & { r: number; len: number; color?: Slot; deployed?: boolean }) {
    return this.fx('beam', { r: o.r, len: o.len, color: o.color ?? 'energy', deployed: o.deployed ?? false }, o);
  }
  /** Glowing ring in the XY plane with travelling dashes. */
  halo(o: Placement & { r: number; w?: number; color?: Slot; dashes?: number; speed?: number; deployed?: boolean }) {
    return this.fx('halo', { r: o.r, w: o.w ?? 0.05, color: o.color ?? 'glow', dashes: o.dashes ?? 0, speed: o.speed ?? 0.2, deployed: o.deployed ?? false }, o);
  }
  /** Camera-facing glint: eyes, verniers, running lights. `blink` in Hz. */
  flare(o: Placement & { r: number; color?: Slot; blink?: number; deployed?: boolean }) {
    return this.fx('flare', { r: o.r, color: o.color ?? 'glow', blink: o.blink ?? 0, deployed: o.deployed ?? false }, o);
  }
  /** Crackling electricity between two points. */
  arc(a: V3, bPoint: V3, o: { color?: Slot; amp?: number; deployed?: boolean } = {}) {
    return this.fx('arc', { a, b: bPoint, color: o.color ?? 'energy', amp: o.amp ?? 0.15, deployed: o.deployed ?? false });
  }
  /** Hex-cell force field dome opening toward +Z. */
  shield(o: Placement & { r: number; arc?: number; color?: Slot; deployed?: boolean }) {
    return this.fx('shield', { r: o.r, arc: o.arc ?? 70, color: o.color ?? 'energy', deployed: o.deployed ?? true }, o);
  }
  /** Drifting embers or motes in a radius. */
  motes(o: Placement & { r: number; n?: number; color?: Slot; rise?: number; size?: number; deployed?: boolean }) {
    return this.fx('motes', { r: o.r, n: o.n ?? 24, color: o.color ?? 'glow', rise: o.rise ?? 0.4, size: o.size ?? 1, deployed: o.deployed ?? false }, o);
  }
  /**
   * Where shots leave a weapon, along +Z. The FIRE control drives every muzzle.
   * `rate` is shots per second, `delay` staggers barrels, `size` scales the shot. In a part that unfolds
   * (any joint with `deploy`) the muzzle holds fire until it is open. FIRE unfolds everything by itself.
   *
   * `homing` is a laser that leaves along +Z and bends toward the target. `slash` is for blades: put it at the
   * guard with +Z toward the tip and `len` as the blade length. The limb swings, the blade leaves a trail and
   * throws a crescent. `style` names the moves it is used with, from the list of swings the app hands to the lab.
   */
  muzzle(o: Placement & { shot: ShotKind; rate?: number; delay?: number; size?: number; len?: number; color?: Slot; style?: string }) {
    if (!SHOTS.includes(o.shot)) throw new Error(`there is no shot "${o.shot}". Shots: ${SHOTS.join(', ')}`);
    return this.fx('muzzle', { shot: o.shot, rate: o.rate ?? 1, delay: o.delay ?? 0, size: o.size ?? 1, len: o.len ?? 1, color: o.color ?? 'energy', ...(o.style ? { style: o.style } : {}) }, o);
  }

  /* ---- finish ---- */

  finish(): PartTemplate {
    let triangles = 0;
    const bones = this.bones.map((b) => {
      triangles += b.sink.triangles;
      return {
        name: b.name, parent: b.parent, matrix: b.matrix,
        ...(b.joint ? { joint: b.joint } : {}),
        geometry: b.sink.empty ? null : b.sink.toGeometry(),
      };
    });
    return { bones, sockets: this.sockets, fx: this.effects, triangles, marks: this.marks };
  }

  private styled(o: Style): Required<Style> {
    const s = this.style;
    return {
      mat: o.mat ?? s.mat, bias: o.bias ?? s.bias, circuit: o.circuit ?? s.circuit,
      panel: o.panel ?? s.panel, crease: o.crease ?? s.crease,
    };
  }
}
