import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { resolve, totalStats } from '#engine';
import { giants } from '../src/content/giants.ts';
import { GIANTS, clips, movesets, set, type Giant, type Move } from '../src/content/melee.ts';
import { DreadmechPilot } from '../src/game/dreadmech.ts';
import { hullOf } from '../src/game/hull.ts';
import { mightOf } from '../src/game/melee.ts';
import { MechPilot, loosen, tune, type Controls } from '../src/game/pilot.ts';
import type { View } from '../src/game/view.ts';
import { World } from '../src/game/world.ts';
import { SIZE, catalogues } from '../src/roster.ts';

const { presets } = catalogues.dreadmech, V = THREE.Vector3;
const middle = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length;
/** Seconds of the main guns that a second of this is worth, if every blow lands. */
const worth = (run: readonly Move[]) => run.reduce((a, m) => a + m.power, 0) / run.reduce((a, m) => a + m.next, 0);

/** As much of a screen as a pilot needs who is only here to move. */
const view = {
  time: 0, camera: new THREE.PerspectiveCamera(), shared: { hull: new THREE.MeshBasicMaterial(), fx: {}, warm: new Map(), renderer: { properties: { has: () => false } } },
  palette: { color: () => new V(1, 1, 1) }, enter() {}, leave() {}, strip() {}, coat: () => ({ rowOf: () => 0, color: () => new V(1, 1, 1) }), skins: { wrap: () => ({ mesh: {} }), drop() {} },
} as unknown as View;
const plain = { pull: 1, height: () => 0, floor: () => 0, collide: () => false, solidAt: () => null } as unknown as World;

const STILL: Controls = { x: 0, z: 0, up: false, down: false, boost: false, dash: false, jump: false, yaw: 0, pitch: 0, busy: false }, AIM = new V(0, 5, 200);
/** Holds the same keys for a while. `press` are those that go down in the first frame. */
function hold(p: MechPilot, seconds: number, keys: Partial<Controls>, press: Partial<Controls> = {}, world = plain, each: () => void = () => {}) {
  for (let i = 0, n = Math.round(seconds * 60); i < n; i++) {
    p.move(1 / 60, { ...STILL, ...keys, ...(i ? {} : press) }, world, AIM);
    p.actor.update(1 / 60, i / 60, { deploy: 1, aim: AIM, throttle: p.throttle, power: 1, idle: true });
    p.placeBalls(); each();
  }
}
const giant = (name: string) => { const p = new DreadmechPilot(view, presets.find((b) => b.name === name)!, () => {}, 8); hold(p, 0.2, {}); return p; };
const mech = () => { const p = new MechPilot(view, catalogues.mecha.presets[1]!, () => {}, 8); hold(p, 0.2, {}); return p; };
const pace = (p: MechPilot) => Math.hypot(p.vel.x, p.vel.z);

describe('the factory builds', () => {
  const numbers = (craft: 'mecha' | 'dreadmech' | 'exo') => catalogues[craft].presets.map((bp) => tune(craft, totalStats(catalogues[craft].registry, resolve(catalogues[craft].registry, loosen(bp.root)))));
  const mechs = numbers('mecha'), all = numbers('dreadmech');

  it('are far tougher, far stronger and slower than mechs, every one of them', () => {
    const most = (of: 'hp' | 'damage' | 'speed', list: typeof all) => Math.max(...list.map((t) => t[of])), least = (of: 'hp' | 'damage' | 'speed', list: typeof all) => Math.min(...list.map((t) => t[of]));
    expect(least('hp', all)).toBeGreaterThan(most('hp', mechs) * 1.4); expect(least('damage', all)).toBeGreaterThan(most('damage', mechs) * 0.95);
    expect(middle(all.map((t) => t.damage))).toBeGreaterThan(middle(mechs.map((t) => t.damage)) * 1.5); expect(middle(all.map((t) => t.speed))).toBeLessThan(middle(mechs.map((t) => t.speed)) * 0.75);
  });

  it('are as big as they should be: a mech reaches to their knees or a little higher', () => {
    const small = mech().size.y;
    expect(SIZE.dreadmech).toBeGreaterThan(SIZE.mecha * 2);
    for (const { name } of presets) { const { y } = giant(name).size; expect(y, name).toBeGreaterThan(small * 2); expect(y, name).toBeLessThan(48); }
  });

  it.each(presets.map((p) => p.name))('%s has a hull from the feet to the head', (name) => {
    const { machine: { low, high } } = giant(name), balls = hullOf('dreadmech', low, high);
    expect(balls.length).toBe(5); expect(balls[0]!.at.y - balls[0]!.r).toBeLessThan(2); expect(balls.at(-1)!.at.y + balls.at(-1)!.r).toBeGreaterThan(high[1] * 0.85);
    for (const [i, { at, r }] of balls.entries()) if (i) expect(at.y - balls[i - 1]!.at.y).toBeLessThan(r * 2.2);
  });
});

