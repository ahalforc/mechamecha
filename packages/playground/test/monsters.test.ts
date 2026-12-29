import { describe, expect, it } from 'vitest';
import { PartRegistry, type PartDef } from '#engine';
import { species, wildlife } from '../src/content/wildlife.ts';
import { TRAITS, gripOn, powerOn, preyOf, verdictOn } from '../src/content/matchups.ts';
import { LAST_WAVE, crewFactor, crewOf, isKaijuWave, toughness, waveOf, wavesToKaiju } from '../src/content/waves.ts';
import { KAIJU_RIG, catalogue, kaijuKind, marksOf, muzzles, rollKaiju } from '../src/content/kaiju.ts';
import { Dummy } from '../src/game/body.ts';
import { MOVES } from '../src/net/protocol.ts';
import { brains } from '../src/server/brains.ts';
import * as props from '../src/scenery/props.ts';
import { CRAFTS, type Craft } from '../src/roster.ts';

const registry = new PartRegistry();
registry.strict = true;
for (const p of [...wildlife.map((s) => s.part), ...(Object.values(props) as PartDef[])]) registry.add(p);

const [source] = Object.values(import.meta.glob<string>('../src/server/brains.ts', { eager: true, query: '?raw', import: 'default' }));

const [kaijuSource] = Object.values(import.meta.glob<string>('../src/server/kaiju.ts', { eager: true, query: '?raw', import: 'default' }));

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

