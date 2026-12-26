import * as THREE from 'three';
import { seeded } from '../model/builder.ts';
import { resolveParams, restBox, type PartRegistry } from './registry.ts';
import type { Blueprint, BlueprintNode, ParamSchema, ParamValue, SocketDef } from './types.ts';

/**
 * Blueprints are plain JSON trees. Every edit returns a new tree, which is what
 * makes undo, sharing and presets trivial.
 *
 * Paths are socket ids joined with "/": "" is the root part, "arm.L/hand" is
 * whatever sits in the left arm's hand socket.
 */

export interface ResolvedNode {
  path: string;
  node: BlueprintNode;
  /** The socket holding this node. Undefined for the root. */
  socket?: SocketDef;
  children: ResolvedNode[];
  /** All sockets this part exposes, filled or not. */
  sockets: { def: SocketDef; path: string; child: ResolvedNode | null }[];
}

const join = (a: string, b: string) => (a ? `${a}/${b}` : b);
export const parentPath = (p: string) => p.slice(0, Math.max(0, p.lastIndexOf('/')));
export const leaf = (p: string) => p.slice(p.lastIndexOf('/') + 1);

const MAX_DEPTH = 8;

/** Expands a blueprint against the registry: socket defaults filled in, misfits dropped. */
export function resolve(reg: PartRegistry, node: BlueprintNode, path = '', socket?: SocketDef, depth = 0): ResolvedNode {
  const tpl = reg.template(node.part, node.params);
  const out: ResolvedNode = { path, node, children: [], sockets: [], ...(socket ? { socket } : {}) };
  for (const { def } of tpl.sockets) {
    const p = join(path, def.id);
    const given = node.children?.[def.id];
    let child: BlueprintNode | null;
    if (given === null) child = def.optional ? null : defaultNode(reg, def);
    else if (given && fits(reg, def, given.part)) child = given;
    else child = defaultNode(reg, def);
    const r = child && depth < MAX_DEPTH ? resolve(reg, child, p, def, depth + 1) : null;
    out.sockets.push({ def, path: p, child: r });
    if (r) out.children.push(r);
  }
  return out;
}

export function fits(reg: PartRegistry, def: SocketDef, part: string) {
  const p = reg.get(part);
  return !!p && def.accepts.includes(p.kind);
}

function defaultNode(reg: PartRegistry, def: SocketDef): BlueprintNode | null {
  const d = def.default;
  if (d) {
    const node = typeof d === 'string' ? { part: d } : { part: d.part, ...(d.params ? { params: d.params } : {}) };
    if (fits(reg, def, node.part)) return node;
  }
  if (def.optional) return null;
  const any = reg.fitting(def.accepts)[0];
  return any ? { part: any.id } : null;
}

export function* walk(n: ResolvedNode): Generator<ResolvedNode> {
  yield n;
  for (const c of n.children) yield* walk(c);
}

export function findNode(root: ResolvedNode, path: string): ResolvedNode | undefined {
  for (const n of walk(root)) if (n.path === path) return n;
  return undefined;
}

export function findSocket(root: ResolvedNode, path: string) {
  for (const n of walk(root)) for (const s of n.sockets) if (s.path === path) return s;
  return undefined;
}

/** The path on the other side of the unit, or null if this path is on the centre line. */
export function mirrorPath(root: ResolvedNode, path: string): string | null {
  const segs = path.split('/');
  let cur: ResolvedNode | undefined = root;
  let changed = false;
  const out: string[] = [];
  for (const id of segs) {
    const s: ResolvedNode['sockets'][number] | undefined = cur?.sockets.find((x) => x.def.id === id);
    // Only the outermost paired socket flips: everything below it is already mirrored.
    if (s?.def.pair && !changed) { out.push(s.def.pair); changed = true; }
    else out.push(id);
    cur = s?.child ?? undefined;
  }
  return changed ? out.join('/') : null;
}

/**
 * Replaces the node at `path`, writing out the resolved ancestors on the way so that
 * parts which were only there by default become explicit.
 */
export function setNode(root: ResolvedNode, path: string, value: BlueprintNode | null | ((old: BlueprintNode | null) => BlueprintNode | null)): BlueprintNode {
  const apply = (old: BlueprintNode | null) => (typeof value === 'function' ? value(old) : value);
  if (path === '') return apply(root.node) ?? root.node;
  const rec = (n: ResolvedNode, segs: string[]): BlueprintNode => {
    const [id, ...rest] = segs;
    const s = n.sockets.find((x) => x.def.id === id);
    if (!s) return n.node;
    const child = rest.length ? (s.child ? rec(s.child, rest) : null) : apply(s.child?.node ?? null);
    return { ...n.node, children: { ...n.node.children, [id!]: child } };
  };
  return rec(root, path.split('/'));
}