describe('a dreadmech', () => {
  it('takes its time to start and to stop', () => {
    const p = giant('THE OLD FORT'), q = mech(); hold(p, 0.35, { z: 1 }); hold(q, 0.35, { z: 1 });
    expect(pace(p) / p.tuning.speed).toBeLessThan((pace(q) / q.tuning.speed) * 0.85);
    hold(p, 2.5, { z: 1 }); expect(pace(p)).toBeGreaterThan(p.tuning.speed * 0.9); hold(p, 0.2, {}); expect(pace(p)).toBeGreaterThan(p.tuning.speed * 0.25); hold(p, 2.5, {}); expect(pace(p)).toBeLessThan(0.3);
  });

  it('comes around slowly, a heavy one slower than a light one, and slower still in the middle of a blow', () => {
    const turn = (name: string, busy = 0) => { const p = giant(name); hold(p, 1, { yaw: 3 }, {}, plain, () => { p.rooted = busy; }); return p.heading; };
    expect(turn('WHITE PALADIN')).toBeLessThan(1.5); expect(turn('WHITE PALADIN')).toBeGreaterThan(turn('SEA WOLF') * 1.15);
    expect(turn('SEA WOLF')).toBeGreaterThan(0.5); expect(turn('SEA WOLF', 1)).toBeLessThan(turn('SEA WOLF') * 0.6);
    const p = giant('SEA WOLF'); hold(p, 5, { yaw: 2 }); expect(p.heading).toBeCloseTo(2, 1);
  });

  it('is slower to the side and backwards', () => {
    const go = (keys: Partial<Controls>) => { const p = giant('LONG WINTER'); hold(p, 3, keys); return pace(p) / p.tuning.speed; };
    expect(go({ z: 1 })).toBeGreaterThan(0.95); expect(go({ x: 1 })).toBeLessThan(0.85); expect(go({ z: -1 })).toBeLessThan(0.65);
  });

  it('keeps its feet on the ground', () => {
    for (const { name } of presets) {
      const p = giant(name), feet: number[] = []; hold(p, 1.5, { z: 1 }); hold(p, 2, { z: 1 }, {}, plain, () => feet.push(p.actor.unit['lowest']((i) => i.def.kind === 'leg')));
      expect(p.grounded, name).toBe(true); expect(Math.min(...feet), name).toBeGreaterThan(-2.4); expect(Math.max(...feet), name).toBeLessThan(3.2); expect(Math.abs(middle(feet)), name).toBeLessThan(1.4);
    }
  });

  it('charges where it faces, not where the camera looks, and pays for it', () => {
    const p = giant('BLACK RAMPART'), from = p.pos.clone(); hold(p, 0.8, { yaw: Math.PI / 2 }, { dash: true });
    expect(p.dashes).toBe(1); expect(p.energy).toBeLessThan(100); expect(p.pos.z - from.z).toBeGreaterThan(9); expect(Math.abs(p.pos.x - from.x)).toBeLessThan(p.pos.z - from.z);
    expect(p.charging).toBe(true); hold(p, 0.5, {}); expect(p.charging).toBe(false);
  });

  it('lifts off slowly, stays below its ceiling, and comes down hard', () => {
    for (const name of ['WHITE PALADIN', 'SEA WOLF']) {
      const p = giant(name); let y = 0, land = 0; hold(p, 1, { up: true }, { jump: true }); expect(p.pos.y, name).toBeLessThan(18); expect(p.pos.y, name).toBeGreaterThan(4);
      hold(p, 14, { up: true }, {}, plain, () => { y = Math.max(y, p.pos.y); }); expect(y, name).toBeGreaterThan(p.ceiling - 12); expect(y, name).toBeLessThan(p.ceiling + 4);
      p.events = []; hold(p, 8, { down: true }, {}, plain, () => { for (const e of p.events) if (e.kind === 'land') land = Math.max(land, e.force); }); expect(p.grounded, name).toBe(true); expect(land, name).toBeGreaterThan(0.8);
    }
  });

  it('walks through houses and leaves none of them standing', () => {
    const w = new World(null).build(), p = giant('GOLDEN STEVEDORE'); p.pos.y = w.height(0, 0);
    let last = p.pos.clone(), stuck = 0;
    for (const a of [0.4, 2.2]) hold(p, 14, { z: 1, yaw: a }, {}, w, () => { stuck = p.pos.distanceTo(last) < 0.02 ? stuck + 1 : 0; last = p.pos.clone(); expect(stuck).toBeLessThan(50); });
    expect(Math.hypot(p.pos.x, p.pos.z)).toBeGreaterThan(50);
  });
});