describe('kaiju', () => {
  catalogue.strict = true;
  const kinds = Array.from({ length: 40 }, (_, i) => { const r = rollKaiju(`t${i}`); return { ...r, kind: kaijuKind(r.bp, r.title) }; });

  it('come out the same for the same seed, and different for others', () => {
    expect(rollKaiju('t3')).toEqual(rollKaiju('t3'));
    expect(new Set(kinds.map((k) => JSON.stringify(k.bp.root))).size).toBe(40);
    expect(new Set(kinds.map((k) => k.bp.name)).size).toBeGreaterThan(30);
  });

  it('can always reach somebody close and somebody far away', () => {
    for (const { kind, seed } of kinds) {
      expect(kind.moves.length, seed).toBeGreaterThanOrEqual(5);
      expect(kind.moves.some((m) => m === 'breath' || m === 'barrage' || m === 'gale' || m === 'rain'), seed).toBe(true);
      expect(kind.moves.some((m) => m === 'nova' || m === 'rain' || m === 'rupture'), `${seed} covers an area`).toBe(true);
      for (const m of kind.moves) expect(MOVES).toContain(m);
    }
    expect(new Set(kinds.flatMap((k) => k.kind.moves)).size).toBe(13); // every part's attack turns up somewhere
  });

  it('have weak spots, muzzles for what they shoot, and numbers that make sense', () => {
    for (const { kind, seed } of kinds) {
      const { unit } = new Dummy(catalogue, kind.root), marks = marksOf(unit);
      expect(marks.some((m) => m.weak), seed).toBe(true);
      expect(marks.length, seed).toBeGreaterThan(8);
      for (const m of ['breath', 'barrage'] as const) if (kind.moves.includes(m)) expect(muzzles(unit, m).length, `${seed} ${m}`).toBeGreaterThan(0);
      for (const v of [kind.hp, kind.speed, kind.radius, kind.scale, kind.fury]) expect(v > 0 && Number.isFinite(v), seed).toBe(true);
    }
  });

  it('have every joint that their brain moves sent to the players', () => {
    const names = [...kaijuSource!.matchAll(/(?:f\.set|both)\(['`]([^'`]+)['`]/g)].map((m) => m[1]!).filter((n) => !n.includes('${name}')).flatMap((n) => (n.includes('${s}') ? ['L', 'R'].map((s) => n.replace('${s}', s)) : n.includes('${i}') ? [n.replace('${i}', '0')] : [n]));
    expect(names.length).toBeGreaterThan(20);
    expect(names.filter((n) => !KAIJU_RIG.includes(n) && !KAIJU_RIG.includes(`L.${n}`))).toEqual([]);
  });
});

describe('waves', () => {
  const crews = [[], ...CRAFTS.map((c) => [c]), ['mecha', 'dreadnought'], CRAFTS, Array.from({ length: 24 }, (_, i) => CRAFTS[i % CRAFTS.length]!)].map((x) => crewOf(x as Craft[]));

  it('bring a kaiju every fifth time and never run out', () => {
    for (const crew of crews) for (let n = 1; n <= LAST_WAVE; n++) {
      const w = waveOf(n, crew);
      expect(w.kaiju).toBe(n % 5 ? 0 : Math.ceil(n / 10)); expect(isKaijuWave(n)).toBe(n % 5 === 0); expect(isKaijuWave(n + wavesToKaiju(n))).toBe(true);
      expect(w.list.length).toBeGreaterThan(0); expect(w.list.length).toBeLessThan(260);
      if (w.heavy) { expect(species[w.heavy].boss).toBe(true); expect(w.list[0]).toBe(w.heavy); }
      expect(w.list.filter((id) => species[id].boss)).toHaveLength(w.heavy ? 1 : 0);
      expect(waveOf(n, crew)).toEqual(w);
      expect(toughness(n + 1)).toBeGreaterThan(toughness(n));
    }
  });

  it('grow with the number of players', () => {
    for (const c of CRAFTS) for (let n = 1; n <= 20; n++) expect(waveOf(n, crewOf([c, c, c, c])).list.length).toBeGreaterThanOrEqual(waveOf(n, crewOf([c])).list.length);
    expect(crewFactor(1)).toBe(1); expect(crewFactor(4)).toBeGreaterThan(2);
  });

  it('always bring something that suits every machine on the field, and mostly that', () => {
    for (const crew of [CRAFTS, ...CRAFTS.map((c) => [c])]) for (let n = 1; n <= LAST_WAVE; n++) {
      const { list } = waveOf(n, crewOf(crew)), of = (c: Craft) => list.filter((id) => species[id].trait === preyOf(c)).length;
      for (const c of crew) expect(of(c), `wave ${n} for ${crew.join()}`).toBeGreaterThan(0);
      if (crew.length === 1 && n % 5 && n % 5 !== 3 && n > 3) { const weight = (c: Craft) => list.filter((id) => species[id].trait === preyOf(c)).reduce((sum, id) => sum + species[id].hp, 0); for (const c of CRAFTS) if (c !== crew[0]) expect(weight(crew[0]!), `wave ${n} for ${crew[0]}`).toBeGreaterThan(weight(c)); }
    }
  });

  it('always bring a brute for a mech from the fourth on', () => { for (const n of [4, 6, 7, 9]) expect(waveOf(n, crewOf(['mecha', 'dreadnought'])).list).toContain('brute'); });
});

describe('matchups', () => {
  it('give every class of monster one machine that does best against it, by a clear margin', () => {
    expect(new Set(Object.values(TRAITS).map((t) => t.hunter))).toEqual(new Set(CRAFTS));
    for (const t of Object.values(TRAITS)) for (const c of CRAFTS) if (c !== t.hunter) expect(t.power[t.hunter] * t.grip[t.hunter], `${t.name} ${c}`).toBeGreaterThan(t.power[c] * t.grip[c] * 1.4);
  });

  it('cover every monster, with more than one for each machine', () => {
    for (const c of CRAFTS) { const mine = wildlife.filter((s) => TRAITS[s.trait].hunter === c); expect(mine.filter((s) => !s.boss).length, c).toBeGreaterThanOrEqual(2); for (const s of mine) expect(verdictOn(s, c), s.name).toBe('strong'); }
  });

  it('let a mech hit harder than an exo, but make nimble targets small to it', () => {
    const [mech, exo] = (['mecha', 'exo'] as const).map((craft) => ({ craft, damage: craft === 'mecha' ? 180 : 134 }));
    for (const s of wildlife) if (s.trait !== 'nimble' && s.trait !== 'cluster') expect(mech!.damage * powerOn(s, 'mecha')).toBeGreaterThan(exo!.damage * powerOn(s, 'exo') * 1.4);
    expect(gripOn(species.flicker, 'mecha')).toBeLessThan(gripOn(species.flicker, 'exo') * 0.5);
  });

  it('count for less against a boss, and not at all against something without a class', () => {
    for (const c of CRAFTS) { expect(powerOn(species.colossus, c)).toBeGreaterThan(0.6); expect(gripOn(species.wyrm, c)).toBe(1); expect(powerOn({}, c) * gripOn({}, c)).toBe(1); }
  });
});
