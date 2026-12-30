import * as THREE from 'three';
import { resolve, type Blueprint } from '#engine';
import { marksOf } from '../src/content/kaiju.ts';
import { gripOn, powerOn, verdictOn } from '../src/content/matchups.ts';
import type { Species } from '../src/content/wildlife.ts';
import { Arsenal, outfit, type Gun, type Trigger, type Weapons } from '../src/game/arsenal.ts';
import { aura } from '../src/game/auras.ts';
import { board, walks } from '../src/game/board.ts';
import { Cues } from '../src/game/cues.ts';
import { DRIVE } from '../src/content/weapons.ts';
import { softness, type Foe } from '../src/game/foes.ts';
import { Game } from '../src/game/game.ts';
import { onFoot, type Ball } from '../src/game/hull.ts';
import { Melee } from '../src/game/melee.ts';
import { loosen, type Controls, type MechPilot, type ShipPilot } from '../src/game/pilot.ts';
import { Shots, type Shot } from '../src/game/shots.ts';
import { arm } from '../src/game/swarm.ts';
import type { View } from '../src/game/view.ts';
import type { World } from '../src/game/world.ts';
import { FLAG, VERSION, encodePlayer, type Cue, type Hit, type ToPlayer } from '../src/net/protocol.ts';
import { catalogues, type Craft } from '../src/roster.ts';
import { Battle, type Seat } from '../src/server/battle.ts';
import type { Beast } from '../src/server/beast.ts';

/**
 * The battle without a screen: the real server, the real weapons and the real attacks, and somebody simple at the stick.
 * `balance.ts` asks it who wins, how long that takes and what every weapon is worth.
 */

const V = THREE.Vector3, STEP = 1 / 40;
/** Swallows whatever is done to it. Stands in for sound, sparks and the camera. */
const nothing: never = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : nothing), apply: () => nothing, set: () => true }) as never;

