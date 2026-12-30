import {
  findNode, findSocket, mirrorPath, randomParams, randomUnit, resolve, setNode, settled, swapPart, walk, type ResolvedNode,
} from './blueprint.ts';
import type { PartRegistry } from './registry.ts';
import { seeded } from '../model/builder.ts';
import type { Blueprint, BlueprintNode, Livery, ParamValue, Pose } from './types.ts';

/** What an edit touched. `all` is a different unit, `history` is undo or redo, which can be anything. */
export type Change = 'structure' | 'params' | 'joints' | 'livery' | 'meta' | 'pose' | 'all' | 'history';

/** The editing model: current blueprint, selection, symmetry and undo. Knows nothing about the DOM. */
export class Session {
  bp: Blueprint;
  resolved: ResolvedNode;
  selected = '';
  symmetric = true;
  private past: Blueprint[] = [];
  private future: Blueprint[] = [];
  private lastKey = '';
  private lastTime = 0;
  /** A pointer button is down. */
  held = false;
  private listeners = new Set<(c: Change) => void>();

  constructor(readonly registry: PartRegistry, bp: Blueprint) {
    this.bp = bp;
    this.resolved = resolve(registry, bp.root);
  }

  on(fn: (c: Change) => void) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  get canUndo() { return this.past.length > 0; }
  get canRedo() { return this.future.length > 0; }

  /** Tell the session when a pointer button goes down or up: everything one drag does is one undo step, however slow. */
  hold(on: boolean) {
    this.held = on;
    if (!on) this.lastKey = '';
  }

  /** Applies a new blueprint. Edits sharing a `key` during one drag, or in quick succession, become one undo step. */
  commit(next: Blueprint, change: Change, key = '') {
    const resolved = resolve(this.registry, next.root); // throws before anything is stored
    const now = Date.now(), before = { bp: this.bp, resolved: this.resolved, past: [...this.past], future: this.future };
    if (!key || key !== this.lastKey || (!this.held && now - this.lastTime > 700)) {
      this.past.push(this.bp);
      if (this.past.length > 200) this.past.shift();
    }
    this.lastKey = key;
    this.lastTime = now;
    this.future = [];
    try { this.apply(next, resolved, change); } catch (e) {
      // It could not be shown, so it does not count. Put back what was there and let the caller say why.
      this.past = before.past;
      this.future = before.future;
      this.lastKey = '';
      this.apply(before.bp, before.resolved, 'all');
      throw e;
    }
  }

  private apply(next: Blueprint, resolved: ResolvedNode, change: Change) {
    this.bp = next;
    this.resolved = resolved;
    // Keep the selection on something that still exists.
    while (this.selected && !findSocket(resolved, this.selected)) this.selected = this.selected.slice(0, Math.max(0, this.selected.lastIndexOf('/')));
    for (const fn of this.listeners) fn(change);
  }

  undo() { this.travel(this.past, this.future); }
  redo() { this.travel(this.future, this.past); }
  private travel(from: Blueprint[], to: Blueprint[]) {
    const bp = from.pop();
    if (!bp) return;
    to.push(this.bp);
    this.lastKey = '';
    this.apply(bp, resolve(this.registry, bp.root), 'history');
  }

  /* ---- editing ---- */

  /** The path itself, plus its twin when symmetry is on. */
  targets(path: string): string[] {
    const twin = this.symmetric ? mirrorPath(this.resolved, path) : null;
    return twin && findSocket(this.resolved, twin) ? [path, twin] : [path];
  }

  /** Like `targets`, but leaves the twin alone when it holds something else: a gun in one hand should not cost the sword in the other. */
  private alike(path: string) {
    const id = this.partAt(path);
    return this.targets(path).filter((p) => this.partAt(p) === id);
  }

  private partAt(path: string) { return findNode(this.resolved, path)?.node.part ?? null; }

  /** The other side of a mirrored mount, when it holds something different. */
  oddTwin(path: string) {
    const twin = mirrorPath(this.resolved, path);
    return twin && findSocket(this.resolved, twin) && this.partAt(twin) !== this.partAt(path) ? twin : null;
  }

  private edit(paths: readonly string[], fn: (old: BlueprintNode | null, path: string) => BlueprintNode | null, change: Change, key = '') {
    let root = this.resolved;
    let node: BlueprintNode = root.node;
    for (const p of paths) {
      node = setNode(root, p, (old) => fn(old, p));
      root = resolve(this.registry, node);
    }
    this.commit({ ...this.bp, root: node }, change, key);
  }

  mount(path: string, part: string | null) {
    if (this.partAt(path) === part) return;
    const now = this.resolved;
    this.edit(this.alike(path), (_, p) => { const n = findNode(now, p); return part === null ? null : swapPart(n ? settled(n) : null, part); }, 'structure');
  }

  /** Copies a mount, with everything on it, to the other side. */
  mirror(path: string) {
    const twin = mirrorPath(this.resolved, path), node = findNode(this.resolved, path)?.node ?? null;
    if (twin) this.edit([twin], () => node, 'structure');
  }

