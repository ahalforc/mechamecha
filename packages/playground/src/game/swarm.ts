import * as THREE from 'three';
import type { Hop } from './sphere.ts';
import type { Slot } from '#engine';
import type { Instance } from '../engine/assembly/unit.ts';
import type { ShotKind } from '../engine/model/builder.ts';
import { Arsenal, type Shooter, type Trigger, type Weapons } from './arsenal.ts';
import { DRIVE, FORMATION, SALVO, flightOf, type Flight } from '../content/weapons.ts';
import { WHITE, scatter } from './effects.ts';
import type { Foe } from './foes.ts';
import type { Game } from './game.ts';
import { steer, sweepAll } from './hit.ts';
import type { MechPilot, ShipPilot } from './pilot.ts';
import { across, lightning, shine } from './ray.ts';
import type { Extra } from './shots.ts';

/** Gives a machine the weapons that belong to it. */
export const arm = (g: Game, pilot: MechPilot | ShipPilot, by: Shooter): Weapons => (pilot.craft === 'swarm' ? new Swarm(g, pilot, by) : new Arsenal(g, pilot, by));

/**
 * What a drone is good for, from the tags of its part:
 *
 *   gun     circles the target and shoots at it from every side
 *   lance   has no gun. It goes straight through, turns around and goes through again
 *   saw     lands on the target and grinds, then hops to another spot
 *   guard   never leaves the core, and stops shots with its body
 */
const WAYS = ['gun', 'lance', 'saw', 'guard'] as const;
export type Way = (typeof WAYS)[number];
export const wayOf = (tags: readonly string[] = []): Way => WAYS.find((w) => tags.includes(w)) ?? 'gun';

/** What all of them can do together. The emitter under the core decides which one it is. */
const FORMATIONS = {
  spear: 'the drones form a drill and charge through the target',
  gate: 'the drones form a ring and fire a beam through it',
  nova: 'the drones close in from all sides and explode',
  hammer: 'the drones climb and slam down on the target',
} as const;
export type Formation = keyof typeof FORMATIONS;
export const formationOf = (tags: readonly string[] = []): Formation => (Object.keys(FORMATIONS) as Formation[]).find((f) => tags.includes(f)) ?? 'spear';

type Task = 'home' | 'hunt' | 'form' | 'martyr' | 'lost';

interface Drone {
  n: number;
  seed: number;
  bone: THREE.Object3D;
  /** Everything that hangs from the bone and has to come along. */
  all: THREE.Object3D[];
  way: Way;
  /** What sets its kind apart, from `content/weapons.ts`, and what its hits do besides hurting. */
  kind: Flight;
  extra: Extra;
  shot: ShotKind | null;
  color: THREE.Vector3;
  size: number;
  /** Damage per second while it is at work, and seconds between two shots. */
  dps: number;
  gap: number;
  task: Task;
  /** Seconds in this task. */
  t: number;
  p: THREE.Vector3;
  v: THREE.Vector3;
  q: THREE.Quaternion;
  /** Its place in the ring around the core, as of this frame. */
  home: THREE.Vector3;
  turn: THREE.Quaternion;
  scale: number;
  /** 0..1, a new one has to unfold first. */
  grown: number;
  prey: Foe | null;
  /** Moment on the clock at which it may shoot, bite or block again. */
  next: number;
  /** When it last hurt somebody. What a blow is worth depends on how long ago that was. */
  last: number;
  /** Seconds that a lance still flies on after it went through something, or that a saw has been grinding. */
  run: number;
  /** Which part of the target a saw sits on. */
  spot: number;
}

interface Show { kind: Formation; t: number; stage: 0 | 1; at: THREE.Vector3; dir: THREE.Vector3; path: THREE.Vector3[]; power: number; tick: number; hits: Map<Foe, { n: number; at: number }>; prey: Foe | null; crew: number }

/** How far from the core they will go. */
const LEASH = 84;
/** How hard a formation is on the balance of a big one, compared to its damage. */
const SHOCK: Record<Formation, number> = { spear: 1.3, gate: 0.7, nova: 1, hammer: 2.2 };
/** Seconds it takes them to take up a formation. */
const MUSTER: Record<Formation, number> = { spear: 0.75, gate: 0.85, nova: 1.05, hammer: 0.95 };
const MARTYRS = 7;

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const damp = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);
const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), goal = new THREE.Vector3(), size = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), AHEAD = new THREE.Vector3(0, 0, 1);
const m = new THREE.Matrix4(), back = new THREE.Matrix4(), look = new THREE.Matrix4(), q = new THREE.Quaternion();
const facing = (dir: THREE.Vector3) => q.setFromRotationMatrix(look.lookAt(dir, a.set(0, 0, 0), Math.abs(dir.y) > 0.98 * dir.length() ? AHEAD : UP));

/**
 * The weapons of a swarm are its drones. They circle the core until they are sent out, and then each one flies for itself.
 * Every one that is away is one that does not shield the core, and one that is lost has to be built again.
 */