describe.each(GIANTS.map((s) => [s, set(giants[s])] as const))('fighting with a %s', (_, moves) => {
  it('has something for every situation', () => {
    expect(moves.light.length).toBeGreaterThanOrEqual(3); expect(moves.heavy.length).toBeGreaterThanOrEqual(3); expect(moves.air.length).toBeGreaterThanOrEqual(2);
    const names = [...moves.light, ...moves.heavy, ...moves.air, moves.airHeavy, moves.dash, moves.rise, moves.dive].map((m) => m.name);
    expect(new Set(names).size, `two moves share a name: ${names.join(', ')}`).toBe(names.length); expect(moves.rise.rise).toBe(0);
  });

  it('strikes as often as its clips come through, and is done before the next move', () => {
    for (const m of moves.all) {
      const hits = [clips[m.clip].hit].flat(); expect(m.clip).toMatch(/^dread\./); expect(m.blows.length, m.name).toBe(hits.length);
      if (m !== moves.dive) expect(hits.at(-1)! * m.time, `${m.name} is cut off`).toBeLessThan(m.next);
    }
  });

  it('is far slower than a mech with a great weapon, and each blow is worth far more', () => {
    const each = (run: readonly Move[], of: 'next' | 'power') => middle(run.map((m) => m[of]));
    expect(each(moves.light, 'next')).toBeGreaterThan(each(movesets.sword.light, 'next') * 1.6); expect(each(moves.light, 'power')).toBeGreaterThan(each(movesets.sword.light, 'power') * 1.6);
    expect(worth(moves.light)).toBeGreaterThan(2.5); expect(worth(moves.light)).toBeLessThan(3.8);
  });
});

describe('what a dreadmech fights with', () => {
  const lead = (name: string) => { const p = giant(name); return mightOf(p.actor.unit.instances.flatMap((inst) => inst.fx.filter((f) => f.def.shot === 'slash').map((mount) => ({ mount, size: Number(mount.def.len) })))).style; };
  it('follows from what it holds, and every way is used', () => { expect([...new Set(presets.map((p) => lead(p.name)))].sort()).toEqual(([...GIANTS] as Giant[]).sort()); });
  it('is its fists if there is nothing else', () => { expect(mightOf([])).toEqual({ style: 'crush', lead: -1 }); });
});
