import { describe, expect, it } from 'vitest';
import { BLADES, bladeOf, movesOf } from '../src/content/blades.ts';
import { STYLES, clips, movesets, type Move, type School } from '../src/content/melee.ts';
import { armed, bowOf, fade, fireOf, flightOf, rackOf } from '../src/content/weapons.ts';
import { batteryOf } from '../src/game/arsenal.ts';
import { catalogues, type Craft } from '../src/roster.ts';
import type { ShotKind } from '../src/engine/model/builder.ts';
import { THREE, bench, dice, type Post } from '../tools/sim.ts';

const CRAFTS = ['mecha', 'dreadmech', 'animech', 'exo', 'dreadnought'] as const;
/** Every muzzle that a class has, once for each part and kind of shot. */
const muzzles = (craft: Craft) => catalogues[craft].registry.all().flatMap((p) => {
  const kinds = new Map<ShotKind, Record<string, unknown>>();
  for (const f of catalogues[craft].registry.template(p.id).fx) if (f.def.kind === 'muzzle' && f.def.shot && !kinds.has(f.def.shot as ShotKind)) kinds.set(f.def.shot as ShotKind, f.def as never);
  return [...kinds].map(([kind, def]) => ({ id: p.id, kind, def, battery: batteryOf(kind, p.kind, craft === 'dreadnought') }));
});
/** All that matters in a fight, without the words. */
const numbers = ({ say: _, ...rest }: { say: string }) => JSON.stringify(rest);

describe.each(CRAFTS)('the guns of a %s', (craft) => {
  const all = muzzles(craft);

  it('are all in the table', () => {
    for (const { id, kind, battery } of all) {
      const known = battery === 'salvo' ? armed.racks[id] : battery === 'prow' ? armed.bows[id] : battery === 'blade' ? BLADES[id] : (armed.fires[`${id}/${kind}`] ?? armed.fires[id]);
      expect(known, `${id} has no profile for ${kind}`).toBeTruthy();
    }
  });

  it('are all different', () => {
    const seen = new Map<string, string>();
    for (const { id, kind, battery } of all) {
      if (battery === 'blade') continue;
      const key = `${battery} ${numbers(battery === 'salvo' ? rackOf(id, kind) : battery === 'prow' ? bowOf(id) : fireOf(id, kind, craft))}`;
      expect(seen.get(key) ?? id, `${id} is the same as ${seen.get(key)}`).toBe(id);
      seen.set(key, id);
    }
  });

  it('hold numbers that make sense', () => {
    for (const { id, kind, battery } of all) {
      if (battery === 'salvo') { const r = rackOf(id, kind); expect(r.load, id).toBeGreaterThan(1.5); expect(r.rounds, id).toBeGreaterThan(0); expect(r.rounds * r.gap, id).toBeLessThan(r.load); }
      else if (battery === 'main') { const f = fireOf(id, kind, craft); expect(f.worth, id).toBeGreaterThan(0.6); expect(f.worth, id).toBeLessThan(1.7); expect(f.range, id).toBeGreaterThan(0); expect(!f.clip || f.load > 0, `${id} runs dry for good`).toBe(true); expect(f.burst * f.gap, id).toBeLessThan(3); }
    }
  });
});

it('no two drones work the same way', () => {
  const ids = catalogues.swarm.registry.fitting(['drone']).map((p) => p.id);
  expect(new Set(ids.map((id) => numbers(flightOf(id)))).size).toBe(ids.length);
});

it('a shot gets weaker past its range, and not any further after twice that', () => {
  expect(fade(10, 20, 0.4)).toBe(1); expect(fade(30, 20, 0.4)).toBeCloseTo(0.7); expect(fade(40, 20, 0.4)).toBeCloseTo(0.4); expect(fade(400, 20, 0.4)).toBeCloseTo(0.4);
});

