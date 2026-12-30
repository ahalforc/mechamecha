import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { resolve, totalStats, walk, type Blueprint, type BlueprintNode } from '#engine';
import { ExoPilot } from '../src/game/exo.ts';
import { hullOf } from '../src/game/hull.ts';
import { MIGHT, MechPilot, loosen, tune, type Controls } from '../src/game/pilot.ts';
import { supplyOf } from '../src/game/power.ts';
import type { View } from '../src/game/view.ts';
import { World } from '../src/game/world.ts';
import { catalogues, randomBuild } from '../src/roster.ts';

const { registry, presets } = catalogues.exo, V = THREE.Vector3;
const rootOf = (bp: Blueprint) => resolve(registry, loosen(bp.root));
const middle = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length;

/** As much of a screen as a pilot needs who is only here to move. */
const view = {
  time: 0, camera: new THREE.PerspectiveCamera(), shared: { hull: new THREE.MeshBasicMaterial(), fx: {}, warm: new Map(), renderer: { properties: { has: () => false } } },
  palette: { color: () => new V(1, 1, 1) }, enter() {}, leave() {}, strip() {}, coat: () => ({ rowOf: () => 0, color: () => new V(1, 1, 1) }), skins: { wrap: () => ({ mesh: {} }), drop() {} },
} as unknown as View;
const plain = { pull: 1, height: () => 0, floor: () => 0, collide: () => false } as unknown as World;
/** Nothing but ground, and a wall that is 14 high and starts at z = 20. */
const walled = { pull: 1, height: () => 0, floor: (_x: number, z: number, y: number) => (z > 20 && y > 13.4 ? 14 : 0), collide: (p: THREE.Vector3, r: number) => { if (p.y > 13.4 || p.z < 20 - r) return false; p.z = 20 - r; return true; } } as unknown as World;

const STILL: Controls = { x: 0, z: 0, up: false, down: false, boost: false, dash: false, jump: false, yaw: 0, pitch: 0, busy: false }, AIM = new V(0, 1, 90);
/** Holds the same keys for a while. `press` are those that go down in the first frame. */
function hold(p: MechPilot, seconds: number, keys: Partial<Controls>, press: Partial<Controls> = {}, world = plain, each: () => void = () => {}) {
  for (let i = 0, n = Math.round(seconds * 60); i < n; i++) { p.move(1 / 60, { ...STILL, ...keys, ...(i ? {} : press) }, world, AIM); each(); }
}
const exo = (i = 0) => { const p = new ExoPilot(view, presets[i]!, () => {}, 8); hold(p, 0.1, {}); return p; };
const pace = (p: MechPilot) => Math.hypot(p.vel.x, p.vel.z);

describe('the core', () => {
  it('feeds every gun of the factory builds', () => {
    for (const bp of presets) { const s = supplyOf(registry, rootOf(bp)); expect(s.cold.size, bp.name).toBe(0); expect(s.used).toBe(s.asked); expect(s.used).toBeLessThanOrEqual(s.output); }
  });

  it('leaves guns cold that it cannot feed, and those are worth nothing', () => {
    // The heaviest build on the smallest core.
    const small = registry.fitting(['core']).reduce((a, b) => ((a.stats?.output ?? 0) < (b.stats?.output ?? 0) ? a : b)), heavy = presets.reduce((a, b) => (supplyOf(registry, rootOf(a)).asked > supplyOf(registry, rootOf(b)).asked ? a : b));
    const swap = (n: BlueprintNode): BlueprintNode => ({ ...n, children: Object.fromEntries(Object.entries(n.children ?? {}).map(([k, c]) => [k, k === 'core' ? { part: small.id } : c && swap(c)])) }), root = rootOf({ ...heavy, root: swap(heavy.root) });
    const s = supplyOf(registry, root), guns = [...walk(root)].filter((n) => registry.get(n.node.part)?.kind === 'gun');
    expect(s.output).toBe(small.stats!.output);
    expect(s.asked).toBeGreaterThan(s.output);
    expect(s.used).toBeLessThanOrEqual(s.output);
    expect(s.cold.size).toBeGreaterThan(0); expect(s.cold.size).toBeLessThan(guns.length);
    for (const path of s.cold) expect(guns.map((n) => n.path)).toContain(path);
    expect(tune('exo', s.stats).damage).toBeLessThan(tune('exo', totalStats(registry, root)).damage);
  });

  it('never gives more than it has, whatever is hung around it', () => {
    for (let i = 0; i < 40; i++) { const s = supplyOf(registry, rootOf(randomBuild('exo', `x${i}`))); expect(s.used).toBeLessThanOrEqual(s.output); }
  });

  it('is what guns hang on: nothing else in the hands of an exo shoots', () => {
    for (const bp of presets) for (const n of walk(rootOf(bp))) {
      const kind = registry.get(n.node.part)!.kind, shoots = registry.template(n.node.part, n.node.params).fx.some((f) => f.def.kind === 'muzzle' && f.def.shot !== 'slash');
      if (shoots) expect(kind, `${bp.name} ${n.path}`).toBe('gun');
      if (kind === 'gun') expect(n.path).toMatch(/mount[123]\.[LR]$/);
    }
  });
});

