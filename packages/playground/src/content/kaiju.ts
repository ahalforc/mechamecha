import * as THREE from 'three';
import { PartRegistry, randomUnit, resolve, seeded, walk, type Blueprint, type ResolvedNode } from '#engine';
import type { FxMount, Instance, Unit } from '../engine/assembly/unit.ts';
import { liveries } from '../models/kaiju/content/liveries.ts';
import { kaijuName } from '../models/kaiju/content/names.ts';
import type { Move } from '../net/protocol.ts';
import { packShare } from './waves.ts';
import type { Kind } from './wildlife.ts';

/** The parts of `models-kaiju`. Every kaiju in the battle is put together from them on the spot. */
export const catalogue = PartRegistry.fromModules(import.meta.glob('../models/kaiju/parts/**/*.ts', { eager: true }));
export const GROUND = ['leg', 'body'];

/** What a kaiju can do is up to its parts: these tags on them are moves. */
const TAGS = ['breath', 'barrage', 'swipe', 'slam', 'sweep', 'stomp', 'leap', 'charge', 'gale', 'brood', 'nova', 'rain', 'rupture'] as const satisfies readonly Move[];
/** Reaches what is far away or in the air. */
const RANGED = new Set<Move>(['breath', 'barrage', 'gale', 'rain']);

export interface KaijuKind extends Kind {
  id: 'kaiju';
  title: string;
  bp: Blueprint;
  root: ResolvedNode;
  moves: Move[];
  /** Times the size it has in the editor. */
  scale: number;
  /** How hard it hits. 1 is ordinary. */
  fury: number;
  /** Its place among those that come together. */
  nth: number;
}

/** Joints that its brain moves. They are sent in this order. */
export const KAIJU_RIG: readonly string[] = [
  'bodyYaw', 'bodyPitch', 'neckYaw', 'neckPitch', 'headPitch', 'jaw', 'L.shoulderPitch', 'R.shoulderPitch', 'L.shoulderRoll', 'R.shoulderRoll', 'L.elbow', 'R.elbow',
  'L.hipPitch', 'R.hipPitch', 'L.knee', 'R.knee', 'L.ankle', 'R.ankle', 'tailLift', 'tail0', 'tail1', 'tail2', 'tail3', 'tail4', 'tail5', 'wingYaw', 'wingRoll',
];

/** Rolls a kaiju nobody has met before. The same seed gives the same one. */
export function rollKaiju(seed: string): { seed: string; title: string; bp: Blueprint } {
  for (let i = 0; ; i++) {
    const key = i ? `${seed}-${i}` : seed, rng = seeded(`look:${key}`), { name, title } = kaijuName(key);
    const bp: Blueprint = { v: 1, name, number: String(Math.floor(rng() * 90) + 10), emblem: 'serpent', pose: '', livery: liveries[Math.floor(rng() * liveries.length)]!.livery, root: randomUnit(catalogue, 'body', key, 0.85) };
    const root = resolve(catalogue, bp.root), moves = movesOf(root), triangles = [...walk(root)].reduce((n, x) => n + catalogue.template(x.node.part, x.node.params).triangles, 0);
    // A boss needs something to do up close and something to do from afar, and has to fit on a graphics card.
    const good = moves.length >= 5 && moves.some((m) => RANGED.has(m)) && moves.some((m) => !RANGED.has(m) && m !== 'brood') && triangles < 90_000;
    if (good || i >= 40) return { seed: key, title, bp };
  }
}

/** Some parts only feed an attack, such as spines that glow before a breath. Without a muzzle somewhere there is nothing to feed. */
const movesOf = (root: ResolvedNode): Move[] => {
  const parts = [...walk(root)].map((n) => ({ tags: catalogue.get(n.node.part)?.tags ?? [], armed: catalogue.template(n.node.part, n.node.params).fx.some((f) => f.def.kind === 'muzzle') }));
  return TAGS.filter((t) => parts.some((p) => p.tags.includes(t) && (p.armed || (t !== 'breath' && t !== 'barrage'))));
};

/** `nth` of a `pack`. Those that come together are each a little smaller, and easier to bring down. */
export function kaijuKind(bp: Blueprint, title: string, nth = 0, pack = 1): KaijuKind {
  const root = resolve(catalogue, bp.root), stats: Record<string, number> = {};
  for (const n of walk(root)) for (const [k, v] of Object.entries(catalogue.get(n.node.part)?.stats ?? {})) stats[k] = (stats[k] ?? 0) + v;
  const of = (k: string, most: number) => Math.min(1, Math.max(0, (stats[k] ?? 0) / most));
  const share = packShare(pack), scale = (1.35 + of('mass', 220) * 0.4) * (0.72 + 0.28 * share), body = catalogue.template(root.node.part, root.node.params), box = new THREE.Box3();
  for (const b of body.bones) if (b.geometry) box.union(b.geometry.boundingBox!);
  return {
    id: 'kaiju', name: bp.name, title, jp: '怪獣', bp, root, moves: movesOf(root), scale, fury: (0.85 + of('fury', 260) * 0.4) * (0.4 + 0.6 * share), nth,
    hp: Math.round((8500 + (of('vigor', 160) + of('hide', 300)) * 3200) * share), speed: 5.5 + of('speed', 120) * 4, radius: Math.min(9, Math.max(5, (box.max.x - box.min.x) * 0.5)) * scale, middle: 15 * scale,
    score: Math.round(12_000 * Math.sqrt(share)), drop: 1, boss: true, mass: 600,
  };
}

/** Muzzles on the parts that carry a tag: where a breath or a barrage comes out. */
export const muzzles = (unit: Unit, tag: Move): FxMount[] => unit.instances.filter((i) => i.def.tags?.includes(tag)).flatMap((i) => i.fx.filter((f) => f.def.kind === 'muzzle'));

export interface Mark { on: THREE.Object3D; at: THREE.Vector3; r: number; weak: boolean }

/**
 * Balls to shoot at, worked out from the shapes of its bones. A long bone gets several in a row. The head and the core are
 * its weak spots. Sizes are in the kaiju's own units.
 */
export function marksOf(unit: Unit, most = 34): Mark[] {
  const all: Mark[] = [], size = new THREE.Vector3(), mid = new THREE.Vector3();
  const main = new Map<Instance, number>();
  for (const i of unit.instances) for (const b of i.bones) if (b.mesh) main.set(i, Math.max(main.get(i) ?? 0, b.mesh.geometry.boundingBox!.getSize(size).length()));
  for (const i of unit.instances) for (const b of i.bones) {
    if (!b.mesh) continue;
    const box = b.mesh.geometry.boundingBox!;
    box.getSize(size); box.getCenter(mid);
    const [thin, wide, long] = size.toArray().sort((x, y) => x - y) as [number, number, number], { kind } = i.def;
    // Membranes and spikes are mostly air. Hitting them should not count.
    const r = Math.min(wide * 0.5, thin * 0.75) * 0.92, weak = kind === 'core' || (kind === 'head' && size.length() === main.get(i));
    if (r < 0.75 && !weak) continue;
    const n = Math.min(4, Math.max(1, Math.round(long / Math.max(1.6, r * 2.2)))), axis = size.x === long ? 'x' : size.y === long ? 'y' : 'z';
    for (let k = 0; k < n; k++) {
      const at = mid.clone();
      at[axis] += ((k + 0.5) / n - 0.5) * long * 0.86;
      all.push({ on: b.object, at, r: weak ? Math.max(1.3, r) : r, weak });
    }
  }
  return all.sort((a, b) => Number(b.weak) - Number(a.weak) || b.r - a.r).slice(0, most);
}
