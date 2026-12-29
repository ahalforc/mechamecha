import { describe, expect, it } from 'vitest';
import { EMBLEMS, PATTERNS, PartRegistry, SLOTS, fxKinds, randomParams, renderProblems, resolve, resolveParams, seeded, walk, type ParamSchema, type ParamValue, type Swing } from '#engine';
import { liveries } from '../src/content/liveries.ts';
import { poses } from '../src/content/poses.ts';
import { presets } from '../src/content/presets.ts';

const registry = PartRegistry.fromModules(import.meta.glob('../src/parts/**/*.ts', { eager: true }));
registry.strict = true; // a part that fails to build fails its test instead of turning into a crate
const kinds = new Set(registry.kinds());
/** Only a catalogue with blades has these. */
const swings = Object.values(import.meta.glob<{ swings?: readonly Swing[] }>(['../src/content/swings.ts', '../src/content/poses.ts'], { eager: true })).flatMap((m) => m.swings ?? []);

/** Defaults, every slider at each end and in the middle, every option of every choice, and a few random rolls. */
function* variants(schema: ParamSchema = {}): Generator<Record<string, ParamValue>> {
  yield {};
  yield Object.fromEntries(Object.entries(schema).flatMap(([k, d]) => (d.type === 'range' ? [[k, (d.min + d.max) / 2]] : [])));
  const rng = seeded(JSON.stringify(schema));
  if (Object.keys(schema).length > 1) for (let i = 0; i < 4; i++) yield randomParams(schema, rng);
  for (const edge of ['min', 'max'] as const) {
    yield Object.fromEntries(Object.entries(schema).flatMap(([k, d]) => (d.type === 'range' ? [[k, d[edge]]] : [])));
  }
  for (const [k, d] of Object.entries(schema)) {
    if (d.type === 'choice') for (const o of d.options) yield { [k]: o };
    if (d.type === 'toggle') yield { [k]: !d.default };
  }
}

/** Generous ceiling. A whole unit should stay under a few hundred thousand triangles. */
const MAX_TRIANGLES = 90_000;

describe.each(registry.all().map((p) => [p.id, p] as const))('%s', (id, part) => {
  it('is named and filed correctly', () => {
    expect(id).toMatch(/^[a-z]+\.[a-z0-9-]+$/);
    expect(id.split('.')[0]).toBe(part.kind);
    expect(part.name.length).toBeGreaterThan(0);
    expect(part.blurb.length).toBeGreaterThan(10);
    for (const [key, d] of Object.entries(part.params ?? {})) {
      const slider = `slider "${key}": the default is outside its range`;
      if (d.type === 'range') {
        expect(d.min, `slider "${key}": min and max`).toBeLessThan(d.max);
        expect(d.default, slider).toBeGreaterThanOrEqual(d.min);
        expect(d.default, slider).toBeLessThanOrEqual(d.max);
      } else if (d.type === 'choice') expect(d.options, `choice "${key}"`).toContain(d.default);
    }
  });

  it('builds clean geometry across its whole parameter range', () => {
    for (const v of variants(part.params)) {
      const t = registry.template(id, v);
      const at = JSON.stringify(resolveParams(part.params, v));
      expect(t.triangles + t.fx.length, `empty at ${at}`).toBeGreaterThan(0);
      expect(t.triangles, `too heavy at ${at}`).toBeLessThan(MAX_TRIANGLES);
      for (const b of t.bones) {
        if (!b.geometry) continue;
        for (const name of ['position', 'normal', 'uv']) {
          const a = b.geometry.getAttribute(name).array;
          let bad = 0;
          for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i]!)) bad++;
          expect(bad, `${name} has NaN at ${at}`).toBe(0);
        }
      }
    }
  });

  it('declares usable joints, sockets and effects across its whole parameter range', () => {
    for (const v of variants(part.params)) {
      const t = registry.template(id, v);
      const at = `at ${JSON.stringify(v)}`;
      const channels = t.bones.flatMap((b) => (b.joint ? [b.joint] : []));
      expect(new Set(channels.map((j) => j.channel)).size, `joint channels must be unique inside a part ${at}`).toBe(channels.length);
      for (const j of channels) {
        expect(j.min, `${j.channel} ${at}`).toBeLessThanOrEqual(j.max);
        if (j.follow) expect(channels.map((c) => c.channel), `${j.channel} follows a missing channel ${at}`).toContain(j.follow[0]);
      }
      for (const { def } of t.fx) expect(fxKinds(), `unknown effect ${at}`).toContain(def.kind);
      const ids = t.sockets.map((s) => s.def.id);
      expect(new Set(ids).size, `socket ids must be unique ${at}`).toBe(ids.length);
      for (const { def } of t.sockets) {
        if (def.pair) expect(ids, `${def.id} is paired with a missing socket ${at}`).toContain(def.pair);
        const want = typeof def.default === 'string' ? def.default : def.default?.part;
        if (want) {
          const p = registry.get(want);
          expect(p, `${def.id} defaults to unknown part ${want}`).toBeDefined();
          expect(def.accepts, `${def.id} cannot hold its own default ${want}`).toContain(p!.kind);
        }
        if (!def.optional) expect(def.accepts.some((k) => kinds.has(k)), `${def.id} is required but nothing fits it`).toBe(true);
      }
    }
  });
});