describe('an exo next to a mech', () => {
  const mechs = catalogues.mecha.presets.map((bp) => tune('mecha', totalStats(catalogues.mecha.registry, resolve(catalogues.mecha.registry, loosen(bp.root))))), exos = presets.map((bp) => tune('exo', supplyOf(registry, rootOf(bp)).stats));

  it('has far less integrity, weak guns, a strong blade and more speed', () => {
    expect(middle(exos.map((t) => t.hp))).toBeLessThan(middle(mechs.map((t) => t.hp)) * 0.65);
    const punch = middle(exos.map((t) => t.damage)) / middle(mechs.map((t) => t.damage));
    // Its guns are weak. What it holds in its hands cuts about as deep as what a mech swings.
    expect(punch).toBeGreaterThan(0.4); expect(punch).toBeLessThan(0.6);
    const cut = (punch * MIGHT.exo) / MIGHT.mecha; expect(cut).toBeGreaterThan(0.8); expect(cut).toBeLessThan(1.1);
    expect(middle(exos.map((t) => t.speed))).toBeGreaterThan(middle(mechs.map((t) => t.speed)) * 1.2);
  });

  it('is about twice as tall as a person, and hard to hit', () => {
    for (let i = 0; i < presets.length; i++) {
      const p = exo(i), { machine: { low, high } } = p;
      expect(p.size.y / 0.62, p.bp.name).toBeGreaterThan(1.7); expect(p.size.y / 0.62, p.bp.name).toBeLessThan(2.9);
      for (const { r } of hullOf('exo', low, high)) expect(r).toBeLessThan(0.45);
    }
  });
});

