import * as THREE from 'three';
import { registerFx, type FxHost } from '#engine';

/**
 * Keeps escort craft clear of the ship they fly with. The part itself is modelled as a tight formation. Mounted on a
 * hull, each craft goes to its station and follows the real outline of the ship there, measured from its armour.
 */

type Instance = FxHost['mount']['inst'];

/** Angular steps of an outline, 2.5 degrees each. */
const N = 144, STEP = (Math.PI * 2) / N, RAD = Math.PI / 180;
/** Slider value at which craft fly as close as `gap` allows. */
const CLOSE = 7.5;

/** A few surface points per mesh, enough to find outlines. Meshes are shared and cached, so this runs once for each. */
const samples = new WeakMap<THREE.BufferGeometry, Float32Array>();
function sample(g: THREE.BufferGeometry): Float32Array {
  const old = samples.get(g);
  if (old) return old;
  const p = g.getAttribute('position').array, ix = g.index?.array, n = ix ? ix.length : p.length / 3, seen = new Set<number>(), out: number[] = [];
  const at = (t: number) => (ix ? ix[t]! : t) * 3;
  for (let t = 0; t + 2 < n; t += 3) {
    const a = at(t), b = at(t + 1), c = at(t + 2);
    const ux = p[b]! - p[a]!, uy = p[b + 1]! - p[a + 1]!, uz = p[b + 2]! - p[a + 2]!, vx = p[c]! - p[a]!, vy = p[c + 1]! - p[a + 1]!, vz = p[c + 2]! - p[a + 2]!;
    const m = Math.min(40, Math.ceil(Math.max(Math.hypot(ux, uy, uz), Math.hypot(vx, vy, vz), Math.hypot(ux - vx, uy - vy, uz - vz)) / 0.5));
    for (let i = 0; i <= m; i++) for (let j = 0; j <= m - i; j++) {
      const x = p[a]! + (ux * i + vx * j) / m, y = p[a + 1]! + (uy * i + vy * j) / m, z = p[a + 2]! + (uz * i + vz * j) / m;
      const key = ((Math.round(x / 0.35) + 512) * 1024 + Math.round(y / 0.35) + 512) * 1024 + Math.round(z / 0.35) + 512;
      if (!seen.has(key)) { seen.add(key); out.push(x, y, z); }
    }
  }
  const pts = new Float32Array(out);
  samples.set(g, pts);
  return pts;
}

const hullOf = (i: Instance): Instance => (i.parent ? hullOf(i.parent) : i);

/** Surface points of the whole ship in the frame of the escort part, shared by its craft. */
interface Field { at: number; pts: number[] }
const fields = new WeakMap<Instance, Field>();
function survey(inst: Instance, deploy: number): Field {
  const old = fields.get(inst);
  if (old && Math.abs(old.at - deploy) < 0.05) return old;
  const pts: number[] = [], home = inst.object.matrixWorld.clone().invert(), m = new THREE.Matrix4();
  const visit = (i: Instance) => {
    if (i.def.kind === 'escort') return;
    for (const { mesh } of i.bones) if (mesh) {
      const s = sample(mesh.geometry), e = m.multiplyMatrices(home, mesh.matrixWorld).elements;
      for (let k = 0; k < s.length; k += 3) {
        const x = s[k]!, y = s[k + 1]!, z = s[k + 2]!;
        pts.push(e[0]! * x + e[4]! * y + e[8]! * z + e[12]!, e[1]! * x + e[5]! * y + e[9]! * z + e[13]!, e[2]! * x + e[6]! * y + e[10]! * z + e[14]!);
      }
    }
    i.children.forEach(visit);
  };
  visit(hullOf(inst));
  const f = { at: deploy, pts };
  fields.set(inst, f);
  return f;
}

/** Distance from the keel line, for every angle, at which a ball of radius `gap` just clears the ship around `z`. */
function outline({ pts }: Field, z: number, half: number, gap: number): number[] {
  const far = new Array<number>(N).fill(0);
  for (let i = 0; i < pts.length; i += 3) if (Math.abs(pts[i + 2]! - z) < half) {
    const x = pts[i]!, y = pts[i + 1]!, k = (Math.round(Math.atan2(-x, y) / STEP) + N) % N;
    far[k] = Math.max(far[k]!, Math.hypot(x, y));
  }
  const need = far.map((_, a) => {
    let r = gap + 1.6;
    for (let k = 0; k < N; k++) if (far[k]) {
      const d = (k - a) * STEP, off = far[k]! * Math.sin(d);
      if (Math.cos(d) > 0 && Math.abs(off) < gap) r = Math.max(r, far[k]! * Math.cos(d) + Math.sqrt(gap * gap - off * off));
    }
    return r;
  });
  // Widen every peak, then average it, so the path swells ahead of an obstacle and never cuts one.
  const w = 7, around = (v: number[], i: number) => Array.from({ length: w * 2 + 1 }, (_, k) => v[(i + k - w + N) % N]!);
  const wide = need.map((_, i) => Math.max(...around(need, i)));
  return wide.map((_, i) => around(wide, i).reduce((x, y) => x + y) / (w * 2 + 1));
}

/** Last flown distance of every craft of a unit, so edits to the ship do not make its escort jump. */
const logs = new WeakMap<THREE.Object3D, Map<string, number>>();

registerFx('station', (h) => {
  const { inst } = h.mount, d = h.def as unknown as { id: string; r: number; z: number; phase: number; gap: number; half: number };
  const joint = (s: string) => inst.joints.find((j) => j.def.channel === d.id + s);
  const orbit = joint('orbit')!, range = joint('range')!, level = joint('level'), key = `${inst.def.id}:${d.id}`;
  const object = new THREE.Object3D();
  if (!inst.parent) return { object, update: () => { orbit.spin = 0; if (level) level.spin = 0; } };
  const unit = hullOf(inst).object.parent!, flown = logs.get(unit) ?? new Map<string, number>();
  logs.set(unit, flown);
  let r = flown.get(key) ?? d.r, path: number[] | null = null, age = 0, seen = -1;
  const place = () => { range.bone.rest = new THREE.Matrix4().makeTranslation(0, r, 0); };
  orbit.bone.rest = new THREE.Matrix4().makeRotationZ(d.phase * RAD).setPosition(0, 0, d.z);
  if (level) level.bone.rest = new THREE.Matrix4().makeRotationZ(-d.phase * RAD);
  place();
  return {
    object,
    update(f) {
      // A new ship is measured at once, and so is a still picture. A slider drag has to end first.
      const fresh = !path && (!flown.has(key) || f.dt === 0);
      age += f.dt;
      if (fresh || (!path && age > 0.2) || (path && Math.abs(f.deploy - seen) > 0.15 && age > 0.1)) { path = outline(survey(inst, f.deploy), d.z, d.half, d.gap); seen = f.deploy; age = 0; }
      if (!path) return;
      const a = ((((d.phase + orbit.value + orbit.spin) * RAD) / STEP) % N + N) % N, i = Math.floor(a), k = a - i;
      const want = path[i]! * (1 - k) + path[(i + 1) % N]! * k + Math.max(0, d.r - CLOSE), last = r;
      r = fresh ? want : r + (want - r) * Math.min(1, f.dt * (want > r ? 6 : 2.5));
      flown.set(key, r);
      place();
      if (!fresh) return;
      // Joints are already solved for this frame, so carry the craft over by hand.
      const e = orbit.bone.object.matrixWorld.elements, by = r - last;
      range.bone.object.traverse((o) => { for (const n of [0, 1, 2]) o.matrixWorld.elements[12 + n]! += e[4 + n]! * by; });
    },
  };
});
