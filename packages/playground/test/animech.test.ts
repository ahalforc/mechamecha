import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { resolve, totalStats, type BlueprintNode } from '#engine';
import { wilds } from '../src/content/beasts.ts';
import { clips, set, type Move, type Wild } from '../src/content/melee.ts';
import { AnimechPilot } from '../src/game/animech.ts';
import { hullOf } from '../src/game/hull.ts';
import { natureOf } from '../src/game/melee.ts';
import { loosen, tune, type Controls } from '../src/game/pilot.ts';
import type { View } from '../src/game/view.ts';
import { World } from '../src/game/world.ts';
import { STYLES as WILDS } from '../src/models/animech/content/swings.ts';
import { catalogues } from '../src/roster.ts';

const { presets } = catalogues.animech, V = THREE.Vector3;
const middle = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length;
/** Seconds of the main guns that a second of this is worth, if every blow lands. */
const worth = (run: readonly Move[]) => run.reduce((a, m) => a + m.power, 0) / run.reduce((a, m) => a + m.next, 0);

/** As much of a screen as a pilot needs who is only here to move. */
const view = {
  time: 0, camera: new THREE.PerspectiveCamera(), shared: { hull: new THREE.MeshBasicMaterial(), fx: {}, warm: new Map(), renderer: { properties: { has: () => false } } },
  palette: { color: () => new V(1, 1, 1) }, enter() {}, leave() {}, strip() {}, coat: () => ({ rowOf: () => 0, color: () => new V(1, 1, 1) }), skins: { wrap: () => ({ mesh: {} }), drop() {} },
} as unknown as View;
const plain = { height: () => 0, floor: () => 0, collide: () => false } as unknown as World;
/** Nothing but ground, and a wall that is 14 high and starts at z = 30. */
const walled = { height: () => 0, floor: (_x: number, z: number, y: number) => (z > 30 && y > 13.4 ? 14 : 0), collide: (p: THREE.Vector3, r: number) => { if (p.y > 13.4 || p.z < 30 - r) return false; p.z = 30 - r; return true; } } as unknown as World;
/** A slope that goes up by one metre in three. */
const hill = { height: (_x: number, z: number) => z / 3, floor: (_x: number, z: number) => z / 3, collide: () => false } as unknown as World;

const STILL: Controls = { x: 0, z: 0, up: false, down: false, boost: false, dash: false, jump: false, yaw: 0, pitch: 0, busy: false }, AIM = new V(0, 5, 200);
/** Holds the same keys for a while. `press` are those that go down in the first frame. */
function hold(p: AnimechPilot, seconds: number, keys: Partial<Controls>, press: Partial<Controls> = {}, world = plain, each: () => void = () => {}, aim = AIM) {
  for (let i = 0, n = Math.round(seconds * 60); i < n; i++) {
    p.move(1 / 60, { ...STILL, ...keys, ...(i ? {} : press) }, world, aim);
    p.actor.update(1 / 60, i / 60, { deploy: 1, aim, throttle: p.throttle, power: 1, idle: true });
    p.placeBalls(); each();
  }
}
const animal = (name: string) => { const p = new AnimechPilot(view, presets.find((b) => b.name === name)!, () => {}, 8); hold(p, 0.2, {}); return p; };
const pace = (p: AnimechPilot) => Math.hypot(p.vel.x, p.vel.z);
/** Radians between where it faces and `yaw`. */
const off = (p: AnimechPilot, yaw: number) => Math.abs(Math.atan2(Math.sin(p.heading - yaw), Math.cos(p.heading - yaw)));