describe('content', () => {
  it('every part file exports a part, and no two share an id', () => { expect([...registry.problems, ...renderProblems]).toEqual([]); });

  it.each(presets.map((p) => [p.name, p] as const))('preset %s resolves without losing parts', (_, bp) => {
    const mounted = new Map([...walk(resolve(registry, bp.root))].map((n) => [n.path, n.node.part]));
    const check = (n: typeof bp.root, path: string) => {
      expect(mounted.get(path), `${path || 'root'} should hold ${n.part}: wrong socket id, part id or kind`).toBe(n.part);
      const schema = registry.get(n.part)!.params ?? {};
      for (const [k, v] of Object.entries(n.params ?? {})) {
        const d = schema[k];
        expect(d, `${n.part} has no slider called ${k}`).toBeDefined();
        if (d?.type === 'range') { expect(v, `${path}.${k}`).toBeGreaterThanOrEqual(d.min); expect(v, `${path}.${k}`).toBeLessThanOrEqual(d.max); }
        if (d?.type === 'choice') expect(d.options, `${path}.${k}`).toContain(v);
      }
      const sockets = registry.template(n.part, n.params).sockets.map((s) => s.def.id);
      for (const [id, c] of Object.entries(n.children ?? {})) {
        expect(sockets, `${n.part} has no socket called ${id}`).toContain(id);
        if (c) check(c, path ? `${path}/${id}` : id);
      }
    };
    check(bp.root, '');
    const poseIds = poses.map((p) => p.id), emblems = Object.keys(EMBLEMS);
    expect(poseIds, `no pose "${bp.pose}". There is ${poseIds.join(', ')}`).toContain(bp.pose);
    expect(emblems, `no emblem "${bp.emblem}". There is ${emblems.join(', ')}`).toContain(bp.emblem);
  });

  it('liveries are valid', () => {
    for (const { name, livery } of liveries) {
      expect(PATTERNS, name).toContain(livery.pattern);
      expect(SLOTS, `${name} paints colour slots that do not exist`).toEqual(expect.arrayContaining(Object.keys(livery.colors)));
      for (const [slot, hex] of Object.entries(livery.colors)) expect(hex, `${name}.${slot}`).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });

  it('pose ids are unique', () => { expect(new Set(poses.map((p) => p.id)).size).toBe(poses.length); });

  it('poses and swings move joints that exist', () => {
    const channels = new Set(registry.all().flatMap((p) => registry.template(p.id).bones.flatMap((b) => (b.joint ? [b.joint.channel] : []))));
    const missing = (where: string, ...maps: (object | undefined)[]) =>
      maps.flatMap((m) => Object.keys(m ?? {})).filter((k) => !channels.has(k.replace(/^[LR]\./, ''))).map((k) => `${where}: no part has a joint "${k}"`);
    expect([
      ...poses.flatMap((p) => missing(p.name, p.joints, p.plant?.channels, p.loop?.(0.3).joints)),
      ...swings.flatMap((s, i) => missing(`swing ${i}`, s.limb, s.body, s.rest)),
    ]).toEqual([]);
  });

  it('swings have a value for every key, and suit blades that exist', () => {
    const styles = new Set(registry.all().flatMap((p) => registry.template(p.id).fx.flatMap((f) => (f.def.shot === 'slash' ? [f.def.style] : []))));
    for (const [i, s] of swings.entries()) {
      const n = s.at?.length ?? Object.values(s.limb)[0]!.length, hits = [s.hit].flat();
      for (const track of [s.limb, s.body ?? {}, s.rest ?? {}].flatMap((m) => Object.values(m))) expect(track.length, `swing ${i}`).toBe(n);
      if (s.turn) expect(s.turn.length, `swing ${i}`).toBe(n);
      if (s.at) { expect([s.at[0], s.at.at(-1)], `swing ${i} starts at 0 and ends at 1`).toEqual([0, 1]); expect([...s.at].sort((a, b) => a - b)).toEqual(s.at); }
      expect(hits.every((h, k) => h > 0 && h < 1 && h > (hits[k - 1] ?? 0)), `swing ${i} comes through in the right order`).toBe(true);
      if (s.style) expect(styles, `no blade has the style "${s.style}"`).toContain(s.style);
    }
    if (swings.length) for (const style of styles) expect(swings.some((s) => !s.style || s.style === style), `no swing suits "${style}"`).toBe(true);
  });

  it('poses suit kinds and tags that exist', () => {
    const words = new Set([...kinds, ...registry.all().flatMap((p) => p.tags ?? [])]);
    expect(poses.flatMap((p) => (p.suits ?? []).filter((w) => !words.has(w)).map((w) => `${p.name}: no part has the kind or tag "${w}"`))).toEqual([]);
  });
});