/** The same dice every time. */
export function dice(seed: number) { let s = seed >>> 0; Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const coat = () => ({ rowOf: () => 0, color: () => new V(1, 1, 1) });
const viewOf = () => ({
  time: 0, camera: new THREE.PerspectiveCamera(), shared: { hull: new THREE.MeshBasicMaterial(), fx: {}, warm: new Map(), renderer: { properties: { has: () => false } } },
  palette: { color: () => new V(1, 1, 1) }, enter() {}, leave() {}, strip() {}, coat, skins: { wrap: () => ({ mesh: {} }), drop() {} }, sprites: nothing, spark() {},
  orb: { wrap: { point: (p: THREE.Vector3, to = new V()) => to.copy(p) } }, // so close to the ground it is flat
}) as unknown as View;

/** A monster of the server, as the weapons of a page want to see it. */
class Target {
  readonly balls: Ball[];
  readonly vel = new V();
  reach = 1;
  private marks: { at: THREE.Vector3; on: THREE.Object3D }[];
  private was = new V();
  readonly actor: Beast['body'];
  private sizes: number[];
  /** Whoever looks at it right now. What is hard to hit for one is easy for another. */
  craft: Craft = 'mecha';
  constructor(readonly beast: Beast) {
    const { kind, kaiju, body } = beast;
    this.actor = body;
    if (kaiju) { const marks = marksOf(body.unit); this.marks = marks; this.balls = marks.map((m) => ({ p: new V(), r: m.r * kaiju.scale, ...(m.weak ? { weak: true } : {}) })); }
    else { const { hits } = kind as Species; this.marks = hits.map(({ on, at }) => ({ at: new V(...at), on: body.joint(on)!.bone.object })); this.balls = hits.map(({ r, weak }) => ({ p: new V(), r, ...(weak ? { weak } : {}) })); }
    this.was.copy(beast.pos);
    this.sizes = this.balls.map((b) => b.r);
    this.look(0);
  }
  get id() { return this.beast.id; } get kind() { return this.beast.kind; } get kaiju() { return this.beast.kaiju; } get state() { return this.beast.state; } get move() { return this.beast.move; } get t() { return this.beast.t; }
  get spot() { return this.beast.spot; } get glow() { return this.beast.glow; } get pos() { return this.beast.pos; } get center() { return this.beast.center; } get hp() { return this.beast.hp / this.beast.max; }
  get strain() { return this.beast.strain; } get phase() { return this.beast.phase; } get soft() { return softness(this); }
  get power() { return powerOn(this.kind, this.craft); } get grip() { return gripOn(this.kind, this.craft); } get verdict() { return verdictOn(this.kind, this.craft); }
  get alive() { return this.beast.alive; }
  get solid() { return this.alive && !(this.state === 'arrive' && !this.kind.flies && this.t < 0.5); }
  point(name: string, x = 0, y = 0, z = 0) { return this.beast.point(name, x, y, z); }
  blinkWhite() {} stagger() {}
  for(craft: Craft) { this.craft = craft; this.balls.forEach((b, i) => { b.r = this.sizes[i]! * this.grip; }); }
  look(dt: number) {
    let r = 0;
    if (dt > 0) this.vel.lerp(this.was.subVectors(this.pos, this.was).divideScalar(dt), 1 - Math.exp(-12 * dt));
    this.was.copy(this.pos);
    this.marks.forEach(({ at, on }, i) => { const b = this.balls[i]!; b.p.copy(at).applyMatrix4(on.matrixWorld); b.r = this.sizes[i]! * this.grip; r = Math.max(r, b.p.distanceTo(this.center) + b.r); });
    this.reach = r;
  }
}

/** Something that stands there, or walks to and fro, and takes it. */
export interface Post { pos: THREE.Vector3; vel?: THREE.Vector3; r: number; weak?: boolean; boss?: boolean }
class Dummy {
  hurt = 0; hits = 0; alive = true; solid = true; readonly balls: Ball[]; readonly center: THREE.Vector3; readonly vel: THREE.Vector3; readonly pos: THREE.Vector3; readonly reach: number; readonly kind; readonly kaiju = null; readonly hp = 1; readonly state = 'chase';
  constructor(readonly id: number, readonly post: Post) {
    this.center = post.pos.clone(); this.pos = this.center; this.vel = post.vel?.clone() ?? new V(); this.reach = post.r; this.balls = [{ p: this.center, r: post.r, ...(post.weak ? { weak: true } : {}) }];
    this.kind = { hp: 1e9, radius: post.r, boss: post.boss ?? post.r > 4, id: 'post' };
  }
  readonly soft = 1; readonly power = 1; readonly grip = 1; readonly verdict = 'even'; readonly strain = 0; readonly phase = 0; readonly move = ''; readonly glow = new V(1, 1, 1);
  blinkWhite() {} stagger() {}
}

/* ---------------------------------- a page ----------------------------------- */

/** How somebody plays. `skill` is the share of attacks that they see coming in time. */
export interface Habits { skill: number; /** Metres they like to keep from a big one. */ keep: number; blades: boolean; guns: boolean; salvos: boolean; specials: boolean; weak: number }
export const HABITS: Habits = { skill: 0.7, keep: 40, blades: true, guns: true, salvos: true, specials: true, weak: 0.35 };

type Inner = Omit<Game, 'pilot' | 'arsenal'> & { pilot: MechPilot | ShipPilot; arsenal: Weapons; safe: number; slip: number; hitch: number; graze(): void; smoulder(dt: number): void; brood(dt: number): void; late: unknown[]; drop(at: THREE.Vector3, n: number): void; gatherCells(dt: number): void };
type Zone = { at: THREE.Vector3; r: number; age: number; life: number };
type Quake = { at: THREE.Vector3; r: number; max: number; speed: number; hit: boolean };
const STILL: Controls = { x: 0, z: 0, up: false, down: false, boost: false, dash: false, jump: false, yaw: 0, pitch: 0, busy: false };

/** One player: a real machine with its real weapons, on a page that draws nothing. */
export class Page {
  readonly g: Inner;
  readonly hits: Hit[] = [];
  /** Damage taken, in times the full integrity. */
  taken = 0;
  downs = 0;
  /** Seconds until it launches again. */
  away = 0;
  readonly time = { fight: 0, rooted: 0 };
  /** What hurt it, by the name of the attack. */
  readonly pain = new Map<string, number>();
  private seen = new Map<unknown, boolean>();
  private evade = { x: 0, z: 0, left: 0, dash: false, jump: false };
  private orbit = Math.random() < 0.5 ? 1 : -1;
  private turnIn = 3;
  private eyeOn = 0;
  private error = new V();
  private errorIn = 0;
  yaw = 0;

  constructor(readonly craft: Craft, bp: Blueprint, world: World, readonly habits: Habits = HABITS) {
    const view = viewOf(), g = Object.create(Game.prototype) as Inner, page = this;
    const put = (o: Record<string, unknown>) => { for (const [k, value] of Object.entries(o)) Object.defineProperty(g, k, { value, writable: true, configurable: true }); };
    put({
      mine: true, view, world, rig: { eye: new V(), dir: new V(0, 0, 1), shake() {}, swing() {}, push() {}, brace() {}, yaw: 0, pitch: 0 }, sound: nothing, effects: nothing, debris: nothing, climate: nothing, ran: new WeakMap(), foes: { live: [] as Foe[], get: () => undefined },
      me: 1, tags: [], hurts: [], cells: [], late: [], combo: 0, sync: 0, safe: 0, slip: 0, grudge: 0, cooling: 0, fires: new Map(), hitch: 0, marker: 0, markerWeak: false, reddened: 0, wave: { level: 1 }, ghosts: new Map(), aim: new V(0, 0, 60), lock: null, mode: 'fight', onBanner() {}, onNews() {},
      link: { say() {}, time: 0, hit: (id: number, amount: number, weak: boolean, x: number, y: number, z: number, shock: number) => page.hits.push([id, amount, weak ? 1 : 0, x, y, z, shock]), break() {} },
      fall: () => { g.pilot.hp = 0; g.pilot.alive = false; page.downs++; page.away = 6; },
    });
    put({ shots: new Shots(g as never), cues: new Cues(g as never) });
    const pilot = board(view, craft, bp, outfit(craft), 8);
    put({ pilot });
    put({ arsenal: arm(g as never, pilot, g as never) });
    this.g = g;
  }

  get pilot() { return this.g.pilot; }
  get arsenal() { return this.g.arsenal; }
  get foes() { return this.g.foes.live; }

  launch(x: number, z: number, y = 0) {
    const { g } = this, { pilot } = g, mech = onFoot(pilot.craft), h = g.world.height(x, z);
    Object.assign(pilot, { hp: pilot.tuning.hp, energy: 100, spent: false, alive: true, overdrive: 0 });
    pilot.pos.set(x, h + (mech ? 0.1 : y || 45), z); pilot.vel.set(0, 0, 0); g.safe = 3; pilot.placeBalls();
    if ('engine' in pilot) pilot.engine = 0.4;
    pilot.actor.update(STEP, g.view.time, { deploy: 1, aim: null, throttle: 0.2, power: 1, idle: true });
  }

  /** Remembers whether it notices something, so that it does not get a new chance every frame. */
  private notices(what: unknown) { let k = this.seen.get(what); if (k === undefined) { this.seen.set(what, (k = Math.random() < this.habits.skill)); if (this.seen.size > 400) this.seen.delete(this.seen.keys().next().value); } return k; }

  private target(): Foe | null {
    const { pilot } = this.g, live = this.foes.filter((f) => f.solid), big = live.filter((f) => f.kind.boss).sort((a, b) => a.center.distanceTo(pilot.pos) - b.center.distanceTo(pilot.pos))[0], small = live.filter((f) => !f.kind.boss).sort((a, b) => a.center.distanceTo(pilot.pos) - b.center.distanceTo(pilot.pos))[0];
    return !big ? small ?? null : small && small.center.distanceTo(pilot.pos) < 22 ? small : big;
  }

  private look(dt: number, f: Foe | null) {
    const { g, habits } = this, { pilot, rig } = g, c = pilot.center(new V());
    if ((this.errorIn -= dt) <= 0) { this.errorIn = 0.3 + Math.random() * 0.4; this.error.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(2); this.eyeOn = Math.random(); }
    g.lock = f;
    if (!f) { g.aim.copy(c).addScaledVector(new V(Math.sin(this.yaw), 0, Math.cos(this.yaw)), 60); return; }
    const weak = f.balls.find((b) => b.weak), goal = weak && this.eyeOn < habits.weak ? weak.p : f.center, d = goal.distanceTo(c);
    // Nobody holds the sights perfectly still.
    g.aim.copy(goal).addScaledVector(f.vel, (d / 140) * 0.9).addScaledVector(this.error, d * (0.012 + (1 - habits.skill) * 0.03));
    this.yaw = Math.atan2(g.aim.x - c.x, g.aim.z - c.z);
    rig.dir.copy(g.aim).sub(c).normalize(); rig.eye.copy(c).addScaledVector(rig.dir, -8);
    g.view.camera.position.copy(rig.eye);
  }

  /** What would hurt in a moment, and where to go instead. */
  private danger(dt: number, f: Foe | null) {
    const { g } = this, { pilot } = g, { pos } = pilot, e = this.evade, mech = onFoot(pilot.craft), { zones, quakes } = g.cues as unknown as { zones: Zone[]; quakes: Quake[] };
    e.left -= dt; e.dash = e.jump = false;
    const flee = (x: number, z: number, hard: boolean) => { const l = Math.hypot(x, z) || 1; if (e.left <= 0) e.dash = hard; Object.assign(e, { x: x / l, z: z / l, left: Math.max(e.left, 0.35) }); };
    for (const z of zones) {
      const dx = pos.x - z.at.x, dz = pos.z - z.at.z, d = Math.hypot(dx, dz), rest = z.life - z.age;
      if (d < z.r + 2 && z.age > 0.25 && this.notices(z)) flee(d < 0.5 ? this.orbit : dx, dz, rest < 0.7);
    }
    for (const b of this.foes) {
      if (!b.kind.boss || b.state !== 'wind') continue;
      const dx = pos.x - b.pos.x, dz = pos.z - b.pos.z, d = Math.hypot(dx, dz), S = b.kaiju?.scale ?? 1;
      if (b.move === 'swipe' && d < 26 * S && b.t > 0.3 && this.notices(`${b.id}${b.move}${Math.round(b.beastTime ?? 0)}`)) flee(dx, dz, true);
      if (b.move === 'charge' && b.t > 0.4 && d < 70 * S) flee(-dz * this.orbit, dx * this.orbit, b.t > 0.8);
      if (b.move === 'sweep' && mech && d < 24 * S && b.t > 0.5) e.jump = true;
    }
    if (f?.state === 'act' && f.move === 'breath') { const dx = pos.x - f.pos.x, dz = pos.z - f.pos.z; flee(-dz * this.orbit, dx * this.orbit, false); }
    if (f?.state === 'act' && f.move === 'charge') { const dx = pos.x - f.pos.x, dz = pos.z - f.pos.z; if (Math.hypot(dx, dz) < 40) flee(-dz * this.orbit, dx * this.orbit, true); }
    for (const q of quakes) { const d = Math.hypot(pos.x - q.at.x, pos.z - q.at.z); if (mech && !q.hit && d > q.r && d - q.r < q.speed * 0.34 && this.notices(q)) e.jump = true; }
    for (const s of g.shots.live) if (s.foe && s.look !== 'meteor' && s.p.distanceTo(pos) < 13 && s.age > 0.3 && this.notices(s)) { flee(s.v.z * this.orbit, -s.v.x * this.orbit, true); break; }
  }

  private steer(dt: number, f: Foe | null): Controls {
    const { g, habits, evade: e } = this, { pilot, world } = g, { pos } = pilot, c = { ...STILL, yaw: this.yaw, busy: true };
    if ((this.turnIn -= dt) <= 0) { this.turnIn = 3 + Math.random() * 4; if (Math.random() < 0.5) this.orbit *= -1; }
    this.danger(dt, f);
    // Somebody who is badly hurt goes for the repair cells, as anybody would.
    const { cells } = g as unknown as { cells: { p: THREE.Vector3 }[] }, cell = pilot.hp < pilot.tuning.hp * 0.65 ? cells.filter((o) => o.p.distanceTo(pos) < 110).sort((a, b) => a.p.distanceTo(pos) - b.p.distanceTo(pos))[0] : undefined;
    const goal = cell ? cell.p : f ? f.pos : new V(), dx = goal.x - pos.x, dz = goal.z - pos.z, d = Math.hypot(dx, dz) || 1, edge = Math.hypot(pos.x, pos.z) > world.layout.radius * 0.88;
    if (walks(pilot)) {
      const big = !!f?.kind.boss, close = big && f.state === 'rest' && habits.blades, gap = d - (f && !cell ? Math.min(f.reach, 14) : 0), keep = cell ? 0 : !f ? 20 : habits.blades && (habits.keep < 12 || close || !big) ? 5 : habits.keep;
      let x = 0, z = 0;
      if (e.left > 0) { x = e.x; z = e.z; } else {
        const go = Math.max(-1, Math.min(1, (gap - keep) / 8)), side = Math.abs(go) < 0.7 ? this.orbit * 0.8 : 0.25 * this.orbit;
        x = (dx / d) * go + (dz / d) * side; z = (dz / d) * go - (dx / d) * side;
        if (edge) { x -= (pos.x / 210) * 1.5; z -= (pos.z / 210) * 1.5; }
      }
      const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
      c.z = x * fx + z * fz; c.x = -(x * fz - z * fx);
      c.dash = e.dash && pilot.craft !== 'dreadmech'; c.boost = e.left > 0 || (gap > keep + 25 && pilot.energy > 35); c.jump = c.up = e.jump;
      return c;
    }
    // A ship circles, and points its bow at the target when the big gun is ready.
    const bearing = Math.atan2(dx, dz) - pilot.heading, off = Math.atan2(Math.sin(bearing), Math.cos(bearing)), ready = habits.specials && g.arsenal.special > 0.9 && pilot.craft === 'dreadnought', want = pilot.craft === 'swarm' ? 55 : 95;
    const lean = ready || cell ? 0 : (d > want * 1.3 ? 0.4 : d < want * 0.7 ? 2.2 : 1.35) * this.orbit, turn = Math.atan2(Math.sin(off - lean), Math.cos(off - lean));
    c.x = -Math.max(-1, Math.min(1, turn * 2)); c.z = ('engine' in pilot && pilot.engine < 0.75) ? 1 : 0; c.boost = (e.left > 0 && pilot.energy > 20) || (edge && pilot.energy > 60);
    if (e.left > 0 && pilot.craft === 'swarm') c.x = -Math.max(-1, Math.min(1, Math.sin(Math.atan2(e.x, e.z) - pilot.heading) * 2));
    const high = pos.y - world.height(pos.x, pos.z); c.up = high < 38; c.down = high > 56;
    return c;
  }

  private wants(f: Foe | null): Trigger {
    const { g, habits } = this, { pilot, arsenal } = g, t: Trigger = { main: false, salvo: false, melee: false };
    if (!f) return t;
    const d = f.center.distanceTo(pilot.pos) - f.reach, foot = onFoot(pilot.craft);
    t.main = habits.guns; t.salvo = habits.salvos && arsenal.salvo >= 1 && d < 120;
    if (foot) { if (habits.blades && d < (habits.keep < 12 ? 24 : 12) * (pilot.craft === 'dreadmech' ? 1.15 : 1)) { t.melee = t.fresh = true; if (Math.random() < 0.03) { t.heavy = true; t.fresh = false; } } }
    else if (habits.specials && arsenal.special >= 1) { const off = Math.abs(Math.atan2(Math.sin(this.yaw - pilot.heading), Math.cos(this.yaw - pilot.heading))); if (pilot.craft === 'swarm' || off < 0.5 || !(arsenal as Arsenal).guns.prow.length) t.melee = t.fresh = true; }
    return t;
  }

  /** One frame. `drive` is off for a machine that is bolted to the floor. */
  step(dt: number, drive = true, trigger?: Trigger, aim?: THREE.Vector3) {
    const { g } = this, { pilot, view } = g;
    (view as { time: number }).time += dt;
    if (!pilot.alive) return;
    g.safe -= dt; g.slip -= dt; this.time.fight += dt; if (walks(pilot) && pilot.rooted) this.time.rooted += dt;
    const f = this.target();
    this.look(dt, f);
    if (aim) { g.aim.copy(aim); g.lock = this.foes[0] ?? null; }
    if (g.sync >= 100) { g.sync = 0; pilot.overdrive = DRIVE.time; }
    pilot.overdrive = Math.max(0, pilot.overdrive - dt);
    if (drive) { const c = this.steer(dt, f); const { dashes } = pilot; pilot.move(dt, c, g.world, g.aim); if (onFoot(pilot.craft) && pilot.craft !== 'dreadmech' && pilot.dashes !== dashes) { g.safe = Math.max(g.safe, 0.24); g.slip = 0.24; } }
    // Bolted down, it still has to raise its arms.
    else if (walks(pilot)) pilot.move(dt, { ...STILL, yaw: pilot.heading, busy: true }, g.world, g.aim);
    pilot.events = [];
    if (drive && pilot.craft === 'dreadmech') (g as unknown as { overrun(p: unknown): void }).overrun(pilot);
    const still = g.hitch > 0 ? 0.05 : 1;
    g.hitch = Math.max(0, g.hitch - dt);
    pilot.actor.update(dt * still, view.time, { deploy: 1, aim: g.aim, throttle: pilot.throttle, power: 1, idle: true });
    pilot.placeBalls();
    g.arsenal.update(dt * still, trigger ?? this.wants(f), g.aim);
  }

  after(dt: number) { this.g.cues.update(dt); this.g.shots.update(dt); this.g.gatherCells(dt); this.g.smoulder(dt); this.g.brood(dt); }

  play(cue: Cue) { this.g.cues.play(cue); }

  dispose() { this.g.pilot.dispose(); }
}

declare module '../src/game/foes.ts' { interface Foe { beastTime?: number } }

/* ---------------------------------- a fight ---------------------------------- */

export interface Player { craft: Craft; bp: Blueprint; habits?: Partial<Habits> }
export interface Outcome {
  won: boolean;
  /** Seconds from the first kaiju on the field to the last one gone. */
  time: number;
  /** Integrity lost, in times the full amount, and times shot down, for each player. */
  taken: number[];
  downs: number[];
  /** What the big ones did, and how many seconds they spent in each state. */
  moves: Map<string, number>;
  states: Map<string, number>;
  pain: Map<string, number>;
  name: string;
  hp: number;
  /** Times that a big one lost its balance. */
  breaks: number;
  temper: string;
  /** Who is still there at the end. */
  left: string[];
}

/** Plays one wave to its end, or until `limit` seconds have gone by. */
export function fight(level: number, players: readonly Player[], o: { limit?: number; onlyBoss?: boolean } = {}): Outcome {
  const battle = new Battle(Math.random().toString(36).slice(2, 8)), { limit = 420 } = o, pages: { page: Page; seat: Seat }[] = [], targets = new Map<number, Target>();
  battle.skipTo(level);
  let breaks = 0;
  for (const [i, p] of players.entries()) {
    const page = new Page(p.craft, p.bp, battle.world, { ...HABITS, ...p.habits }), hear = (data: string | Uint8Array) => {
      if (typeof data !== 'string') return;
      for (const m of JSON.parse(data) as ToPlayer[]) {
        const { g } = page, hurt = (what: string, act: () => void) => { const was = g.pilot.hp; act(); const lost = Math.max(0, was - g.pilot.hp) / g.pilot.tuning.hp; page.taken += lost; if (lost) page.pain.set(what, (page.pain.get(what) ?? 0) + lost); };
        if (m.k === 'cues') for (const c of m.cues) hurt(c[0] === 'smite' ? 'blow' : c[0], () => page.play(c));
        else if (m.k === 'wound') hurt('bite', () => { g.wound(m.damage, new V(...m.from), 0); if (g.pilot.alive) g.pilot.shove(...(m.push as [number, number, number])); });
        else if (m.k === 'kill' || m.k === 'burst' || m.k === 'phase') { const t = targets.get(m.foe); if (t) g.drop(t.center, m.cells); }
        else if (m.k === 'reel') { const t = targets.get(m.foe); if (t) g.drop(t.center, m.cells); if (m.by === (g as unknown as { me: number }).me) g.sync = Math.min(100, g.sync + 12); breaks++; }
        else if (m.k === 'wave') g.wave = m.wave;
      }
    };
    const seat = battle.join({ send: hear, close() {} })!;
    battle.hear(seat, JSON.stringify({ k: 'hello', v: (battle as unknown as { constructor: unknown }) && VERSION, key: `p${i}` }));
    battle.hear(seat, JSON.stringify({ k: 'name', name: `P${i}` }));
    page.launch(Math.sin(i * 2.4) * 12, Math.cos(i * 2.4) * 12);
    (page.g as unknown as { me: number }).me = seat.id;
    battle.hear(seat, JSON.stringify({ k: 'launch', machine: page.pilot.machine }));
    pages.push({ page, seat });
  }
  const moves = new Map<string, number>(), states = new Map<string, number>();
  let time = 0, begun = -1, name = '', temper = '', hp = 0, n = 0, won = false;
  for (; time < limit + 10; time += STEP) {
    n++;
    for (const { page, seat } of pages) {
      const { g } = page, { pilot } = g;
      if (!pilot.alive) { if ((page.away -= STEP) <= 0) { page.launch(0, 0); battle.hear(seat, JSON.stringify({ k: 'launch', machine: pilot.machine })); } else if (!seat.down) battle.hear(seat, '{"k":"down"}'); }
      for (const t of targets.values()) t.for(pilot.craft);
      g.foes.live = [...targets.values()] as unknown as Foe[];
      page.step(STEP);
      if (pilot.alive && n % 2 === 0) battle.hear(seat, encodePlayer({ id: seat.id, site: battle.world.index, flags: FLAG.on | FLAG.fire, pos: pilot.pos.toArray(), vel: pilot.vel.toArray(), yaw: pilot.heading, aim: g.aim.toArray(), hp: pilot.hp / pilot.tuning.hp, engine: 0, salvo: 0, special: 0, move: 0, dash: 0, swarm: 0 }));
      const was = pilot.hp, before = new Map(page.pain);
      for (const t of targets.values()) aura(t as unknown as Foe, STEP, g as never);
      const lost = Math.max(0, was - pilot.hp) / pilot.tuning.hp; if (lost) { page.taken += lost; page.pain.set('beam', (before.get('beam') ?? 0) + lost); }
      const mid = pilot.hp; page.after(STEP); const more = Math.max(0, mid - pilot.hp) / pilot.tuning.hp; if (more) { page.taken += more; page.pain.set('shot', (page.pain.get('shot') ?? 0) + more); }
      if (page.hits.length) { battle.hear(seat, JSON.stringify({ k: 'hits', hits: page.hits })); page.hits.length = 0; }
    }
    battle.step(STEP);
    if (battle.level === level) for (const b of battle.beasts) {
      if (!targets.has(b.id)) targets.set(b.id, new Target(b));
      if (!b.kind.boss) continue;
      if (begun < 0) begun = time;
      if (!name) { name = b.kind.name; hp = b.max; temper = b.kaiju?.temper.name ?? ''; }
      if (b.state === 'wind' && b.t < STEP * 0.5) moves.set(b.move, (moves.get(b.move) ?? 0) + 1);
      states.set(b.state, (states.get(b.state) ?? 0) + STEP);
    }
    for (const [id, t] of targets) if (t.beast.gone) targets.delete(id); else t.look(STEP);
    const big = battle.beasts.some((b) => b.kind.boss && b.alive);
    if (begun >= 0 && !big && (o.onlyBoss ?? true) && time - begun > 4 && !((battle as unknown as { queue: unknown[] }).queue.some((q) => typeof q === 'number'))) { won = true; break; }
    if (begun < 0 && battle.level > level) { won = true; break; }
    if (begun < 0 && level % 5 && battle.level === level && !battle.beasts.length && time > 5 && !(battle as unknown as { queue: unknown[] }).queue.length) { won = true; break; }
  }
  const pain = new Map<string, number>();
  for (const { page } of pages) for (const [k, v] of page.pain) pain.set(k, (pain.get(k) ?? 0) + v);
  const out: Outcome = { won, time: time - Math.max(0, begun), taken: pages.map(({ page }) => page.taken), downs: pages.map(({ page }) => page.downs), moves, states, pain, name, hp, breaks: breaks / Math.max(1, pages.length), temper, left: battle.beasts.map((b) => `${b.kind.id} ${Math.round((b.hp / b.max) * 100)}% ${Math.round(Math.min(...pages.map(({ page }) => page.pilot.pos.distanceTo(b.pos))))} m away, ${Math.round(b.pos.y - battle.world.height(b.pos.x, b.pos.z))} m up`) };
  for (const { page } of pages) page.dispose();
  return out;
}
/* ---------------------------------- a bench ---------------------------------- */

/** Ground without anything on it. */
export const plain = { pull: 1, height: () => 0, surface: () => 0, floor: () => 0, collide: () => false, cast: (_: unknown, __: unknown, far: number) => far, solidAt: () => null, damage() {}, blast() {}, cut() {}, trample() {}, layout: { radius: 210, pad: 1.7 }, props: [], near: () => [] } as unknown as World;

export interface Bench { /** Only this part, whatever the build carries. A gun or a blade. */ part?: string; blade?: string; only?: (g: Gun) => boolean; press: 'main' | 'salvo' | 'melee' | 'heavy' | 'special' | 'all'; seconds?: number; posts: readonly Post[]; warm?: number }
/** Damage per second of a build that is bolted to the floor and fires at some posts, for each post. */
export function bench(craft: Craft, bp: Blueprint, o: Bench): { dps: number[]; total: number; page: Page } {
  const page = new Page(craft, bp, plain, { ...HABITS, skill: 1 }), { g } = page, { seconds = 12, warm = 0.5 } = o, posts = o.posts.map((p, i) => new Dummy(i + 1, p)), foot = onFoot(craft);
  page.launch(0, 0, 30); g.safe = 1e9; g.pilot.heading = g.pilot.actor.yaw = 0;
  g.foes.live = posts as unknown as Foe[];
  const { arsenal } = g;
  if (o.part && arsenal instanceof Arsenal) rearm(arsenal, craft, o.part);
  if (o.blade && arsenal instanceof Arsenal) resharpen(arsenal, page, o.blade);
  if (o.only && arsenal instanceof Arsenal) isolate(arsenal, o.only);
  let time = 0;
  const hurt = posts.map(() => 0), start = g.pilot.pos.clone();
  for (let i = 0, n = Math.round((seconds + warm) / STEP); i < n; i++, time += STEP) {
    // To and fro, so that it stays about as far away.
    for (const p of posts) { if (p.vel.lengthSq()) { if (Math.abs(p.center.x - p.post.pos.x) > 12) p.vel.x = -Math.sign(p.center.x - p.post.pos.x) * Math.abs(p.vel.x); p.center.addScaledVector(p.vel, STEP); } }
    const first = posts[0]!, on = i * STEP >= warm, main = o.press === 'main' || o.press === 'all', c = g.pilot.center(new V()), d = c.distanceTo(first.center), aim = first.center.clone().addScaledVector(first.vel, (d / 140) * 0.9);
    page.yaw = 0; g.rig.dir.copy(aim).sub(c).normalize(); g.rig.eye.copy(c);
    if (foot) { g.pilot.pos.copy(start); g.pilot.vel.set(0, 0, 0); g.pilot.grounded = true; g.pilot.heading = g.pilot.actor.yaw = Math.atan2(first.center.x, first.center.z); }
    page.step(STEP, false, { main: on && main, salvo: on && (o.press === 'salvo' || o.press === 'all') && arsenal.salvo >= 1, melee: on && (o.press === 'melee' || (o.press === 'special' && arsenal.special >= 1)), fresh: on && o.press === 'melee', heavy: on && o.press === 'heavy' }, aim);
    g.sync = 0;
    page.after(STEP);
    for (const [id, amount] of page.hits) hurt[id - 1]! += amount;
    page.hits.length = 0;
  }
  const dps = hurt.map((h) => h / seconds);
  return { dps, total: dps.reduce((a, b) => a + b, 0), page };
}

/** Takes all guns off a machine and gives it those of one part, on the mount that points most forward. */
export function rearm(a: Arsenal, craft: Craft, id: string) {
  const { registry } = catalogues[craft], part = registry.get(id)!, all = Object.values(a.guns).flatMap((x) => x.filter((y) => y.kind !== 'slash')), ahead = (x: Gun) => new V().setFromMatrixColumn(x.mount.object.matrixWorld, 2).normalize().z, host = all.sort((x, y) => ahead(y) - ahead(x))[0]!;
  for (const [name, list] of Object.entries(a.guns)) if (name !== 'blade') list.length = 0;
  for (const f of registry.template(id, {}).fx) if (f.def.kind === 'muzzle' && f.def.shot !== 'slash') { const x = a.gun(host.mount, id, part.kind, f.def); x.folds = false; x.arm = null; a.guns[x.battery].push(x); }
  a.arrange();
}

/** Puts the blade of one part into the hand of a mech or an exo, and takes away everything that it could fire. */
export function resharpen(a: Arsenal, page: Page, id: string) {
  const { registry } = catalogues[page.craft], part = registry.get(id)!, host = a.guns.blade.find((x) => x.arm) ?? a.guns.blade[0]!, def = registry.template(id, {}).fx.find((f) => f.def.shot === 'slash')!.def;
  const inst = Object.create(host.mount.inst, { def: { value: part } }) as Gun['mount']['inst'], gun: Gun = { ...host, mount: { ...host.mount, def, inst }, size: Number(def.len) };
  for (const list of Object.values(a.guns)) list.length = 0;
  a.guns.blade.push(gun);
  const melee = new Melee(page.g as never, page.pilot as never, page.g as never, [gun], new Set());
  Object.assign(a, { melee }); a.pause.salvo = melee.kind.wave.load;
  return melee;
}

/** Leaves only some guns in a battery, and gives them all of its power. */
export function isolate(a: Arsenal, only: (g: Gun) => boolean) {
  for (const list of Object.values(a.guns)) {
    if (list === a.guns.blade) continue;
    const before = list.reduce((s, x) => s + x.damage * x.rate, 0), kept = list.filter(only), after = kept.reduce((s, x) => s + x.damage * x.rate, 0);
    list.length = 0; list.push(...kept);
    if (after > 0) for (const x of kept) x.damage *= before / after;
  }
}

/** A factory build, by its place in the list. */
export const preset = (craft: Craft, i: number) => catalogues[craft].presets[i % catalogues[craft].presets.length]!;
export const rootOf = (craft: Craft, bp: Blueprint) => resolve(catalogues[craft].registry, loosen(bp.root));
export type { Shot };
export { THREE };