describe('the factory builds', () => {
  const numbers = (craft: 'mecha' | 'animech') => catalogues[craft].presets.map((bp) => tune(craft, totalStats(catalogues[craft].registry, resolve(catalogues[craft].registry, loosen(bp.root)))));
  const mechs = numbers('mecha'), animals = numbers('animech');

  it('have every animal that was asked for', () => {
    const roots = new Set(presets.map((p) => p.root.part));
    for (const id of ['lion', 'tiger', 'raptor', 'pterodactyl', 'tyrant', 'elephant', 'rhino']) expect(roots, id).toContain(`beast.${id}`);
  });

  it('are about as tough and strong as mechs, and faster', () => {
    const than = (of: 'hp' | 'damage' | 'speed') => middle(animals.map((t) => t[of])) / middle(mechs.map((t) => t[of]));
    expect(than('hp')).toBeGreaterThan(0.85); expect(than('hp')).toBeLessThan(1.25);
    expect(than('damage')).toBeGreaterThan(0.8); expect(than('damage')).toBeLessThan(1.2);
    expect(than('speed')).toBeGreaterThan(1.15);
  });

  it('are all there: an elephant takes the most, a raptor runs the fastest', () => {
    const of = (name: string) => animals[presets.findIndex((p) => p.name === name)]!;
    expect(of('GREY PARLIAMENT').hp).toBeGreaterThan(of('KNIFE RAPTOR').hp * 1.4); expect(of('KNIFE RAPTOR').speed).toBeGreaterThan(of('GREY PARLIAMENT').speed * 1.3);
    expect(of('OLD TYRANT').damage).toBeGreaterThan(of('SKYHOOK').damage * 1.2);
  });

  it.each(presets.map((p) => p.name))('%s has a hull that covers it from the hips to the head, and turns with it', (name) => {
    const p = animal(name), { machine: { low, high } } = p, balls = hullOf('animech', low, high);
    expect(balls.length).toBeGreaterThanOrEqual(3); expect(balls.length).toBeLessThanOrEqual(5);
    for (const { at, r } of balls) { expect(at.y - r).toBeGreaterThan(-0.5); expect(at.z + r).toBeLessThan(high[2] + 0.5); expect(at.z - r).toBeGreaterThan(low[2]); }
    const nose = p.balls.at(-1)!.p.clone(); expect(nose.z).toBeGreaterThan(1.5);
    p.heading = Math.PI / 2; p.placeBalls(); expect(p.balls.at(-1)!.p.x).toBeCloseTo(nose.z, 3);
  });
});

describe('an animal runs', () => {
  it('nose first, wherever the camera looks', () => {
    const p = animal('SUNMANE');
    hold(p, 1, { x: 1 }); expect(Math.abs(p.vel.x)).toBeGreaterThan(p.tuning.speed * 0.9); expect(off(p, Math.atan2(p.vel.x, p.vel.z))).toBeLessThan(0.1);
    hold(p, 1, { z: -1 }); expect(p.vel.z).toBeLessThan(-p.tuning.speed * 0.9); expect(off(p, Math.PI)).toBeLessThan(0.1);
  });

  it('almost twice as fast in a gallop, for free', () => {
    const p = animal('STRIPE TAX');
    hold(p, 0.4, { z: 1, boost: true }, { dash: true }); hold(p, 8, { z: 1, boost: true });
    expect(pace(p)).toBeGreaterThan(p.tuning.speed * 1.75); expect(p.energy).toBe(100); expect(p.rush).toBeGreaterThan(0.9);
  });

  it('with its feet on the ground, give or take a bound', () => {
    for (const { name } of presets) {
      const p = animal(name), feet: number[] = [];
      hold(p, 1.5, { z: 1 });
      hold(p, 1.5, { z: 1 }, {}, plain, () => feet.push(p.actor.unit['lowest']((i) => /leg$/.test(i.def.kind))));
      expect(p.grounded, name).toBe(true); expect(p.pos.y).toBe(0);
      expect(Math.min(...feet), name).toBeGreaterThan(-0.9); expect(Math.max(...feet), name).toBeLessThan(1.4); expect(middle(feet), name).toBeLessThan(0.6);
    }
  });

  it('turned towards its target while it fires, but no further than its way allows', () => {
    const p = animal('SUNMANE'), side = new V(400, 5, 0);
    hold(p, 1.2, { z: 1, busy: true }, {}, plain, () => {}, side); expect(p.heading).toBeGreaterThan(0.7); expect(p.heading).toBeLessThan(1.1);
    hold(p, 1.2, { busy: true }, {}, plain, () => {}, side); expect(off(p, Math.atan2(400 - p.pos.x, -p.pos.z))).toBeLessThan(0.1);
  });

  it('backwards when its target is behind its way, and slower', () => {
    const p = animal('SUNMANE'); hold(p, 1.5, { z: -1, busy: true });
    expect(p.vel.z).toBeLessThan(-5); expect(pace(p)).toBeLessThan(p.tuning.speed * 0.85); expect(off(p, 0)).toBeLessThan(0.2);
  });

  it('along a slope, not into it', () => {
    const p = animal('SUNMANE'); hold(p, 1.5, { z: 1 }, {}, hill);
    expect(p.pos.y).toBeCloseTo(p.pos.z / 3, 1); expect(p.actor.pose.attitude![0]).toBeLessThan(-10);
  });

  it('into a wall with its nose, not through it', () => {
    const p = animal('SUNMANE'); let far = 0;
    hold(p, 3, { z: 1, boost: true }, { dash: true }, walled, () => { if (p.pos.y < 13) far = Math.max(far, p.pos.z + Math.cos(p.heading) * 3); });
    expect(far).toBeGreaterThan(24); expect(far).toBeLessThan(30);
  });

  it('not through houses, even flat out in a real city', () => {
    const w = new World(null); w.build({ sector: 'tokyo', seed: 'tokyo-x-1' });
    for (let a = 0; a < 8; a++) {
      const p = animal('PACK LEADER'), yaw = (a / 8) * Math.PI * 2; p.pos.y = w.height(0, 0);
      for (let i = 0; i < 5; i++) hold(p, 0.5, { z: 1, boost: true, yaw }, { dash: true }, w, () => { const q = p.pos.clone(); expect(w.collide(q, 1.9) ? q.distanceTo(p.pos) : 0, `${a}`).toBeLessThan(0.3); });
    }
  });
});