/**
 * Swaps the part but keeps what still means something on the new one: children (a new
 * torso does not lose the arms), paint, and joint angles (channel names are shared).
 */
export const swapPart = (old: BlueprintNode | null, part: string): BlueprintNode => (old?.part === part ? old : {
  part,
  ...(old?.children ? { children: old.children } : {}),
  ...(old?.joints ? { joints: old.joints } : {}),
  ...(old?.paint ? { paint: old.paint } : {}),
});

/** The node with everything mounted on it written out, so that swapping the part keeps what is visible instead of picking new defaults. */
export const settled = (n: ResolvedNode): BlueprintNode =>
  (n.sockets.length ? { ...n.node, children: { ...n.node.children, ...Object.fromEntries(n.sockets.map((s) => [s.def.id, s.child?.node ?? null])) } } : n.node);

/** Paint worn by a part: its own colours over everything inherited from the parts that carry it. */
export function paintAt(root: ResolvedNode, path: string): Partial<Record<string, string>> {
  let out: Partial<Record<string, string>> = {};
  for (const n of walk(root)) if (n.path === '' || n.path === path || path.startsWith(`${n.path}/`)) out = { ...out, ...n.node.paint };
  return out;
}

/** Ids stored in a blueprint that this catalogue does not have, for example from a friend's newer version. */
export function missingParts(reg: PartRegistry, node: BlueprintNode): string[] {
  const own = reg.get(node.part) ? [] : [node.part];
  return [...new Set([...own, ...Object.values(node.children ?? {}).flatMap((c) => (c ? missingParts(reg, c) : []))])];
}

/* ------------------------------------ randomise ---------------------------------- */

export function randomParams(schema: ParamSchema | undefined, rng: () => number): Record<string, ParamValue> {
  const out: Record<string, ParamValue> = {};
  for (const [k, d] of Object.entries(schema ?? {})) {
    if (d.type === 'range') {
      // Stay near the default, which is where the author thinks it looks best. A default at one end means "usually none".
      const t = rng() + rng() - 1, side = t < 0 ? d.default - d.min : d.max - d.default;
      const v = d.default + (d.default === d.min || d.default === d.max ? t ** 3 : t) * side;
      out[k] = d.min + Math.round((v - d.min) / d.step) * d.step; // the same stops the slider has
    } else if (d.type === 'toggle') out[k] = rng() < 0.5;
    else out[k] = d.options[Math.floor(rng() * d.options.length)]!;
  }
  return resolveParams(schema, out);
}

/** Rolls a whole unit. Paired sockets match and parts gravitate to a shared style family. */
export function randomUnit(reg: PartRegistry, rootKind: string, seed: string, fill = 0.72): BlueprintNode {
  const rng = seeded(seed);
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(rng() * xs.length)]!;
  const roots = reg.fitting([rootKind]);
  const rootPart = pick(roots);
  const family = rootPart.tags?.length ? pick(rootPart.tags) : undefined;

  const roll = (partId: string, depth: number): BlueprintNode => {
    const def = reg.get(partId)!;
    const params = randomParams(def.params, rng);
    const node: BlueprintNode = { part: partId, params, children: {} };
    const tpl = reg.template(partId, params);
    const byGroup = new Map<string, BlueprintNode | null>();
    for (const { def: s } of tpl.sockets) {
      if (s.pair && s.pair in node.children!) { node.children![s.id] = twinOf(s, node.children![s.pair]!, depth); continue; }
      if (s.group && byGroup.has(s.group) && rng() < 0.85) { node.children![s.id] = byGroup.get(s.group)!; continue; }
      const options = reg.fitting(s.accepts);
      let child: BlueprintNode | null = null;
      // Standard fittings on the root (head, arms, bridge, drive) are what make it read as a whole unit.
      const chance = !s.optional || (s.default && depth === 0) ? 1 : s.default ? Math.max(fill, 0.85) : fill;
      if (options.length && depth < 5 && rng() < chance) {
        const same = family ? options.filter((o) => o.tags?.includes(family)) : [];
        for (let tries = 0; tries < 6; tries++) {
          child = roll(pick(same.length && rng() < 0.6 ? same : options).id, depth + 1);
          if (fits(s, child)) break;
          if (s.optional) child = null;
        }
      }
      node.children![s.id] = child;
      if (s.group) byGroup.set(s.group, child);
    }
    return node;
  };
  const fits = (s: SocketDef, n: BlueprintNode) => {
    if (!s.room) return true;
    const size = restBox(reg.template(n.part, n.params)).getSize(new THREE.Vector3());
    return size.toArray().every((v, i) => v <= s.room![i]!);
  };
  /** The mirrored twin of a limb: identical, except that handed sockets on it may hold something else. */
  const twinOf = (s: SocketDef, n: BlueprintNode | null, depth: number): BlueprintNode | null => {
    const options = reg.fitting(s.accepts);
    if (s.handed && options.length && rng() < 0.65) return s.optional && rng() < 0.3 ? null : roll(pick(options).id, depth + 1);
    if (!n) return null;
    const children = { ...n.children };
    for (const { def } of reg.template(n.part, n.params).sockets) children[def.id] = twinOf(def, children[def.id] ?? null, depth + 1);
    return { ...n, children };
  };
  return roll(rootPart.id, 0);
}

