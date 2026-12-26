import { describe, expect, it } from 'vitest';
import { PartRegistry, type PartDef } from '#engine';
import { species, wildlife } from '../src/content/wildlife.ts';
import { toughness, waveOf } from '../src/content/waves.ts';
import { brains } from '../src/game/brains.ts';
import { Foe } from '../src/game/foes.ts';
import * as props from '../src/scenery/props.ts';

const registry = new PartRegistry();
registry.strict = true;
for (const p of [...wildlife.map((s) => s.part), ...(Object.values(props) as PartDef[])]) registry.add(p);

const [source] = Object.values(import.meta.glob<string>('../src/game/brains.ts', { eager: true, query: '?raw', import: 'default' }));

/** Joints that the brain of a species moves, read from its code. `${s}` stands for a side, `${i}` for a number. */
function moved(id: string) {
  const from = source!.indexOf(`const ${id}: Brain`), next = source!.slice(from + 1).search(/\nconst \w+: Brain|\nexport const brains/);
  const names = [...source!.slice(from, from + 1 + next).matchAll(/f\.set\(['`]([^'`]+)['`]/g)].map((m) => m[1]!);
  return [...new Set(names.flatMap((n) => (/\$\{[sk]\}/.test(n) ? ['L', 'R'].map((s) => n.replace(/\$\{[sk]\}/, s)) : [n])).map((n) => n.replace('${i}', '0')))];
}

describe.each(wildlife.map((s) => [s.id, s] as const))('%s', (id, s) => {
  const t = registry.template(s.part.id), joints = new Set(t.bones.map((b) => b.joint?.channel));

  it('has the joints its brain moves and its hit balls ride on', () => {
    expect(brains[id]).toBeTypeOf('function');
    const used = moved(id);
    expect(used.length).toBeGreaterThan(1);
    expect([...used, ...s.hits.map((h) => h.on)].filter((n) => !joints.has(n))).toEqual([]);
  });

  it('is a clean, light model', () => {
    expect(t.triangles).toBeGreaterThan(100);
    expect(t.triangles).toBeLessThan(s.boss ? 60_000 : 15_000); // up to 16 are out at the same time
  });
});

it('every prop builds', () => {
  for (const p of Object.values(props) as PartDef[]) expect(registry.template(p.id).triangles, p.id).toBeGreaterThan(0);
});

it('a monster that is gone stays gone', () => {
  // It once went back to chasing, and could be killed for points again and again.
  const f = Object.assign(Object.create(Foe.prototype) as Foe, { state: 'gone', t: 0, calm: 0 });
  f.update(1 / 60);
  expect(f.state).toBe('gone');
});

describe('waves', () => {
  it('get bigger and tougher, with a boss every fifth', () => {
    for (const craft of ['mecha', 'dreadnought'] as const) for (let n = 1; n <= 40; n++) {
      const w = waveOf(n, craft);
      expect(w.list.length).toBeGreaterThan(0);
      expect(!!w.boss).toBe(n % 5 === 0);
      if (w.boss) { expect(species[w.boss].boss).toBe(true); expect(w.list[0]).toBe(w.boss); expect(w.list.filter((id) => species[id].boss)).toHaveLength(1); }
      if (n > 5 && !w.boss && n % 5 !== 1) expect(w.list.length).toBeGreaterThanOrEqual(waveOf(n - 1, craft).list.length);
      expect(waveOf(n, craft)).toEqual(w);
      expect(toughness(n + 1)).toBeGreaterThan(toughness(n));
    }
  });

  it('never send a ship something that cannot reach it', () => {
    for (let n = 1; n <= 40; n++) expect(waveOf(n, 'dreadnought').list.filter((id) => id === 'skitter' || id === 'brute')).toEqual([]);
  });
});