describe('an animal leaps', () => {
  const top = (p: AnimechPilot, seconds: number, keys: Partial<Controls> = {}) => { let y = 0; hold(p, seconds, { up: true, ...keys }, { jump: true }, plain, () => { y = Math.max(y, p.pos.y); }); hold(p, 2, keys, {}, plain, () => { y = Math.max(y, p.pos.y); }); return y; };

  it('and a light one higher than a heavy one', () => { expect(top(animal('PACK LEADER'), 0.24)).toBeGreaterThan(top(animal('GREY PARLIAMENT'), 0.24) * 1.4); });

  it('far out of a gallop', () => {
    const p = animal('STRIPE TAX'); hold(p, 1, { z: 1, boost: true }); const from = p.pos.z;
    hold(p, 0.1, { z: 1, boost: true, up: true }, { jump: true }); expect(p.grounded).toBe(false);
    for (let i = 0; i < 120 && !p.grounded; i++) hold(p, 1 / 60, { z: 1, boost: true });
    expect(p.pos.z - from).toBeGreaterThan(25);
  });

  it('and stays up on boosters for a while, but not for good and not to the clouds', () => {
    const p = animal('SUNMANE'); let y = 0;
    hold(p, 20, { up: true }, { jump: true }, plain, () => { y = Math.max(y, p.pos.y); });
    expect(y).toBeGreaterThan(18); expect(y).toBeLessThan(48);
  });

  it('off a wall', () => {
    const p = animal('KNIFE RAPTOR'); hold(p, 2.2, { z: 1, boost: true }, {}, walled);
    hold(p, 0.05, { z: 1, up: true }, { jump: true }, walled); hold(p, 0.3, { z: 1 }, {}, walled);
    hold(p, 0.05, { z: 1, up: true }, { jump: true }, walled); expect(p.vel.z).toBeLessThan(-5); expect(p.vel.y).toBeGreaterThan(10);
  });

  it('in a pounce: over the ground if it is light, along it if it is not, and it costs energy', () => {
    const cat = animal('STRIPE TAX'), hulk = animal('GREY PARLIAMENT'); let high = 0, low = 0;
    hold(cat, 0.25, { z: 1 }, { dash: true }, plain, () => { high = Math.max(high, cat.pos.y); }); hold(hulk, 0.25, { z: 1 }, { dash: true }, plain, () => { low = Math.max(low, hulk.pos.y); });
    expect(high).toBeGreaterThan(0.6); expect(low).toBe(0); expect(cat.pos.z).toBeGreaterThan(hulk.pos.z); expect(cat.energy).toBeLessThan(100); expect(cat.dashes).toBe(1);
  });
});