describe('an exo moves', () => {
  it('at full speed after a few steps, and stops as quickly', () => {
    const p = exo();
    hold(p, 0.2, { z: 1 }); expect(pace(p)).toBeGreaterThan(p.tuning.speed * 0.9);
    hold(p, 0.25, {}); expect(pace(p)).toBeLessThan(p.tuning.speed * 0.1);
  });

  it('through a turn without losing speed', () => {
    const p = exo();
    hold(p, 0.5, { z: 1 }); const before = pace(p); let least = before;
    hold(p, 0.3, { x: 1 }, {}, plain, () => { least = Math.min(least, pace(p)); });
    expect(least).toBeGreaterThan(before * 0.93); expect(Math.abs(p.vel.x)).toBeGreaterThan(before * 0.95);
  });

  it('in a dash that flows into a sprint, or ends where the key is let go', () => {
    const on = exo(), off = exo();
    hold(on, 0.15, { z: 1, boost: true }, { dash: true }); expect(on.pos.z).toBeGreaterThan(9);
    hold(on, 1, { z: 1, boost: true }); expect(pace(on)).toBeGreaterThan(on.tuning.speed * 1.9);
    hold(off, 0.05, { z: 1, boost: true }, { dash: true }); hold(off, 0.45, {}); expect(pace(off)).toBeLessThan(2);
  });

  it('for free on the ground, however long it sprints', () => { const p = exo(); hold(p, 0.2, { z: 1, boost: true }, { dash: true }); hold(p, 8, { z: 1, boost: true }); expect(p.energy).toBe(100); });

  it('higher the longer the jump key is held, and once more in the air', () => {
    const top = (seconds: number, again = false) => { const p = exo(); let y = 0; const see = () => { y = Math.max(y, p.pos.y); }; hold(p, seconds, { up: true }, { jump: true }, plain, see); if (again) { hold(p, 0.1, {}, {}, plain, see); hold(p, 0.1, { up: true }, { jump: true }, plain, see); } hold(p, 0.7, {}, {}, plain, see); return y; };
    expect(top(0.05)).toBeGreaterThan(1); expect(top(0.25)).toBeGreaterThan(top(0.05) * 1.3); expect(top(0.25, true)).toBeGreaterThan(top(0.25) * 1.4);
  });

  it('off the ground when the jump comes a little too early', () => {
    const p = exo(); p.pos.y = 0.9; p.grounded = false; p.energy = 0; // nothing left for a hop in the air
    hold(p, 0.01, {}); p.vel.y = -9; p.energy = 0;
    hold(p, 0.12, { up: true }, { jump: true }); expect(p.vel.y).toBeGreaterThan(5);
  });

  it('to where the camera looks once it flies, until the energy is gone', () => {
    const p = exo();
    hold(p, 0.2, { up: true }, { jump: true }); hold(p, 0.8, { z: 1, boost: true, pitch: -0.5 }, { dash: true });
    expect(p.flying).toBe(true); expect(p.vel.length()).toBeGreaterThan(p.tuning.speed * 2.4); expect(p.vel.y).toBeGreaterThan(12);
    hold(p, 12, { z: 1, boost: true, pitch: 0 }); expect(p.flying).toBe(false);
  });

  it('along the ground in a slide that keeps its speed, and out of it even faster', () => {
    const p = exo();
    hold(p, 0.15, { z: 1, boost: true }, { dash: true }); hold(p, 0.5, { z: 1, boost: true }); const before = pace(p);
    hold(p, 0.4, { z: 1, boost: true, down: true }); expect(p.sliding).toBe(true); expect(pace(p)).toBeGreaterThan(before * 0.75);
    const slid = pace(p); hold(p, 0.02, { z: 1, boost: true, down: true, up: true }, { jump: true }); expect(pace(p)).toBeGreaterThan(slid * 1.1);
  });

  it('up a wall and over the top, but never through it', () => {
    const p = exo(); let far = 0, high = 0;
    hold(p, 0.3, { z: 1, boost: true }, { dash: true }, walled, () => { if (p.pos.y < 13) far = Math.max(far, p.pos.z); });
    hold(p, 1.2, { z: 1, boost: true }, {}, walled, () => { if (p.pos.y < 13) far = Math.max(far, p.pos.z); high = Math.max(high, p.pos.y); });
    expect(far).toBeLessThan(20); expect(high).toBeGreaterThan(14); expect(p.pos.z).toBeGreaterThan(20);
  });

  it('off a wall with a kick', () => {
    const p = exo(); hold(p, 0.5, { z: 1, boost: true }, { dash: true }, walled);
    hold(p, 0.05, { z: 1, boost: true, up: true }, { jump: true }, walled);
    expect(p.vel.z).toBeLessThan(-3); expect(p.vel.y).toBeGreaterThan(12);
  });

  it('stands on the landing pad, not in it, and has to go round or over the crates', () => {
    const w = new World(null).build();
    const p = exo(); p.pos.y = 0.35; hold(p, 0.5, {}, {}, w); expect(p.pos.y).toBeCloseTo(0.275, 2);
    // The crates stand at 45 degrees and every quarter turn from there, 21.4 from the middle.
    for (const quarter of [0, 1, 2, 3]) {
      const yaw = Math.PI / 4 + (quarter * Math.PI) / 2, q = exo(); q.pos.y = 0.35;
      hold(q, 0.8, { z: 1, yaw }, {}, w); hold(q, 0.8, { z: 1, yaw }, {}, w);
      expect(Math.hypot(q.pos.x, q.pos.z), `crate ${quarter}`).toBeLessThan(21.42 - 1.02); expect(Math.hypot(q.pos.x, q.pos.z)).toBeGreaterThan(18);
    }
    // To a mech none of that is there.
    const at = Math.SQRT1_2 * 21.42, there = p.pos.clone().set(at, 0, at);
    expect(w.floor(0, 0, 0)).toBe(0); expect(w.collide(there.clone(), 1.5)).toBeNull(); expect(w.collide(there.clone(), 0.42, true)).not.toBeNull();
    expect(w.floor(at, at, 2, true)).toBeCloseTo(1.635, 2);
  });

  it('not through houses, even flat out in a real city', () => {
    const w = new World(null).build();
    for (let a = 0; a < 12; a++) {
      const p = exo(), yaw = (a / 12) * Math.PI * 2; p.pos.y = w.height(0, 0);
      for (let i = 0; i < 6; i++) hold(p, 0.4, { z: 1, boost: true, yaw }, { dash: true }, w, () => { const q = p.pos.clone(); expect(w.collide(q, 0.36) ? q.distanceTo(p.pos) : 0, `${a}`).toBeLessThan(0.12); });
    }
  });
});