/* ------------------------------------- sharing ----------------------------------- */

/** Compresses a blueprint into a URL-safe string. */
export async function encodeBlueprint(bp: Blueprint): Promise<string> {
  const stream = new Blob([JSON.stringify(bp)]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  let s = '';
  for (const x of bytes) s += String.fromCharCode(x);
  return btoa(s).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

export async function decodeBlueprint(code: string): Promise<Blueprint> {
  const bin = atob(code.replaceAll('-', '+').replaceAll('_', '/'));
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return parseBlueprint(await new Response(stream).text());
}

export const parseBlueprint = (json: string): Blueprint => cleanBlueprint(JSON.parse(json));

const record = (x: unknown) => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : {});
const only = <T,>(x: unknown, ok: (v: unknown) => v is T) => Object.fromEntries(Object.entries(record(x)).filter((e): e is [string, T] => ok(e[1])));
const isHex = (v: unknown): v is string => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isValue = (v: unknown): v is ParamValue => isNumber(v) || typeof v === 'boolean' || typeof v === 'string';

/** Makes anything that came from outside safe to load: fills gaps, drops what makes no sense. */
export function cleanBlueprint(raw: unknown): Blueprint {
  const bp = record(raw), livery = record(bp.livery);
  const root = bp.v === 1 ? cleanNode(bp.root, 0) : null;
  if (!root) throw new Error('Not a blueprint');
  const text = (v: unknown, fallback: string, max: number) => (typeof v === 'string' ? v.slice(0, max) : fallback);
  const amount = (v: unknown, fallback = 0) => (isNumber(v) ? Math.min(1, Math.max(0, v)) : fallback);
  return {
    v: 1, name: text(bp.name, 'UNNAMED', 40), number: text(bp.number, '00', 6), emblem: text(bp.emblem, 'delta', 40), pose: text(bp.pose, '', 40), root,
    livery: {
      colors: only(livery.colors, isHex), pattern: text(livery.pattern, 'none', 40), patternAmount: amount(livery.patternAmount),
      circuit: amount(livery.circuit, 0.5), wear: amount(livery.wear), grime: amount(livery.grime), shadow: isHex(livery.shadow) ? livery.shadow : '#101830',
    },
  };
}

function cleanNode(raw: unknown, depth: number): BlueprintNode | null {
  const n = record(raw);
  if (typeof n.part !== 'string' || depth > MAX_DEPTH) return null;
  const node: BlueprintNode = { part: n.part };
  const put = (key: 'params' | 'joints' | 'paint', value: Record<string, never>) => { if (Object.keys(value).length) node[key] = value; };
  put('params', only(n.params, isValue) as never);
  put('joints', only(n.joints, isNumber) as never);
  put('paint', only(n.paint, isHex) as never);
  const children: Record<string, BlueprintNode | null> = {};
  for (const [id, c] of Object.entries(record(n.children))) {
    const clean = cleanNode(c, depth + 1);
    if (clean || c === null) children[id] = clean;
  }
  if (Object.keys(children).length) node.children = children;
  return node;
}

/** Sums stats over every mounted part. */
export function totalStats(reg: PartRegistry, root: ResolvedNode): Record<string, number> {
  const sum: Record<string, number> = {};
  for (const n of walk(root)) for (const [k, v] of Object.entries(reg.get(n.node.part)?.stats ?? {})) sum[k] = (sum[k] ?? 0) + v;
  return sum;
}