describe('blades', () => {
  const held = (['mecha', 'dreadmech', 'animech', 'exo'] as const).flatMap((c) => muzzles(c).filter((x) => x.kind === 'slash').map((x) => [x.id, x.def.style as School] as const));
  const runs = (id: string, style: School) => { const s = movesOf(id, style, style); return { s, of: [...s.light, ...s.heavy, ...s.air, s.airHeavy, s.dash, s.rise] }; };
  const worth = (run: readonly Move[]) => run.reduce((a, m) => a + m.power, 0) / run.reduce((a, m) => a + m.next, 0);

  it('are all in the table, and nothing else is', () => { expect(Object.keys(BLADES).sort()).toEqual([...new Set(held.map(([id]) => id))].sort()); });

  it.each(held)('%s has a full set of moves', (id, style) => {
    const { s, of } = runs(id, style), names = [...of, s.dive].map((m) => m.name);
    expect(new Set(names).size, `two moves share a name: ${names.join(', ')}`).toBe(names.length);
    expect(s.light.length).toBeGreaterThanOrEqual(3); expect(s.heavy.length).toBeGreaterThanOrEqual(3); expect(s.all.length).toBeLessThan(256);
    for (const m of s.all) {
      const hits = [clips[m.clip].hit].flat();
      expect(m.blows.length, m.name).toBe(hits.length); expect(m.blows.reduce((a, b) => a + b.share, 0)).toBeCloseTo(1);
      if (m !== s.dive) expect(hits.at(-1)! * m.time, `${m.name} is cut off`).toBeLessThan(m.next);
      // What the server lets one player do, with overdrive and all guns on top.
      if (m !== s.dive) expect((worth([m]) * 1.24 + 1) * 2 * 9, m.name).toBeLessThan(44 + 9 * 9);
    }
    expect(worth(s.light)).toBeGreaterThan(2); expect(worth(s.light)).toBeLessThan(4);
  });

  it('do not fight like each other, not even within a school', () => {
    const seen = new Map<string, string>();
    for (const [id, style] of held) {
      const key = [...runs(id, style).of.map((m) => `${m.clip} ${m.time.toFixed(2)}`)].join();
      expect(seen.get(key) ?? id, `${id} is the same as ${seen.get(key)}`).toBe(id);
      seen.set(key, id);
    }
    expect(new Set(Object.values(BLADES).map((b) => b.wave.name)).size).toBeGreaterThan(30);
  });

  it('fight like twin blades with one in each hand, but keep their own edge', () => {
    const twin = movesOf('weapon.katana', 'twin', 'katana');
    expect(twin.light.map((m) => m.clip)).toEqual(movesets.twin.light.map((m) => m.clip));
    expect(twin.title).toBe('TWIN KATANAS'); expect(bladeOf('weapon.katana', 'twin').crit).toBe(BLADES['weapon.katana']!.crit);
  });

  it('that nobody has heard of fight like their school', () => { for (const s of STYLES) expect(movesOf('weapon.x', s, s).light.map((m) => m.name)).toEqual(movesets[s].light.map((m) => m.name)); });
});

describe('on the bench', () => {
  const at = (z: number, r = 6): Post[] => [{ pos: new THREE.Vector3(0, 6, z + r), r, boss: true }], mech = catalogues.mecha.presets[1]!;
  const run = (o: Omit<Parameters<typeof bench>[2], 'posts'>, z: number) => { dice(3); const b = bench('mecha', mech, { ...o, posts: at(z) }), v = b.total / b.page.pilot.tuning.damage; b.page.dispose(); return v; };

  it('a shotgun is for close up and a railgun is not', () => {
    expect(run({ press: 'main', part: 'head.relic', seconds: 8 }, 14)).toBeGreaterThan(1.1); expect(run({ press: 'main', part: 'head.relic', seconds: 8 }, 90)).toBeLessThan(0.3);
    expect(run({ press: 'main', part: 'mount.scope-cannon', seconds: 10 }, 90)).toBeGreaterThan(run({ press: 'main', part: 'mount.scope-cannon', seconds: 10 }, 14) * 1.2);
  });
  it('missiles that come apart still get there', () => { expect(run({ press: 'salvo', part: 'pauldron.missile', seconds: 14 }, 60)).toBeGreaterThan(0.5); });
  it('a wave leaves the blade and hits what the blade cannot reach', () => {
    for (const id of ['weapon.katana', 'weapon.kanabo', 'weapon.trident', 'weapon.gunblade']) { expect(run({ press: 'salvo', blade: id, seconds: 12 }, 30), id).toBeGreaterThan(0.4); expect(run({ press: 'melee', blade: id, seconds: 4 }, 60), id).toBe(0); }
  });
});