describe('with wings', () => {
  it('only those that have some', () => { expect(animal('SKYHOOK').winged).toBe(true); expect(animal('GRIFFIN CLAUSE').winged).toBe(true); expect(animal('SUNMANE').winged).toBe(false); expect(animal('OLD TYRANT').winged).toBe(false); });

  it('it climbs, and glides for free', () => {
    const p = animal('SKYHOOK'); hold(p, 3, { z: 1, up: true }, { jump: true }); const { y } = p.pos; expect(y).toBeGreaterThan(25);
    hold(p, 0.6, { z: 1 }); const { energy } = p, from = p.pos.clone(); hold(p, 3, { z: 1 });
    expect(p.energy).toBeGreaterThanOrEqual(energy); expect(from.y - p.pos.y).toBeLessThan(12); expect(p.pos.z - from.z).toBeGreaterThan(50);
  });

  it('flies to where the camera looks, and never out of the sky', () => {
    const p = animal('SKYHOOK'); let y = 0; hold(p, 0.5, { up: true }, { jump: true }); hold(p, 1.2, { z: 1, boost: true, pitch: -0.5 });
    expect(p.flying).toBe(true); expect(p.vel.length()).toBeGreaterThan(p.tuning.speed * 1.9); expect(p.vel.y).toBeGreaterThan(8);
    hold(p, 8, { z: 1, boost: true, up: true, pitch: -0.9 }, {}, plain, () => { y = Math.max(y, p.pos.y); }); expect(y).toBeLessThan(80);
  });

  it('carries them folded on the ground, and is not measured by them', () => { const p = animal('SKYHOOK'); expect(p.box.max.x - p.box.min.x).toBeLessThan(15); });
});

describe.each(WILDS.map((s) => [s, set(wilds[s])] as const))('fighting with a %s', (_, moves) => {
  it('has something for every situation', () => {
    expect(moves.light.length).toBeGreaterThanOrEqual(3); expect(moves.heavy.length).toBeGreaterThanOrEqual(3); expect(moves.air.length).toBeGreaterThanOrEqual(2);
    const names = [...moves.light, ...moves.heavy, ...moves.air, moves.airHeavy, moves.dash, moves.rise, moves.dive].map((m) => m.name);
    expect(new Set(names).size, `two moves share a name: ${names.join(', ')}`).toBe(names.length);
  });

  it('is a matter of the whole body, strikes as often as its clips come through, and is done before the next move', () => {
    for (const m of moves.all) {
      const { hit, limb, relative } = clips[m.clip], hits = [hit].flat();
      expect(relative, m.name).toBe(true); expect(Object.keys(limb), m.name).toHaveLength(0);
      expect(m.blows.length, m.name).toBe(hits.length);
      if (m !== moves.dive) expect(hits.at(-1)! * m.time, `${m.name} is cut off`).toBeLessThan(m.next);
    }
  });

  it('is worth about as much as a weapon in a hand', () => {
    for (const run of [moves.light, moves.air]) { expect(worth(run)).toBeGreaterThan(2.5); expect(worth(run)).toBeLessThan(3.7); }
    for (const m of [...moves.heavy, moves.airHeavy]) { expect(worth([m]), m.name).toBeGreaterThan(3); expect(worth([m]), m.name).toBeLessThan(4.4); }
  });
});

describe('the joints of a build', () => {
  const set = (n: BlueprintNode, name: string): number => Object.keys(n.joints ?? {}).filter((k) => k === name).length + Object.values(n.children ?? {}).reduce((a, c) => a + (c ? set(c, name) : 0), 0);
  it('stay as they were set on the scythe of a mech, although an animal has some of the same name', () => {
    for (const name of ['OSSIARCH', 'NOCTURNE']) { const bp = catalogues.mecha.presets.find((p) => p.name === name)!; expect(set(bp.root, 'headRoll')).toBeGreaterThan(0); expect(set(loosen(bp.root), 'headRoll'), name).toBe(set(bp.root, 'headRoll')); }
  });
  it('are free on an animal wherever its gait needs them', () => {
    const bp = structuredClone(presets[0]!); bp.root.joints = { ...bp.root.joints, chest: 20, headRoll: 10 };
    expect(set(loosen(bp.root), 'chest')).toBe(0); expect(set(loosen(bp.root), 'headRoll')).toBe(0);
  });
});

describe('what an animal fights with', () => {
  const lead = (name: string) => { const p = animal(name); return natureOf(p.actor.unit.instances.flatMap((inst) => inst.fx.filter((f) => f.def.shot === 'slash').map((mount) => ({ mount, size: Number(mount.def.len) })))).style; };
  it('follows from what it has grown', () => {
    const known: [string, Wild][] = [['STRIPE TAX', 'fang'], ['KNIFE RAPTOR', 'talon'], ['SKYHOOK', 'wing'], ['OLD TYRANT', 'fang'], ['GREY PARLIAMENT', 'tusk'], ['RED CARD', 'horn'], ['THREE SPEARS', 'horn'], ['SUNDIAL', 'tail'], ['CLOSING TIME', 'tail']];
    for (const [name, style] of known) expect(lead(name), name).toBe(style);
  });
  it('is its head if there is nothing else', () => { expect(natureOf([])).toEqual({ style: 'horn', lead: -1 }); });
});
