import * as THREE from 'three';
import { PartBuilder, type PartTemplate } from '../model/builder.ts';
import type { PartDef, ParamSchema, ParamValue } from './types.ts';

/** Fills in defaults and clamps, so stale or hand-edited blueprints always build. */
export function resolveParams(schema: ParamSchema | undefined, given: Record<string, ParamValue> = {}) {
  const out: Record<string, ParamValue> = {};
  for (const [key, def] of Object.entries(schema ?? {})) {
    const v = given[key];
    // On the slider's own grid, so a build never sees four and a half fingers.
    if (def.type === 'range') out[key] = typeof v === 'number' && Number.isFinite(v) ? Math.min(def.max, Math.max(def.min, Number((def.min + Math.round((v - def.min) / def.step) * def.step).toFixed(6)))) : def.default;
    else if (def.type === 'toggle') out[key] = typeof v === 'boolean' ? v : def.default;
    else out[key] = typeof v === 'string' && def.options.includes(v) ? v : def.default;
  }
  return out;
}

/** Words for what a part does when FIRE is held. */
const VERBS: Record<string, string> = { bolt: 'gun', shell: 'gun', beam: 'beam', homing: 'homing', missile: 'missile', pulse: 'pulse', slash: 'melee' };

const isPart = (x: unknown): x is PartDef =>
  !!x && typeof x === 'object' && typeof (x as PartDef).id === 'string' && typeof (x as PartDef).build === 'function';

/** Every known part, plus a cache of built geometry. */
export class PartRegistry {
  private parts = new Map<string, PartDef>();
  private cache = new Map<string, PartTemplate>();
  private weight = 0;
  private duties = new Map<string, readonly string[]>();
  /** Built geometry kept around, in triangles. About 200 MB at worst; a slider drag on a big hull would otherwise hoard gigabytes. */
  private readonly budget = 1_500_000;
  /** Mistakes in part files that do not stop the app, such as duplicate ids. The editor shows them and the tests fail on them. */
  readonly problems: string[] = [];
  /** Throw when a part fails to build. Off, it shows up as a striped crate and is reported in `problems`. Tests turn this on. */
  strict = false;

  /** Registers everything exported from a set of modules, e.g. `import.meta.glob(..., { eager: true })`. */
  static fromModules(modules: Record<string, unknown>): PartRegistry {
    const r = new PartRegistry();
    for (const file of Object.keys(modules).sort()) {
      const parts = Object.values(modules[file] as object).flat().filter(isPart);
      for (const p of parts) r.add(p, file);
      if (!parts.length && !/\/_[^/]*$/.test(file)) r.problems.push(`${file} exports no part. Is "export" missing? Start the name of a helper file with _.`);
    }
    return r;
  }

  add(def: PartDef, source = 'code') {
    const taken = this.parts.get(def.id);
    if (!taken) this.parts.set(def.id, def);
    else if (taken !== def) this.problems.push(`Two parts are called "${def.id}". Skipped the one in ${source}.`);
  }

  get(id: string) { return this.parts.get(id); }
  all() { return [...this.parts.values()]; }
  kinds() { return [...new Set(this.all().map((p) => p.kind))]; }

  /** Parts that fit a socket, in registration order. */
  fitting(accepts: readonly string[]) {
    return this.all().filter((p) => accepts.includes(p.kind));
  }

  /** What a part does, read from its muzzles and shields: gun, beam, homing, missile, pulse, melee, shield. */
  does(id: string): readonly string[] {
    let d = this.duties.get(id);
    if (!d) {
      const fx = this.template(id).fx.map((f) => (f.def.kind === 'shield' ? 'shield' : f.def.kind === 'muzzle' ? VERBS[String(f.def.shot)] : undefined));
      this.duties.set(id, (d = [...new Set(fx.filter((x) => x !== undefined))]));
    }
    return d;
  }

  /** Builds a part, or returns the cached build for the same parameters. */
  template(id: string, params?: Record<string, ParamValue>): PartTemplate {
    const def = this.parts.get(id);
    if (!def) throw new Error(`Unknown part "${id}"`);
    const values = resolveParams(def.params, params);
    const key = `${id}|${JSON.stringify(values)}`;
    const hit = this.cache.get(key);
    if (hit) {
      this.cache.delete(key);
      this.cache.set(key, hit);
      return hit;
    }
    let t: PartTemplate;
    try {
      const b = new PartBuilder(id);
      def.build(b, values as never);
      t = b.finish();
      if (t.bones.some((x) => x.geometry?.getAttribute('position').array.some((v) => !Number.isFinite(v)))) throw new Error('some coordinates are not numbers');
    } catch (e) {
      const text = `Part "${id}" failed to build with ${JSON.stringify(values)}: ${(e as Error).message}`;
      if (this.strict) throw new Error(text, { cause: e });
      console.error(text, e);
      if (!this.problems.some((p) => p.startsWith(`Part "${id}" failed`))) this.problems.push(text);
      t = crate(id);
    }
    this.cache.set(key, t);
    this.weight += t.triangles;
    // Oldest first. Every edit looks up the whole unit again, so what is on screen is always newest.
    for (const [oldKey, old] of this.cache) {
      if (this.weight <= this.budget || old === t) break;
      this.cache.delete(oldKey);
      this.weight -= old.triangles;
      for (const bone of old.bones) bone.geometry?.dispose();
    }
    return t;
  }
}

/** Stands in for a part that failed to build, so the rest of the unit still loads. */
function crate(id: string) {
  const b = new PartBuilder(id);
  b.box([0.8, 0.8, 0.8], { mat: 'hazard', bevel: 0.08 });
  for (const x of [-0.25, 0.25]) b.box([0.16, 0.86, 0.86], { at: [x, 0, 0], mat: 'dark' });
  return b.finish();
}

const boxes = new WeakMap<PartTemplate, THREE.Box3>();
/** Bounding box of a part at rest, in its own space. */
export function restBox(t: PartTemplate): THREE.Box3 {
  let box = boxes.get(t);
  if (!box) {
    box = new THREE.Box3();
    const world: THREE.Matrix4[] = [];
    for (const b of t.bones) {
      const m = b.parent < 0 ? new THREE.Matrix4() : world[b.parent]!.clone();
      m.multiply(b.matrix);
      if (b.joint) {
        const axis = new THREE.Vector3(...b.joint.axis);
        m.multiply(b.joint.slide ? new THREE.Matrix4().makeTranslation(axis.multiplyScalar(b.joint.rest)) : new THREE.Matrix4().makeRotationAxis(axis.normalize(), (b.joint.rest * Math.PI) / 180));
      }
      world.push(m);
      if (b.geometry) box.union(b.geometry.boundingBox!.clone().applyMatrix4(m));
    }
    boxes.set(t, box);
  }
  return box;
}
