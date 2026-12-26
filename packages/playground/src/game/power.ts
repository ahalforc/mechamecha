import { walk, type PartRegistry, type ResolvedNode } from '#engine';

/** What a core gives, and what the guns around it do with that. */
export interface Supply {
  output: number;
  /** Drawn by the guns that run, and what all of them together would like to have. */
  used: number;
  asked: number;
  /** Paths of the guns that get nothing. They hang there, dark, and are no help to anybody. */
  cold: ReadonlySet<string>;
  /** Stats of the build without those. */
  stats: Record<string, number>;
}

/**
 * Hands out the energy of the core, one mounting point after the other from the top down. A gun that asks for more than is left
 * stays cold, and a smaller one further down may still get its share.
 */
export function supplyOf(registry: PartRegistry, root: ResolvedNode): Supply {
  const all = [...walk(root)].map((n) => ({ path: n.path, def: registry.get(n.node.part) })), output = all.reduce((a, { def }) => a + (def?.stats?.output ?? 0), 0);
  const cold = new Set<string>(), stats: Record<string, number> = {};
  let used = 0, asked = 0;
  for (const { path, def } of all) {
    const draw = Math.max(0, -(def?.stats?.power ?? 0));
    asked += draw;
    if (used + draw > output) { cold.add(path); continue; }
    used += draw;
    for (const [k, v] of Object.entries(def?.stats ?? {})) stats[k] = (stats[k] ?? 0) + v;
  }
  return { output, used, asked, cold, stats };
}