export class Swarm implements Weapons {
  salvo = 1;
  special = 1;
  readonly used = { salvo: 0, special: 0 };
  readonly pause = { salvo: 7, special: 14 };
  readonly formation: Formation;
  readonly drones: Drone[] = [];
  private flights: { name: string; n: number; kind: Flight }[] = [];
  private fabs: Instance[];
  private clock = 0;
  /** Seconds since the main trigger was last down. */
  private since = 9;
  private aim = new THREE.Vector3();
  private marks: Foe[] = [];
  private show: Show | null = null;
  /** Drones that have yet to be built, in parts of one. */
  private growth = 0;
  /** Damage that the shield has taken since it last cost a drone. */
  private strain = 0;
  private fresh = true;
  /** How many drones a second the fabricators make, and what the build gives to its shield. */
  private rate: number;
  private guard: number;
  private missing = 0;

  hop(h: Hop) { for (const d of this.drones) { h.point(d.p); h.along(d.v); } }

  constructor(private g: Game, private pilot: ShipPilot, private by: Shooter) {
    const { actor: { unit }, stats, tuning } = pilot;
    this.fabs = unit.instances.filter((i) => i.def.kind === 'fab');
    this.formation = formationOf(unit.instances.find((i) => i.def.kind === 'emitter')?.def.tags);
    this.pause.special = FORMATION[this.formation].load;
    this.rate = 0.35 + clamp(stats.regrow ?? 0, 0, 100) * 0.011;
    this.guard = clamp((stats.guard ?? 0) / 74, 0.1, 1);
    const weight: number[] = [];
    for (const inst of unit.instances) {
      if (inst.def.kind !== 'drone') continue;
      const way = wayOf(inst.def.tags), kind = flightOf(inst.def.id), mine = inst.bones.filter((o) => /^drone\d+$/.test(o.joint?.def.channel ?? ''));
      this.flights.push({ name: inst.def.name, n: mine.length, kind });
      for (const { object: bone } of mine) {
        const all: THREE.Object3D[] = [];
        bone.traverse((o) => { all.push(o); });
        const gun = inst.fx.find((f) => f.def.kind === 'muzzle' && all.includes(f.object)), n = this.drones.length;
        weight.push(way === 'guard' ? 0 : (inst.def.stats?.firepower ?? 60) / mine.length);
        this.drones.push({
          n, seed: (n * 0.618034 + 0.37) % 1, bone, all, way, kind, extra: { crit: kind.crit, shock: kind.shock, burn: kind.burn, color: pilot.coat.color((gun?.def.color as Slot) ?? 'glow') }, shot: (gun?.def.shot as ShotKind) ?? null, color: pilot.coat.color((gun?.def.color as Slot) ?? 'glow'), size: Number(gun?.def.size ?? 0.4), dps: 0, gap: 1 / (Number(gun?.def.rate ?? 1) * kind.rate),
          task: 'home', t: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), q: new THREE.Quaternion(), home: new THREE.Vector3(), turn: new THREE.Quaternion(), scale: 1, grown: 1, prey: null, next: 0, last: 0, run: 0, spot: n,
        });
      }
    }
    const sum = weight.reduce((x, y) => x + y, 0) || 1;
    // They spend part of their time on the way, which a gun on a hull does not.
    this.drones.forEach((d, i) => { d.dps = (tuning.damage * 1.12 * d.kind.worth * weight[i]!) / sum; });
    pilot.actor.after = (dt) => this.fly(dt);
  }

  get alive() { return this.drones.reduce((n, d) => n + (d.task === 'lost' ? 0 : 1), 0); }
  /** 0..1, for the others. */
  get share() { return this.alive / Math.max(1, this.drones.length); }
  get ready(): [number, number] { return [this.alive, this.drones.length]; }
  get hasSalvo() { return this.drones.length > 0; }
  get names() { return { main: 'SWARM', salvo: 'MARTYRS', special: this.formation.toUpperCase() }; }
  get sheet() {
    return [...this.flights.map((f) => [f.name, `${f.n}, ${f.kind.say}`] as const), [this.names.salvo, `${MARTYRS} drones dive in and explode`] as const, [this.names.special, `${FORMATIONS[this.formation]}. ${this.pause.special} s`] as const];
  }

  /* ---- orders ---- */

  update(dt: number, t: Trigger, aim: THREE.Vector3) {
    const boost = this.pilot.overdrive > 0 ? DRIVE.haste : 1;
    this.clock += dt * boost;
    this.salvo = Math.min(1, this.salvo + (dt / this.pause.salvo) * boost);
    this.special = Math.min(1, this.special + (dt / this.pause.special) * boost);
    this.aim.copy(aim);
    this.marks = this.by.marks(4);
    if (t.main) this.since = 0; else this.since += dt;
    if (t.salvo && this.salvo >= 1 && this.alive > 3) { this.salvo = 0; this.used.salvo++; this.sacrifice(); }
    if (t.melee && this.special >= 1 && !this.show && this.alive > 3) { this.special = 0; this.used.special++; this.muster(); }

    // Out while the trigger is held. A moment longer, so that a tap does not make them turn on their heels.
    const out = this.since < 0.6;
    for (const d of this.drones) {
      if (d.task === 'home' && out && d.way !== 'guard' && d.grown >= 1) this.give(d, 'hunt');
      else if (d.task === 'hunt' && !out) this.give(d, 'home');
      if (d.task === 'hunt') this.work(d);
      else if (d.way === 'guard' && d.task === 'home') this.block(d);
    }
    if (this.by.mine) this.regrow(dt * boost);
  }

  private give(d: Drone, task: Task) { d.task = task; d.t = 0; d.run = 0; if (task === 'hunt') { d.last = this.clock; d.next = Math.max(d.next, this.clock + d.seed * 0.5); } }

  /** Only the own ones shake the own camera. */
  private shake(v: number) { if (this.by.mine) this.g.rig.shake(v); }

  /** Whom this one goes after. A few targets share the swarm, but a big one gets all of it. */
  private pick(d: Drone) {
    const { lock } = this.by, all = this.marks.filter((f) => f.solid && f.center.distanceTo(this.aim) < 40 + f.reach);
    if (lock?.solid && (lock.kind.boss || !all.length)) return lock;
    return all.length ? all[d.n % all.length]! : lock?.solid ? lock : null;
  }

  /* ---- what each of them does out there ---- */

  private work(d: Drone) {
    const { g } = this, f = (d.prey = this.pick(d));
    if (d.way !== 'gun' || !f || this.clock < d.next) return;
    const from = d.p, to = c.copy(f.balls[d.n % Math.max(1, f.balls.length)]?.p ?? f.center), far = from.distanceTo(to);
    const { range } = d.kind;
    if (far > range + f.reach) return;
    // Late, it counts from now, so nobody can save up shots.
    const gap = d.gap * (0.85 + d.seed * 0.3), damage = d.dps * gap;
    d.next = this.clock + gap;
    const dir = to.clone().sub(from).normalize(), at = from.clone().addScaledVector(dir, 0.8), { mine } = this.by, { color } = d;
    g.effects.muzzle(at, dir, 0.4, color);
    if (d.shot === 'beam') { g.shots.beam(at, dir, range * 1.6, damage, 0.42, color, mine, { extra: d.extra }); g.sound.play('zap', at, 0.5); }
    else if (d.shot === 'pulse') this.spark(d, f, damage);
    else if (d.shot === 'homing') {
      g.shots.fire({ mine, look: 'homing', p: at, v: d.v.clone().multiplyScalar(0.4).addScaledVector(dir, 34).addScaledVector(scatter(), 9), damage, size: 0.5, color, life: 2.8, turn: 9, top: 92, target: f, r: 0.4, extra: d.extra });
      g.sound.play('homing', at, 0.5);
    } else {
      const speed = 130, lead = dir.multiplyScalar(speed).add(b.copy(f.vel));
      g.shots.fire({ mine, look: 'bolt', p: at, v: lead.clone(), damage, size: 0.42, color, life: (range * 1.6) / speed, r: 0.35, extra: d.extra });
      g.sound.play('bolt', at, 0.4);
    }
  }

  /** Lightning, which jumps on to whoever stands too close. */
  private spark(d: Drone, first: Foe, damage: number) {
    const { g } = this, near = g.foes.live.filter((f) => f !== first && f.solid && f.center.distanceTo(first.center) < 15 + f.reach).slice(0, d.kind.chain), chain = [first, ...near];
    let from = d.p.clone();
    chain.forEach((f, i) => {
      const to = f.balls.reduce((best, o) => (o.p.distanceTo(from) < best.distanceTo(from) ? o.p : best), f.center).clone();
      lightning(g, from, to, d.color, 0.17);
      g.effects.impact(to, a.copy(from).sub(to).normalize(), 0.8, d.color);
      if (this.by.mine) g.strike(f, damage * (i ? 0.45 : near.length ? 0.85 : 1), to, b.copy(to).sub(from).normalize(), false, d.extra);
      from = to;
    });
    g.sound.play('zap', d.p, 0.8);
  }

  /** What a blow of a blade is worth: all that it could have done since the last one. So it makes no difference how often it gets there. */
  private blow(d: Drone, most: number) { const owed = Math.min(most, this.clock - d.last); d.last = this.clock; return d.dps * owed; }

  /** One that stays at home puts itself in the way of what is coming in. */
  private block(d: Drone) {
    if (this.clock < d.next) return;
    const { g } = this, heart = this.pilot.center(a), shot = g.shots.live.find((s) => s.foe && s.age > 0.2 && s.p.distanceTo(heart) < 11);
    if (!shot) return;
    d.next = this.clock + 2.4;
    d.v.addScaledVector(b.copy(shot.p).sub(d.p), 5);
    this.hex(shot.p, d.color, 2.2);
    g.sound.play('hiss', shot.p, 0.8);
    if (this.by.mine) { g.link.say({ k: 'pop', shot: shot.id }); g.shots.pop(shot.id); }
  }

  private hex(at: THREE.Vector3, color: THREE.Vector3, wide: number) {
    const out = b.copy(at).sub(this.pilot.center(c)).normalize().clone();
    for (const k of [1, 0.6]) this.g.view.sprites.emit('pulse', at, { size: wide * k, grow: 1.5, color, life: 0.22, ...across(out) });
  }

  /* ---- losses ---- */

  /**
   * The swarm takes part of what is meant for the core, as much as there are drones at home. Returns what is left. With all of
   * them away the core stands alone.
   */
  absorb(amount: number, from: THREE.Vector3) {
    const heart = this.pilot.center(new THREE.Vector3()), near = this.drones.filter((d) => d.task === 'home' && d.grown >= 1 && d.p.distanceTo(heart) < 15), guards = this.drones.filter((d) => d.way === 'guard').length;
    if (!near.length) return amount;
    const at = near.length / this.drones.length, wall = guards ? near.filter((d) => d.way === 'guard').length / guards : at, share = Math.min(0.72, this.guard * 0.5 * wall + 0.3 * at), taken = amount * share, worth = Math.max(45, this.pilot.tuning.hp * 0.05);
    const first = near.sort((x, y) => x.p.distanceTo(from) - y.p.distanceTo(from))[0]!;
    if (taken > 4) this.hex(first.p, first.color, 2.6);
    for (this.strain += taken; this.strain >= worth && near.length; this.strain -= worth) this.lose(near.shift()!);
    return amount - taken;
  }

  /** Something heavy came down over there. Whoever was working there may not have noticed in time. */
  caught(at: THREE.Vector3, r: number, up: number) {
    for (const d of this.drones) if (d.task === 'hunt' && Math.hypot(d.p.x - at.x, d.p.z - at.z) < r && d.p.y - at.y < up && Math.random() < 0.4) this.lose(d);
  }

  private lose(d: Drone, quiet = false) {
    if (!quiet) { this.g.effects.explode(d.p.clone(), 1.3, d.color, { smoke: false }); this.g.sound.boom(d.p, 0.8); }
    this.give(d, 'lost');
  }

  private regrow(dt: number) {
    const gone = this.drones.filter((d) => d.task === 'lost' && d.t > 1.5);
    if (!gone.length) { this.growth = 0; return; }
    this.growth += dt * this.rate;
    if (this.growth < 1) return;
    this.growth -= 1;
    // Guards first. Then whoever has been gone the longest.
    this.build(gone.sort((x, y) => (y.way === 'guard' ? 99 : 0) + y.t - (x.way === 'guard' ? 99 : 0) - x.t)[0]!);
  }

  private build(d: Drone) {
    const from = this.fabs[d.n % Math.max(1, this.fabs.length)]?.object.matrixWorld ?? this.pilot.actor.matrix;
    d.p.setFromMatrixPosition(from); d.v.copy(this.pilot.vel); d.grown = 0;
    this.give(d, 'home');
    this.g.effects.muzzle(d.p, UP, 0.5, d.color);
  }

  /** Brings the swarm of somebody else to the size that their page tells. */
  match(share: number, dt: number) {
    const want = Math.round(share * this.drones.length), off = this.alive - want;
    // Their losses are seen here at about the same moment, so a small difference mends itself.
    this.missing = Math.abs(off) > 1 ? this.missing + dt : 0;
    if (this.missing < 0.35) return;
    if (off > 0) { const d = this.drones.find((x) => x.task === 'home') ?? this.drones.find((x) => x.task === 'hunt'); if (d) this.lose(d); } else { const d = this.drones.find((x) => x.task === 'lost'); if (d) this.build(d); }
    this.missing = 0.25;
  }

  /** The closest ones burn everything they have left. */
  private sacrifice() {
    const { g } = this, crew = this.drones.filter((d) => (d.task === 'home' || d.task === 'hunt') && d.grown >= 1).sort((x, y) => (x.way === 'guard' ? 1e3 : 0) + x.p.distanceTo(this.aim) - (y.way === 'guard' ? 1e3 : 0) - y.p.distanceTo(this.aim)).slice(0, Math.min(MARTYRS, this.alive - 2)), { lock } = this.by;
    crew.forEach((d, i) => {
      this.give(d, 'martyr');
      d.t = -i * 0.07;
      d.prey = this.marks.length > 1 && !lock?.kind.boss ? this.marks[i % this.marks.length]! : lock ?? this.marks[0] ?? null;
      d.v.addScaledVector(scatter(0.6), 22);
    });
    g.sound.play('charge', this.pilot.pos, 0.7);
  }

  private bang(d: Drone, hit: Foe | null, weak: boolean) {
    const { g, pilot } = this, damage = (pilot.tuning.damage * SALVO * this.pause.salvo * 1.2) / MARTYRS;
    g.effects.explode(d.p.clone(), 3.4, d.color);
    g.view.sprites.emit('ring', d.p, { size: 2.6, grow: 3, color: d.color, life: 0.25 });
    const ground = g.world.height(d.p.x, d.p.z);
    if (d.p.y - ground < 4) g.effects.scorch(d.p.clone().setY(ground), 4, d.color);
    g.sound.boom(d.p, 3.4);
    if (this.by.mine) { if (hit) g.strike(hit, damage * 0.75, d.p.clone(), d.v.clone().normalize(), weak, d.extra); g.blast(d.p.clone(), 6.5, damage * (hit ? 0.5 : 0.8), hit); }
    this.lose(d, true);
  }

  /* ---- all together ---- */

  private muster() {
    const { g, pilot } = this, at = pilot.center(new THREE.Vector3()), prey = this.by.lock ?? this.marks[0] ?? null;
    const crew = this.drones.filter((d) => (d.task === 'home' || d.task === 'hunt') && d.grown >= 1);
    crew.forEach((d) => this.give(d, 'form'));
    this.show = { kind: this.formation, t: 0, stage: 0, at, dir: this.aim.clone().sub(at).normalize(), path: [], power: pilot.tuning.damage * FORMATION[this.formation].worth * (0.4 + (0.6 * crew.length) / this.drones.length), tick: 0, hits: new Map(), prey, crew: crew.length };
    g.sound.play('charge', pilot.pos, 1.5);
  }

  private dismiss(burst = 0) {
    for (const d of this.drones) if (d.task === 'form') { if (burst) d.v.copy(d.p).sub(this.show!.at).normalize().multiplyScalar(burst); this.give(d, 'home'); }
    this.show = null;
  }

  /** Point on the ground under where the hammer or the nova goes. */
  private target(s: Show) { return s.prey?.solid ? s.prey.center : this.aim; }

  /** Moves the formation as a whole. Where each drone belongs in it is in `slot`. */
  private conduct(s: Show, dt: number) {
    const { g, pilot } = this, { effects, sound, world, view: { sprites } } = g, { mine } = this.by, heart = pilot.center(new THREE.Vector3()), color = pilot.coat.color('energy'), wait = MUSTER[s.kind], ground = (v: THREE.Vector3) => world.height(v.x, v.z);
    s.t += dt;
    if (!s.stage) {
      const t = Math.min(1, s.t / wait), to = this.target(s);
      if (s.kind === 'spear' || s.kind === 'gate') { s.dir.lerp(b.copy(to).sub(heart).normalize(), damp(9, dt)).normalize(); s.at.copy(heart).addScaledVector(s.dir, s.kind === 'spear' ? 17 : 13); }
      else s.at.lerp(b.copy(to).setY(s.kind === 'nova' ? to.y : Math.max(to.y, ground(to)) + 34), damp(s.t < dt * 2 ? 1e3 : 7, dt));
      if (s.kind === 'nova' || s.kind === 'gate') effects.gather(s.at, 1.2 + t * 2, color, t, dt);
      if (Math.floor((s.t - dt) / 0.16) !== Math.floor(s.t / 0.16)) sprites.emit('ring', s.at, { size: 13, grow: 0.15, color, life: 0.3 });
      this.shake(dt * t * 1.3);
      if (s.t < wait) return;
      s.stage = 1; s.t = 0;
      if (s.kind === 'spear') { s.path = [s.at.clone()]; sound.play('lance', s.at, 1.2); sound.play('dash', s.at, 2); this.shake(0.5); if (mine) g.rig.swing(0, 1.8); }
      if (s.kind === 'gate') { sound.play('lance', s.at, 1.5); sound.boom(s.at, 5); this.shake(0.7); if (mine) { g.rig.swing(0, 2); pilot.vel.addScaledVector(s.dir, -10); } }
      if (s.kind === 'hammer') sound.play('heave', s.at, 2);
      if (s.kind === 'nova') {
        effects.explode(s.at, 15, color); effects.explode(s.at, 8, color, { smoke: false });
        for (const k of [1, 1.5, 2.1]) sprites.emit('ring', s.at, { size: 9 * k, grow: 3.4, color, life: 0.34 + k * 0.16 });
        effects.shockwave(s.at.clone().setY(ground(s.at)), 34, color, 0.7); g.view.spark(s.at, 70, color, 0.4);
        sound.boom(s.at, 11); sound.play('cleave', s.at, 2); this.shake(0.9); if (mine) { g.rig.swing(0, 1.6); g.blast(s.at.clone(), 24, s.power, null, SHOCK.nova); }
        this.dismiss(95);
      }
      return;
    }
    if (s.kind === 'gate') {
      s.dir.lerp(b.copy(this.aim).sub(s.at).normalize(), damp(4, dt)).normalize();
      s.at.lerp(b.copy(heart).addScaledVector(s.dir, 13), damp(12, dt));
      for (let i = 0; i < 3; i++) { const p = 6.6, x = Math.random() * 6.28, { axis, side } = across(s.dir); lightning(g, a.copy(s.at).addScaledVector(axis, Math.cos(x) * p).addScaledVector(side, Math.sin(x) * p).clone(), s.at, color, 0.07, 0.16); }
      if (!shine(g, s, dt, { mine, at: s.at.clone(), dir: s.dir.clone(), size: 4.6, color, damage: s.power, on: s.t, long: 2.3, some: 1, extra: { shock: SHOCK.gate } })) this.dismiss(20);
    } else if (s.kind === 'hammer') {
      const before = s.at.clone(), floor = ground(s.at);
      s.at.y -= (60 + s.t * 520) * dt;
      sprites.emit('beam', before, { size: 1.6, color, life: 0.18, axis: s.at.clone().sub(before) });
      if (s.at.y > floor + 1.5) return;
      s.at.y = floor + 0.5;
      effects.explode(s.at, 12, color); effects.shockwave(s.at, 34, color, 0.65); effects.shockwave(s.at, 20); effects.puff(s.at, 9, 26); effects.scorch(s.at, 11, color);
      sound.boom(s.at, 12); sound.play('land', s.at, 2); this.shake(1);
      if (mine) { g.rig.swing(0, 2.4); g.blast(s.at.clone(), 17, s.power, null, SHOCK.hammer); }
      this.dismiss(46);
    } else if (s.kind === 'spear') {
      // It bends toward its prey all the time. So it overshoots, comes around and goes through once more.
      const from = s.at.clone(), prey = s.prey?.solid ? s.prey : (s.prey = this.by.lock ?? this.marks[0] ?? null), to = s.t > 2.4 ? heart : prey ? prey.center : b.copy(this.aim).addScaledVector(s.dir, 30);
      steer(s.dir, c.copy(to).sub(s.at).normalize(), dt * (prey ? 5.4 : 2.4));
      s.at.addScaledVector(s.dir, 118 * dt);
      s.at.y = Math.max(s.at.y, ground(s.at) + 1.5);
      s.path.unshift(s.at.clone()); if (s.path.length > 90) s.path.pop();
      if (Math.floor((s.t - dt) / 0.05) !== Math.floor(s.t / 0.05)) sprites.emit('pulse', from, { size: 2.6, grow: 2.2, color, life: 0.26, ...across(s.dir) });
      // It burns a wake into the air.
      for (let i = 0; i + 3 < Math.min(24, s.path.length); i += 3) { const t = i / 24; sprites.draw('beam', s.path[i + 3]!, 1.5 * (1 - t), color, 0.25 + t * 0.7, b.copy(s.path[i]!).sub(s.path[i + 3]!), undefined, t); if (!i) sprites.draw('beam', s.path[3]!, 0.6, WHITE, 0.1, b, undefined, 0.6); }
      sprites.draw('glow', s.at, 6, color, 0.1); g.view.spark(s.at, 24, color, 0.05);
      const wall = world.solidAt(s.at, 1); if (wall) { if (mine) world.damage(wall, s.power * 0.25, from); effects.explode(s.at, 3); }
      for (const f of [...g.foes.live]) {
        const had = s.hits.get(f);
        if (!f.solid || (had && (had.n >= 3 || s.t - had.at < 0.4))) continue;
        const hit = sweepAll(from, s.at, f.balls, 3.6);
        if (!hit) continue;
        const at = from.clone().lerp(s.at, hit.t);
        s.hits.set(f, { n: (had?.n ?? 0) + 1, at: s.t });
        g.bite(f, s.power / 3, at, s.dir.clone(), across(s.dir).axis, 7, color, true, mine, { shock: SHOCK.spear });
        effects.explode(at, 5, color, { smoke: false }); sound.play('cleave', at, 1.4); this.shake(0.4);
      }
      if (s.t > 2.9) this.dismiss(14);
    }
  }

  /** Where the `k`-th of `n` belongs right now. */
  private slot(s: Show, k: number, n: number, out: THREE.Vector3) {
    const { axis, side } = across(s.dir), around = (r: number, x: number) => out.addScaledVector(axis, Math.cos(x) * r).addScaledVector(side, Math.sin(x) * r);
    if (s.kind === 'spear') {
      const far = (k / n) * 13;
      if (!s.stage) return out.copy(s.at).addScaledVector(s.dir, -far), around(0.3 + (k / n) * 3, k * 2.4 + s.t * 13);
      let left = far, i = 0;
      while (i + 2 < s.path.length && left > s.path[i]!.distanceTo(s.path[i + 1]!)) left -= s.path[i]!.distanceTo(s.path[++i]!);
      return out.copy(s.path[i]!).addScaledVector(b.copy(s.path[i + 1] ?? s.path[i]!).sub(s.path[i]!).normalize(), left), around(0.3 + (k / n) * 2.4, k * 2.4 + s.t * 20);
    }
    if (s.kind === 'gate') return out.copy(s.at), around(6.6, (k / n) * Math.PI * 2 + (s.stage ? 4 + s.t * 7 : s.t * s.t * 5));
    // Evenly over a ball.
    const y = 1 - (2 * (k + 0.5)) / n, r = Math.sqrt(1 - y * y), x = k * 2.399963 + s.t * 3, wide = s.kind === 'hammer' ? 2.6 : 21 * (1 - Math.min(1, s.t / MUSTER.nova) ** 2) + 2.4;
    return out.set(Math.cos(x) * r, y, Math.sin(x) * r).multiplyScalar(wide).add(s.at);
  }

  /* ---- flying ---- */

  /** Runs after the machine has taken its pose and before its lights are placed. Moves every drone, and with it all that hangs from it. */
  private fly(dt: number) {
    const { pilot, g } = this, { vel } = pilot, heart = pilot.center(new THREE.Vector3());
    if (this.show) this.conduct(this.show, dt);
    const s = this.show;
    let k = 0;
    for (const d of this.drones) {
      const now = d.bone.matrixWorld;
      now.decompose(d.home, d.turn, size);
      d.scale = size.x; d.t += dt;
      // Put down somewhere else, they are there at once.
      if (this.fresh || (d.task === 'home' && d.p.distanceTo(d.home) > 220)) { d.p.copy(d.home); d.q.copy(d.turn); d.v.copy(vel); }
      d.grown = Math.min(1, d.grown + dt * 1.6);
      const before = c.copy(d.p).clone();
      let face: THREE.Vector3 | null = null;
      if (d.task === 'home') this.toward(d, d.home, vel, 7, 78, 10, dt);
      else if (d.task === 'form' && s) {
        this.slot(s, k++, s.crew, goal);
        // In a hurry, but not faster than the eye can follow.
        d.v.copy(goal).sub(d.p).multiplyScalar(damp(s.stage ? 40 : 7.5, dt) / Math.max(dt, 1e-3)).clampLength(0, s.stage ? 400 : 150);
        face = s.kind === 'gate' || s.kind === 'spear' ? s.dir : s.kind === 'nova' ? b.copy(s.at).sub(d.p).normalize().clone() : b.set(0, -1, 0.01).clone();
      } else if (d.task === 'martyr') this.plunge(d, before, dt);
      else if (d.task === 'hunt') face = this.hunt(d, heart, dt);
      if (d.task !== 'lost') {
        d.p.addScaledVector(d.v, dt);
        if (d.task === 'hunt' || d.task === 'home') {
          d.p.y = Math.max(d.p.y, g.world.height(d.p.x, d.p.z) + 0.8);
          if (d.task === 'hunt' && d.way !== 'saw' && g.world.solidAt(d.p, 0.8)) d.v.y += 130 * dt; // over the roofs
        }
        if (d.task === 'hunt' && d.way === 'lance') this.pierce(d, before);
        const fast = d.v.length();
        if (d.task === 'home' && b.copy(d.v).sub(vel).length() < 14) d.q.slerp(d.turn, damp(7, dt));
        else if (face || fast > 2) d.q.slerp(facing(face ?? d.v), damp(d.task === 'form' ? 18 : 11, dt));
        // Away from home each one carries a light, or nobody could follow them over a dark town.
        const { sprites } = g.view, far = d.p.distanceTo(g.view.camera.position), wide = clamp(far * 0.0035, 0.13, 0.42);
        if (d.task !== 'home') sprites.draw('glow', d.p, d.task === 'martyr' ? 2.4 : 0.8 + wide * 2, d.color, d.task === 'form' ? 0.5 : 0.25);
        if (fast > 22 && d.task !== 'form') sprites.draw('beam', d.p, d.task === 'martyr' ? wide * 2 : wide, d.color, 0.25, b.copy(d.v).multiplyScalar(d.task === 'martyr' ? -0.13 : -0.085), undefined, d.seed);
        else if (d.task === 'form') sprites.draw('beam', before, wide * 1.4, d.color, 0.15, b.copy(d.p).sub(before), undefined, d.seed);
      }
      m.compose(d.task === 'lost' ? heart : d.p, d.q, size.setScalar(d.task === 'lost' ? 1e-4 : d.scale * d.grown)).multiply(back.copy(now).invert());
      for (const o of d.all) o.matrixWorld.premultiply(m);
    }
    this.fresh = false;
  }

  /** Takes up speed toward a place that moves itself. */
  private toward(d: Drone, to: THREE.Vector3, along: THREE.Vector3, eager: number, top: number, grip: number, dt: number) {
    b.copy(to).sub(d.p).multiplyScalar(eager).clampLength(0, top).add(along);
    d.v.lerp(b, damp(grip, dt));
  }

  /** Works on the target in the way of its kind. Returns where it looks, if that is not where it flies. */
  private hunt(d: Drone, heart: THREE.Vector3, dt: number): THREE.Vector3 | null {
    const f = d.prey?.solid ? d.prey : null, time = this.g.view.time, still = f?.vel ?? a.set(0, 0, 0);
    const turn = d.seed * 6.283 + time * (0.8 + d.seed * 0.7) * (d.n % 2 ? 1 : -1), rise = 0.15 + ((d.n * 0.37) % 1) * 0.95;
    const wide = f ? Math.min(f.reach, 16) + (d.way === 'gun' ? (7 + d.seed * 7) * d.kind.orbit : 5) : 4 + d.seed * 6, middle = goal.copy(f ? f.center : this.aim);
    // Not further than the core can reach.
    if (middle.distanceTo(heart) > LEASH) middle.sub(heart).setLength(LEASH).add(heart);
    if (f && d.way === 'lance') {
      d.run -= dt;
      if (d.run > 0) { d.v.y += 26 * dt; return null; } // on, and up, before it comes around
      const hit = f.balls[d.n % Math.max(1, f.balls.length)]?.p ?? f.center;
      d.v.lerp(b.copy(hit).sub(d.p).setLength(84 * d.kind.pace).add(still), damp(5.5, dt));
      return null;
    }
    if (f && d.way === 'saw') {
      const ball = f.balls[d.spot % Math.max(1, f.balls.length)], sit = c.set(Math.cos(turn * 0.2 + d.n), 0.35 + d.seed * 0.5, Math.sin(turn * 0.2 + d.n)).normalize();
      if (!ball) return null;
      goal.copy(ball.p).addScaledVector(sit, ball.r * 0.95 + 0.35);
      const gap = goal.distanceTo(d.p);
      this.toward(d, goal, still, 9, gap < 4 ? 40 : 68, gap < 3 ? 16 : 6, dt);
      if (gap > 2.2) return null;
      this.grind(d, f, ball.p, dt);
      return b.copy(sit).negate().clone();
    }
    goal.add(c.set(Math.cos(turn) * Math.cos(rise), Math.sin(rise), Math.sin(turn) * Math.cos(rise)).multiplyScalar(wide));
    goal.y = Math.max(goal.y, this.g.world.height(goal.x, goal.z) + 3);
    this.toward(d, goal, still, 3.2 * d.kind.pace, 68 * d.kind.pace, 5, dt);
    return f && d.p.distanceTo(f.center) < d.kind.range + f.reach ? b.copy(f.center).sub(d.p).normalize().clone() : null;
  }

  private pierce(d: Drone, from: THREE.Vector3) {
    if (d.run > 0) return;
    const { g } = this;
    for (const f of g.foes.live) {
      if (!f.solid || f.center.distanceTo(d.p) > f.reach + 6) continue;
      const hit = sweepAll(from, d.p, f.balls, 0.9);
      if (!hit) continue;
      const at = from.clone().lerp(d.p, hit.t), dir = b.copy(d.v).normalize().clone(), { sprites } = g.view;
      sprites.emit('beam', at.clone().addScaledVector(dir, -3.5), { size: 0.34, color: d.color, life: 0.16, axis: dir.clone().multiplyScalar(8) });
      for (let i = 0; i < 4; i++) sprites.emit('spark', at, { size: 0.09, color: d.color, life: 0.25, vel: dir.clone().multiplyScalar(22).addScaledVector(scatter(), 13), gravity: 30, drag: 2 });
      sprites.emit('burst', at, { size: 1.5, color: d.color, life: 0.09 });
      g.sound.play('slash', at, 0.6);
      const damage = this.blow(d, 1.7);
      if (this.by.mine) g.strike(f, damage, at, dir, !!hit.ball.weak, d.extra);
      d.run = 0.26 + d.seed * 0.24;
      return;
    }
  }

  private grind(d: Drone, f: Foe, into: THREE.Vector3, dt: number) {
    const { g } = this, dir = b.copy(into).sub(d.p).normalize().clone(), at = d.p.clone().addScaledVector(dir, 0.5);
    d.run += dt;
    if (Math.random() < dt * 34) g.view.sprites.emit('spark', at, { size: 0.1, color: d.color, life: 0.3, vel: dir.clone().multiplyScalar(-14).addScaledVector(scatter(), 12), gravity: 34, drag: 1.5 });
    if (this.clock >= d.next) {
      d.next = this.clock + 0.24;
      const damage = this.blow(d, 1.7);
      if (this.by.mine) g.strike(f, damage, at, dir, false, d.extra);
      g.sound.play('hiss', at, 0.5);
    }
    if (d.run > 1.8 + d.seed) { d.run = 0; d.spot += 3; d.v.addScaledVector(dir, -34); }
  }

  /** The last flight of a drone. */
  private plunge(d: Drone, from: THREE.Vector3, dt: number) {
    const { g } = this, f = d.prey?.solid ? d.prey : null, to = f ? f.balls[d.n % Math.max(1, f.balls.length)]?.p ?? f.center : this.aim;
    if (Math.random() < dt * 40) g.view.sprites.emit('fire', d.p, { size: 0.5, grow: 0.4, color: d.color, life: 0.35 });
    if (d.t < 0.28) { d.v.multiplyScalar(Math.exp(-3 * dt)); d.v.y += 18 * dt; return; }
    d.v.lerp(b.copy(to).sub(d.p).setLength(70 + d.t * 60), damp(4 + d.t * 6, dt));
    const next = c.copy(d.p).addScaledVector(d.v, dt).clone();
    for (const o of g.foes.live) {
      if (!o.solid || o.center.distanceTo(d.p) > o.reach + 8) continue;
      const hit = sweepAll(from, next, o.balls, 0.8);
      if (hit) { d.p.lerp(next, hit.t); this.bang(d, o, !!hit.ball.weak); return; }
    }
    const wall = g.world.solidAt(next, 0.4);
    if (wall || next.y < g.world.height(next.x, next.z) + 0.4 || (!f && next.distanceTo(to) < 2.5) || d.t > 3) { if (wall && this.by.mine) g.world.damage(wall, this.pilot.tuning.damage, from); this.bang(d, null, false); }
  }
}
