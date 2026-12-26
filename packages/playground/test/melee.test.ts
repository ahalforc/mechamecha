import { describe, expect, it } from 'vitest';
import { resolve, walk } from '#engine';
import { STYLES, clips, movesets, type Move, type Style } from '../src/content/melee.ts';
import { schoolOf } from '../src/game/melee.ts';
import { catalogues } from '../src/roster.ts';

const { registry, presets } = catalogues.mecha;
/** Seconds of the main guns that a second of this is worth, if every blow lands. */
const worth = (run: readonly Move[]) => run.reduce((a, m) => a + m.power, 0) / run.reduce((a, m) => a + m.next, 0);

describe.each(STYLES.map((s) => [s, movesets[s]] as const))('%s', (_, set) => {
  it('has something for every situation', () => {
    expect(set.light.length).toBeGreaterThanOrEqual(3); expect(set.heavy.length).toBeGreaterThanOrEqual(3); expect(set.air.length).toBeGreaterThanOrEqual(2);
    expect(set.all.length).toBeLessThan(256); // others are told the number of a move in one byte
    const names = [...set.light, ...set.heavy, ...set.air, set.airHeavy, set.dash, set.rise, set.dive].map((m) => m.name);
    expect(new Set(names).size, `two moves share a name: ${names.join(', ')}`).toBe(names.length);
  });

  it('strikes as often as its clips come through, and is done before the next move', () => {
    for (const m of set.all) {
      const hits = [clips[m.clip].hit].flat();
      expect(m.blows.length, m.name).toBe(hits.length);
      expect(m.blows.reduce((a, b) => a + b.share, 0)).toBeCloseTo(1);
      if (m !== set.dive) expect(hits.at(-1)! * m.time, `${m.name} is cut off`).toBeLessThan(m.next);
    }
  });

  it('is worth about as much as any other school', () => {
    for (const run of [set.light, set.air]) { expect(worth(run)).toBeGreaterThan(2.5); expect(worth(run)).toBeLessThan(3.7); }
    for (const m of [...set.heavy, set.airHeavy]) { expect(worth([m]), m.name).toBeGreaterThan(3); expect(worth([m]), m.name).toBeLessThan(4.4); }
  });

  it('stays inside what the server believes', () => {
    // Overdrive doubles everything for nine seconds, and the guns fire meanwhile. The server holds 44 seconds of the main guns, and gives back nine per second.
    for (const m of set.all) if (m !== set.dive) expect((worth([m]) * 1.24 + 1) * 2 * 9, m.name).toBeLessThan(44 + 9 * 9);
    expect(worth(set.light) * 2 * 1.08 + 1).toBeLessThan(9);
  });
});

it('no two schools fight the same way', () => {
  const runs = STYLES.map((s) => [...movesets[s].light, ...movesets[s].heavy, ...movesets[s].air].map((m) => m.clip).join());
  expect(new Set(runs).size).toBe(runs.length);
});

describe('schools', () => {
  const blades = (name: string) => [...walk(resolve(registry, presets.find((p) => p.name === name)!.root))].flatMap((n) => {
    const def = registry.get(n.node.part)!, side = /\.([LR])\b/.exec(n.path)?.[1] as 'L' | 'R' | undefined;
    return registry.template(n.node.part, n.node.params).fx.filter((f) => f.def.shot === 'slash').map((f) => ({ mount: { def: f.def, inst: { def } }, arm: /(^|\/)arm/.test(n.path) ? side ?? null : null, size: Number(f.def.len) }));
  });
  const school = (name: string) => schoolOf(blades(name) as never).style;

  it('follow from what the hands hold', () => {
    const known: [string, Style][] = [['AZOTH SERAPH', 'sword'], ['NOCTURNE', 'scythe'], ['OLD GOLIATH', 'fist'], ['GREENHOUSE', 'great'], ['PALE SIGNAL', 'sword'], ['RED HARVEST', 'reaper'], ['FENRISULFR', 'reaper']];
    for (const [name, style] of known) expect(school(name), name).toBe(style);
  });
  it('are all there among the blades', () => {
    const all = new Set(registry.all().flatMap((p) => registry.template(p.id).fx.flatMap((f) => (f.def.shot === 'slash' ? [f.def.style] : []))));
    expect([...all].sort()).toEqual([...STYLES].sort());
  });
  it('fall back on fists', () => { expect(schoolOf([]).style).toBe('fist'); });
});