  /** Puts a part's own standard fittings back on all of its sockets. */
  refit(path: string) {
    this.edit(this.alike(path), (old) => { if (!old) return old; const { children: _, ...rest } = old; return rest; }, 'structure');
  }

  /** Every mount of the unit in the same group, e.g. all main turrets, wherever they sit. */
  group(path: string): string[] {
    const g = findSocket(this.resolved, path)?.def.group, kind = this.registry.get(this.partAt(path) ?? '')?.kind;
    return g ? [...walk(this.resolved)].flatMap((n) => n.sockets).filter((s) => s.def.group === g && (!kind || s.def.accepts.includes(kind))).map((s) => s.path) : [];
  }

  /** Mounts a part on the whole group. */
  mountGroup(path: string, part: string | null) {
    const source = findNode(this.resolved, path)?.node;
    this.edit(this.group(path), (old) => (part === null ? null : source?.part === part ? source : swapPart(old, part)), 'structure');
  }

  setParam(path: string, key: string, value: ParamValue) {
    this.edit(this.alike(path), (old) => old && { ...old, params: { ...old.params, [key]: value } }, 'params', `param:${path}:${key}`);
  }

  resetParams(path: string) {
    this.edit(this.alike(path), (old) => { if (!old) return old; const { params: _, ...rest } = old; return rest; }, 'structure');
  }

  rollParams(path: string) {
    const n = findNode(this.resolved, path);
    if (!n) return;
    const params = randomParams(this.registry.get(n.node.part)?.params, Math.random);
    this.edit(this.alike(path), (old) => old && { ...old, params }, 'structure');
  }

  /** Writes joint overrides. Null clears one back to the pose. */
  setJoints(changes: readonly { path: string; channel: string; value: number | null }[], key: string) {
    const byPath = new Map<string, Record<string, number | null>>();
    for (const c of changes) for (const p of this.targets(c.path)) byPath.set(p, { ...byPath.get(p), [c.channel]: c.value });
    let root = this.resolved;
    let node: BlueprintNode = root.node;
    for (const [p, values] of byPath) {
      node = setNode(root, p, (old) => {
        if (!old) return old;
        const joints = Object.fromEntries(Object.entries({ ...old.joints, ...values }).filter(([, v]) => v !== null)) as Record<string, number>;
        const { joints: _, ...rest } = old;
        return Object.keys(joints).length ? { ...rest, joints } : rest;
      });
      root = resolve(this.registry, node);
    }
    this.commit({ ...this.bp, root: node }, 'joints', key);
  }

  clearJoints() {
    const strip = (n: BlueprintNode): BlueprintNode => {
      const { joints: _, children, ...rest } = n;
      return { ...rest, ...(children ? { children: Object.fromEntries(Object.entries(children).map(([k, c]) => [k, c && strip(c)])) } : {}) };
    };
    this.commit({ ...this.bp, root: strip(this.bp.root) }, 'joints');
  }

  setLivery(patch: Partial<Livery>, key = '') { this.commit({ ...this.bp, livery: { ...this.bp.livery, ...patch } }, 'livery', key); }

  setColor(slot: string, hex: string, onlyPart: boolean) {
    if (!onlyPart) return this.setLivery({ colors: { ...this.bp.livery.colors, [slot]: hex } }, `color:${slot}`);
    this.edit(this.targets(this.selected), (old) => old && { ...old, paint: { ...old.paint, [slot]: hex } }, 'livery', `paint:${this.selected}:${slot}`);
  }

  clearPaint(path: string) {
    this.edit(this.targets(path), (old) => { if (!old) return old; const { paint: _, ...rest } = old; return rest; }, 'livery');
  }

  setMeta(patch: Partial<Pick<Blueprint, 'name' | 'number' | 'emblem'>>) { this.commit({ ...this.bp, ...patch }, 'meta', `meta:${Object.keys(patch).join()}`); }
  setPose(pose: string) { this.commit({ ...this.bp, pose }, 'pose'); }
  load(bp: Blueprint) { this.commit(bp, 'all'); }

  randomise(from: { rootKind: string; liveries: readonly { livery: Livery }[]; poses: readonly Pose[] }, seed = Math.random().toString(36).slice(2, 8)) {
    const rng = seeded(seed), pick = <T,>(xs: readonly T[]): T | undefined => xs[Math.floor(rng() * xs.length)];
    const livery = pick(from.liveries)?.livery ?? this.bp.livery;
    const number = String(Math.floor(rng() * 99)).padStart(2, '0');
    const root = randomUnit(this.registry, from.rootKind, seed);
    // A pose that shows off what the unit carries.
    const carried = new Set([...walk(resolve(this.registry, root))].flatMap((n) => { const p = this.registry.get(n.node.part)!; return [p.kind, ...(p.tags ?? [])]; }));
    const pose = pick(from.poses.filter((p) => p.suits && (!p.suits.length || p.suits.some((t) => carried.has(t)))))?.id ?? this.bp.pose;
    this.commit({ ...this.bp, name: `X-${seed.toUpperCase()}`, number, root, livery, pose }, 'all');
  }
}
