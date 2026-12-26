import * as THREE from 'three';
import { resolve, totalStats, type Blueprint, type BlueprintNode } from '#engine';
import type { Unit } from '../engine/assembly/unit.ts';
import { catalogues, type Craft } from '../roster.ts';
import { FLAG, type Machine, type PlayerState } from '../net/protocol.ts';
import { Actor } from './actor.ts';
import { hullOf, middleOf, type Ball } from './hull.ts';
import type { Coat, View } from './view.ts';
import type { World } from './world.ts';

/** What the player wants this frame. */
export interface Controls {
  /** Right and forward, -1..1. */
  x: number;
  z: number;
  up: boolean;
  down: boolean;
  boost: boolean;
  /** Boost was pressed in this very frame. */
  dash: boolean;
  /** Where the camera looks, in radians. */
  yaw: number;
}

export interface Tuning {
  hp: number;
  /** Damage per second of the main guns. The other weapons are worked out from it. */
  damage: number;
  speed: number;
  /** Energy regained per second. */
  recharge: number;
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const damp = (a: number, b: number, rate: number, dt: number) => b + (a - b) * Math.exp(-rate * dt);
const DEG = 180 / Math.PI;

/** Turns the stats of a build into numbers for a fight. A heavy build should feel different, not lose. Mechs and ships fight the same monsters, so they hurt about the same: a ship has the range and the hull, a mech the speed. */
export function tune(craft: Craft, s: Record<string, number>): Tuning {
  const stat = (k: string, or: number) => (Number.isFinite(s[k]) ? s[k]! : or);
  if (craft === 'mecha') return {
    hp: Math.round(700 + clamp(stat('armor', 100), 0, 400) * 3.2),
    damage: 120 + clamp(stat('firepower', 80), 0, 320) * 0.55,
    speed: clamp(9.5 + stat('mobility', 60) * 0.03 - Math.max(0, stat('mass', 80) - 90) * 0.015, 8, 15),
    recharge: clamp(26 + stat('thrust', 80) * 0.09, 26, 52),
  };
  // The core is no tougher than a mech and far easier to hit. What keeps it alive is the swarm, see `Swarm.absorb`.
  if (craft === 'swarm') return {
    hp: Math.round(850 + clamp(stat('armor', 80), 0, 200) * 4.5),
    damage: 135 + clamp(stat('firepower', 250), 0, 480) * 0.36,
    speed: clamp(18 + (stat('thrust', 150) / Math.max(60, stat('mass', 110))) * 6, 20, 34),
    recharge: clamp(20 + stat('output', 200) * 0.05, 24, 44),
  };
  return {
    hp: Math.round(3200 + clamp(stat('armor', 300), 0, 900) * 5),
    damage: 140 + clamp(stat('firepower', 500), 0, 1200) * 0.15,
    speed: clamp(15 + (stat('thrust', 300) / Math.max(200, stat('mass', 900))) * 20, 16, 30),
    recharge: 24,
  };
}

/** Joints that walking and aiming need for themselves. Angles that were set by hand in the editor would lock them. */
const DRIVEN = new Set(['hipPitch', 'hipRoll', 'hipTwist', 'knee', 'ankle', 'waistYaw', 'waistPitch', 'neckYaw', 'neckPitch']);
export function loosen(n: BlueprintNode): BlueprintNode {
  const joints = Object.fromEntries(Object.entries(n.joints ?? {}).filter(([k]) => !DRIVEN.has(k)));
  const children = n.children && Object.fromEntries(Object.entries(n.children).map(([k, c]) => [k, c && loosen(c)]));
  const { joints: _, ...rest } = n;
  return { ...rest, ...(Object.keys(joints).length ? { joints } : {}), ...(children ? { children } : {}) };
}

/** A build that the player flies: its body, its state and how it moves. */
export abstract class Pilot {
  readonly actor: Actor;
  readonly coat: Coat;
  readonly vel = new THREE.Vector3();
  readonly tuning: Tuning;
  readonly stats: Record<string, number>;
  hp: number;
  energy = 100;
  alive = true;
  boosting = false;
  grounded = false;
  /** 0..1 engine output, for flames and sound. */
  throttle = 0.2;
  /** Size at rest. */
  readonly size = new THREE.Vector3();
  /** Corners of the box the unit fills, measured from its own ground point. */
  readonly box = new THREE.Box3();
  /** Set by the arsenal: 1 while a gun on that side is in use. */
  readonly arms = { L: 0, R: 0 };
  /** Seconds left of the bonus speed and damage. */
  overdrive = 0;
  /** Things the game reacts to with dust, noise and shaking. */
  events: { kind: 'step' | 'land' | 'jump' | 'dash'; force: number; side?: number }[] = [];
  /** Balls that shots can hit, in the world. */
  readonly balls: Ball[];
  private hull: { at: THREE.Vector3; r: number }[];
  /** How the camera follows: height of the pivot, distance, and how far to the side. */
  abstract readonly camera: { height: number; distance: number; side: number };
  abstract readonly craft: Craft;
  abstract readonly scale: number;

  /** Where it faces, whatever its body is doing meanwhile. */
  heading = 0;
  /** Counts dashes, so that other pages can tell one from the next. */
  dashes = 0;

  constructor(protected view: View, readonly bp: Blueprint, craft: Craft, prepare: (unit: Unit) => void, rows: number) {
    const { registry, swings } = catalogues[craft], root = resolve(registry, loosen(bp.root));
    this.stats = totalStats(registry, root);
    this.tuning = tune(craft, this.stats);
    this.hp = this.tuning.hp;
    this.actor = new Actor(view, registry, swings);
    this.actor.groundKinds = craft === 'mecha' ? ['leg', 'knee', 'pelvis'] : [];
    this.actor.pose.grounded = craft === 'mecha';
    this.coat = view.coat(bp, root, rows);
    this.actor.build(root, this.coat.rowOf, { coat: this.coat, prepare });
    this.actor.update(0.05, 0, { deploy: 0, aim: null, throttle: 0, power: 1, idle: false });
    // Drones come and go. The body is what is left when they are away.
    const { unit } = this.actor;
    this.box.setFromPoints(unit.instances.filter((i) => i.def.kind !== 'drone').flatMap((i) => unit.corners(i.path, false)));
    this.box.getSize(this.size);
    this.hull = hullOf(craft, this.box.min.toArray(), this.box.max.toArray());
    this.balls = this.hull.map(({ r }) => ({ p: new THREE.Vector3(), r }));
  }

  /** Radius of everything that belongs to it, for a camera that wants it all in the picture. */
  get bulk() { return this.size.length() * 0.5; }

  /** What everybody else needs to know about it. */
  get machine(): Machine { return { craft: this.craft, bp: this.bp, hp: this.tuning.hp, damage: Math.round(this.tuning.damage), low: this.box.min.toArray(), high: this.box.max.toArray() }; }

  /** Refreshes the balls that shots can hit. A ship takes them along when it banks. */
  placeBalls() {
    if (this.craft === 'mecha') this.hull.forEach(({ at }, i) => this.balls[i]!.p.copy(this.pos).add(at));
    else this.hull.forEach(({ at }, i) => this.balls[i]!.p.copy(at).applyMatrix4(this.actor.matrix));
  }

  get pos() { return this.actor.pos; }
  /** Middle of the body, where monsters aim. */
  center(target = new THREE.Vector3()) { return target.copy(this.pos).setY(this.pos.y + middleOf(this.craft, this.box.min.toArray(), this.box.max.toArray())); }

  abstract move(dt: number, c: Controls, world: World, aim: THREE.Vector3): void;
  /** Moves the body of somebody else: where it is and how fast it goes are known, the rest follows from that. */
  protected abstract trace(dt: number, s: PlayerState, before: number, aim: THREE.Vector3): void;

  follow(dt: number, s: PlayerState, yaw: number, aim: THREE.Vector3) {
    const flying = !this.grounded, fall = this.vel.y, before = this.actor.yaw;
    this.vel.set(...s.vel);
    this.grounded = !!(s.flags & FLAG.ground); this.boosting = !!(s.flags & FLAG.boost); this.overdrive = s.flags & FLAG.overdrive ? 1 : 0;
    this.hp = s.hp * this.tuning.hp;
    this.actor.yaw = yaw;
    if (this.dashes !== s.dash) { if (this.seen) this.events.push({ kind: 'dash', force: this.craft === 'mecha' ? 1 : 2 }); this.dashes = s.dash; }
    if (this.seen && this.craft === 'mecha') { if (flying && this.grounded && fall < -8) this.events.push({ kind: 'land', force: clamp(-fall / 40, 0.2, 1) }); else if (!flying && !this.grounded && this.vel.y > 6) this.events.push({ kind: 'jump', force: 1 }); }
    this.seen = true;
    this.trace(dt, s, before, aim);
  }
  private seen = false;

  /** Ran dry. The thrusters come back when there is enough for a proper push, so they never stutter. */
  spent = false;

  protected spend(perSecond: number, dt: number) {
    if (this.overdrive > 0) return true;
    if (this.spent) return false;
    this.energy = Math.max(0, this.energy - perSecond * dt);
    if (this.energy <= 0) this.spent = true;
    return !this.spent;
  }
  protected regain(perSecond: number, dt: number) { this.energy = Math.min(100, this.energy + perSecond * dt); if (this.energy > 25) this.spent = false; }

  /** A shove, from a hit or from recoil. */
  shove(x: number, y: number, z: number) { this.vel.x += x; this.vel.y += y; this.vel.z += z; }

  dispose() { this.actor.dispose(); this.view.strip(this.coat); }
}

type Angles = Record<string, number>;
const LEGS = ['L.hipPitch', 'R.hipPitch', 'L.knee', 'R.knee', 'L.ankle', 'R.ankle', 'hipRoll', 'hipTwist'] as const;
const STAND: Angles = { 'L.hipPitch': -8, 'R.hipPitch': -2, 'L.knee': 14, 'R.knee': 10, 'L.ankle': -7, 'R.ankle': -8, hipRoll: 8, hipTwist: 12 };
/** Sliding along the ground on thrusters, one leg ahead. */
const SKATE: Angles = { 'L.hipPitch': -44, 'R.hipPitch': 10, 'L.knee': 62, 'R.knee': 44, 'L.ankle': -20, 'R.ankle': -30, hipRoll: 11, hipTwist: 8 };
const RISE: Angles = { 'L.hipPitch': 12, 'R.hipPitch': -20, 'L.knee': 40, 'R.knee': 44, 'L.ankle': 44, 'R.ankle': 36, hipRoll: 7, hipTwist: 6 };
const FALL: Angles = { 'L.hipPitch': -34, 'R.hipPitch': -12, 'L.knee': 52, 'R.knee': 30, 'L.ankle': -4, 'R.ankle': 4, hipRoll: 15, hipTwist: 12 };

const GRAVITY = 34;
/** Energy that a mech burns per second to go fast, to go up, and on top of the first to do both. A dash costs its share at once. */
const BURN = { boost: 11, lift: 8, both: 4, dash: 7 };
/** Height above the ground at which the thrusters of a mech give out. */
const CEILING = 66;
/** Seconds a mech needs to spin around once. */
const SPIN = 0.36;

export class MechPilot extends Pilot {
  readonly craft = 'mecha' as const;
  readonly scale = 5;
  readonly camera: { height: number; distance: number; side: number };
  /** Position in the walk cycle, in radians. One step is half a turn. */
  private gait = 0;
  private crouch = 0;
  private air = 0;
  private skate = 0;
  private dashing = 0;
  private lean = new THREE.Vector2();
  private raise = { L: 0, R: 0 };
  private was = new THREE.Vector3();
  /** Seconds of a melee lunge that is still pushing forward, and how much of its speed is left after it. */
  lunge = 0;
  stop = 1;
  /** Seconds that it hangs in the air after a cut. */
  hang = 0;
  /** 1 starts a whole turn around itself, 0 is the end of it. */
  spin = 0;

  constructor(view: View, bp: Blueprint, prepare: (unit: Unit) => void, rows: number) {
    super(view, bp, 'mecha', prepare, rows);
    const h = clamp(this.size.y, 8, 13);
    this.camera = { height: h * 0.98, distance: h * 1.55, side: clamp(this.size.x * 0.5, 3.2, 5) };
  }

  move(dt: number, c: Controls, world: World, aim: THREE.Vector3) {
    const { pos, vel, actor, tuning } = this, fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
    // The unit's left is +X, so right is the other way.
    let wx = fx * c.z - fz * c.x, wz = fz * c.z + fx * c.x;
    const l = Math.hypot(wx, wz), moving = l > 0.05;
    if (l > 1) { wx /= l; wz /= l; }

    this.boosting = c.boost && (moving || !this.grounded) && this.spend(BURN.boost, dt);
    if (c.dash && this.energy > BURN.dash) {
      const dx = moving ? wx / Math.max(l, 1) : fx, dz = moving ? wz / Math.max(l, 1) : fz;
      vel.x = dx * tuning.speed * 3.1; vel.z = dz * tuning.speed * 3.1;
      this.dashing = 0.22; this.dashes++;
      if (this.overdrive <= 0) this.energy = Math.max(0, this.energy - BURN.dash);
      this.events.push({ kind: 'dash', force: 1 });
    }
    this.dashing = Math.max(0, this.dashing - dt);
    if (this.lunge > 0 && (this.lunge -= dt) <= 0) { this.lunge = 0; vel.multiplyScalar(this.stop); }
    this.hang = Math.max(0, this.hang - dt);

    const haste = this.overdrive > 0 ? 1.35 : 1, top = tuning.speed * haste * (this.boosting ? 2.1 : 1);
    if (!this.dashing && !this.lunge) {
      const rate = this.grounded ? (this.boosting ? 5 : moving ? 9 : 12) : moving ? 4 : 2.2;
      vel.x = damp(vel.x, wx * top, rate, dt);
      vel.z = damp(vel.z, wz * top, rate, dt);
    }

    // Up: a hop off the ground, then thrusters for as long as there is energy.
    let lifting = false;
    if (c.up && this.grounded) {
      vel.y = 15; this.grounded = false; this.crouch = 0.2;
      this.events.push({ kind: 'jump', force: 1 });
    } else if (c.up && !this.lunge && (lifting = this.spend(this.boosting ? BURN.both : BURN.lift, dt))) {
      const most = 16 * clamp((world.height(pos.x, pos.z) + CEILING - pos.y) / 12, 0, 1);
      vel.y = vel.y < most ? Math.min(most, vel.y + (GRAVITY + 34) * dt) : damp(vel.y, most, 5, dt);
    }
    if (c.down && !this.grounded) vel.y -= 40 * dt;
    // Under full thrust it holds its height by itself. A cut in the air holds it for a moment too.
    const cruise = this.boosting && !this.grounded && !c.down;
    if (cruise && !lifting && vel.y < 0) vel.y = damp(vel.y, -0.6, 6, dt);
    vel.y -= GRAVITY * dt * (this.lunge ? 0 : cruise && vel.y <= 0 ? 0 : this.hang > 0 && vel.y < 4 ? 0.12 : 1);
    // Out of energy, what is left in the tanks still breaks the fall.
    if (c.up && this.spent && vel.y < -9) vel.y = damp(vel.y, -9, 5, dt);

    this.was.copy(pos);
    pos.addScaledVector(vel, dt);
    world.collide(pos, 1.5);
    const ground = world.floor(pos.x, pos.z, this.was.y), slope = ground - world.floor(this.was.x, this.was.z, this.was.y);
    if (pos.y <= ground || (this.grounded && vel.y <= 0 && pos.y - ground < Math.max(0.5, -slope + 0.3))) {
      if (!this.grounded && vel.y < -8) {
        const force = clamp(-vel.y / 40, 0.2, 1);
        this.crouch = Math.max(this.crouch, force);
        this.events.push({ kind: 'land', force });
      }
      pos.y = ground; vel.y = 0; this.grounded = true;
    } else this.grounded = false;

    if (!this.boosting && !lifting) this.regain(tuning.recharge * (this.grounded ? 1.5 : 1.1), dt);
    this.throttle = damp(this.throttle, this.dashing ? 1.3 : this.boosting || lifting ? 1.15 : moving ? 0.4 : 0.18, 12, dt);

    actor.yaw = c.yaw;
    this.animate(dt, c.yaw, aim);
  }

  protected trace(dt: number, _: PlayerState, __: number, aim: THREE.Vector3) {
    for (const e of this.events) { if (e.kind === 'dash') this.dashing = 0.22; else if (e.kind === 'land') this.crouch = Math.max(this.crouch, e.force); }
    this.dashing = Math.max(0, this.dashing - dt);
    const moving = Math.hypot(this.vel.x, this.vel.z) > 2;
    this.throttle = damp(this.throttle, this.dashing ? 1.3 : this.boosting || (!this.grounded && this.vel.y > 1) ? 1.15 : moving ? 0.4 : 0.18, 12, dt);
    this.animate(dt, this.actor.yaw, aim);
  }

  private animate(dt: number, yaw: number, aim: THREE.Vector3) {
    const { vel, pos, actor } = this, { joints } = actor.pose, fx = Math.sin(yaw), fz = Math.cos(yaw);
    const ahead = vel.x * fx + vel.z * fz, left = vel.x * fz - vel.z * fx, speed = Math.hypot(ahead, left);

    // The legs turn toward where the mech is going and the body keeps facing its target. Backwards, they walk in reverse.
    let turn = speed > 0.8 ? Math.atan2(left, ahead) * DEG : 0, way = 1;
    if (Math.abs(turn) > 100) { turn -= Math.sign(turn) * 180; way = -1; }
    const reach = this.size.y / 11, stride = (8.4 + Math.min(1, speed / 22) * 5) * reach, before = this.gait;
    this.gait += (way * speed * dt * Math.PI * 2) / stride;
    this.air = damp(this.air, this.grounded ? 0 : 1, 10, dt);
    this.skate = damp(this.skate, this.grounded && (this.boosting || this.dashing > 0 || this.lunge > 0) ? 1 : 0, 10, dt);
    this.crouch = damp(this.crouch, 0, 5.5, dt);
    if (this.grounded && this.skate < 0.5 && speed > 2 && Math.floor(before / Math.PI) !== Math.floor(this.gait / Math.PI)) this.events.push({ kind: 'step', force: Math.min(1, speed / 14), side: Math.floor(this.gait / Math.PI) & 1 ? -1 : 1 });

    const s = Math.sin(this.gait), k = Math.cos(this.gait), go = Math.min(1, speed / 5), A = 30 + 12 * Math.min(1, speed / 16);
    const walk: Angles = {
      'L.hipPitch': -9 + s * A, 'R.hipPitch': -9 - s * A, 'L.knee': 14 + Math.max(0, -k) * 62, 'R.knee': 14 + Math.max(0, k) * 62,
      'L.ankle': -5 - s * 16, 'R.ankle': -5 + s * 16, hipRoll: 4, hipTwist: 4,
    };
    const up = clamp((vel.y + 4) / 12, 0, 1);
    for (const j of LEGS) {
      const land = (STAND[j]! + (walk[j]! - STAND[j]!) * go) * (1 - this.skate) + SKATE[j]! * this.skate, fly = FALL[j]! + (RISE[j]! - FALL[j]!) * up;
      joints[j] = land + (fly - land) * this.air;
    }
    for (const side of ['L', 'R']) { joints[`${side}.hipPitch`]! -= 38 * this.crouch; joints[`${side}.knee`]! += 70 * this.crouch; joints[`${side}.ankle`]! -= 30 * this.crouch; }

    // Lean into the motion, and back a little to look up.
    const dy = aim.y - (pos.y + this.size.y * 0.72), flat = Math.max(4, Math.hypot(aim.x - pos.x, aim.z - pos.z)), pitch = clamp(Math.atan2(dy, flat) * DEG, -50, 70);
    this.lean.x = damp(this.lean.x, clamp(ahead * (this.boosting || this.dashing ? 0.95 : 0.55), -14, 26) - pitch * 0.22 + this.crouch * 12, 8, dt);
    this.lean.y = damp(this.lean.y, clamp(-left * 0.55, -16, 16), 7, dt);
    const sway = go * (1 - this.skate) * (1 - this.air);
    actor.pose.attitude = [this.lean.x, 0, this.lean.y + s * 2.2 * sway];
    joints.waistYaw = clamp(turn, -48, 48) + s * 6 * sway;
    joints.waistPitch = clamp(-this.lean.x * 0.75, -24, 24);
    joints.neckPitch = -this.lean.x * 0.5;

    for (const [side, sign] of [['L', -1], ['R', 1]] as const) {
      this.raise[side] = damp(this.raise[side], this.arms[side], this.arms[side] ? 16 : 4, dt);
      const r = this.raise[side], put = (name: string, rest: number, aimed: number) => { joints[`${side}.${name}`] = rest + (aimed - rest) * r; };
      put('shoulderPitch', 2 + sign * s * 30 * sway + 34 * this.air * up + 26 * this.skate, -88 - pitch - this.lean.x);
      put('shoulderRoll', 14 + 16 * this.air + 8 * this.skate, 5);
      put('elbow', -22 - 22 * go - 10 * this.skate, -4);
      put('weaponPitch', 34, 88);
    }

    // Slow to start and slow to end, or it would look like a top.
    this.spin = Math.max(0, this.spin - dt / SPIN);
    this.heading = yaw;
    actor.yaw = yaw + (1 - this.spin) ** 2 * (1 + 2 * this.spin) * Math.PI * 2 * (this.spin > 0 ? 1 : 0);
  }
}

/** How something that flies handles: radians per second, how quickly it takes up a new course, metres per second upward, energy that the afterburner takes, and how far it leans. */
interface Handling { turn: number; grip: number; rise: number; burn: number; lean: number }
const HANDLING: Record<Flyer, Handling> = {
  dreadnought: { turn: 0.62, grip: 1.5, rise: 15, burn: 24, lean: 1 },
  swarm: { turn: 1.2, grip: 2.6, rise: 22, burn: 21, lean: 1.7 },
};
export type Flyer = 'dreadnought' | 'swarm';

/** Flies like a ship: a throttle that stays where it is put, a bow that has to come around. The core of a swarm does too, only lighter. */
export class ShipPilot extends Pilot {
  readonly scale: number;
  private hand: Handling;
  readonly camera: { height: number; distance: number; side: number };
  /** Set by W and S, and stays where it is. */
  engine = 0.35;
  private turn = 0;
  private climb = 0;
  private surge = 0;

  constructor(view: View, bp: Blueprint, readonly craft: Flyer, prepare: (unit: Unit) => void, rows: number) {
    super(view, bp, craft, prepare, rows);
    const small = craft === 'swarm';
    this.hand = HANDLING[craft];
    this.scale = small ? 7 : 11;
    this.camera = small ? { height: this.box.max.y + 5, distance: 27, side: 0 } : { height: this.box.max.y + 7, distance: clamp(this.size.z * 1.75, 44, 70), side: 0 };
  }

  override get bulk() { return this.craft === 'swarm' ? 9 : super.bulk; }

  move(dt: number, c: Controls, world: World) {
    const { pos, vel, actor, tuning, hand } = this;
    this.engine = clamp(this.engine + c.z * dt * 0.7, -0.25, 1);
    this.boosting = c.boost && this.spend(hand.burn, dt);
    if (c.dash && this.energy > 5) { this.events.push({ kind: 'dash', force: 2 }); this.dashes++; }
    if (!this.boosting) this.regain(tuning.recharge * 0.7, dt);
    this.surge = damp(this.surge, this.boosting ? 1 : 0, 3, dt);
    this.turn = damp(this.turn, c.x, 1.7 + hand.turn * 0.8, dt);
    this.climb = damp(this.climb, (c.up ? 1 : 0) - (c.down ? 1 : 0), 2.4, dt);
    this.heading = actor.yaw -= this.turn * dt * (hand.turn + 0.2 * this.surge);

    const haste = this.overdrive > 0 ? 1.3 : 1, speed = tuning.speed * haste * (this.engine + this.surge * 0.95), fx = Math.sin(actor.yaw), fz = Math.cos(actor.yaw);
    // Heavy: it keeps drifting the way it was going for a while.
    vel.x = damp(vel.x, fx * speed, hand.grip, dt);
    vel.z = damp(vel.z, fz * speed, hand.grip, dt);
    vel.y = damp(vel.y, this.climb * hand.rise, 3, dt);
    pos.addScaledVector(vel, dt);
    const d = Math.hypot(pos.x, pos.z), most = world.layout.radius;
    if (d > most) { pos.x *= most / d; pos.z *= most / d; }
    // A core is too small to go through a house. It slides along the wall, and rises until it is over the roof.
    if (this.craft === 'dreadnought') this.plough(dt, world, fx, fz);
    else if (world.collide(pos, 2.6)) vel.y = damp(vel.y, 14, 6, dt);
    const floor = world.height(pos.x, pos.z) - this.box.min.y + (this.craft === 'swarm' ? 2.5 : 5);
    if (pos.y < floor) { pos.y = damp(pos.y, floor, 6, dt); vel.y = Math.max(0, vel.y); }
    if (pos.y > 78) { pos.y = 78; vel.y = Math.min(0, vel.y); }
    this.sway(dt);
  }

  /** A house in the way costs it some speed. It costs the house more. */
  private plough(dt: number, world: World, fx: number, fz: number) {
    const { pos, vel, box, size } = this, at = new THREE.Vector3();
    for (const k of [0.92, 0.4, -0.3]) {
      const o = world.solidAt(at.set(pos.x + fx * box.max.z * k, pos.y + box.min.y * 0.6, pos.z + fz * box.max.z * k), size.x * 0.22);
      if (!o) continue;
      world.damage(o, 1500 * dt, at.addScaledVector(vel, -0.3));
      const drag = Math.exp(-1.6 * dt); vel.x *= drag; vel.z *= drag;
    }
  }

  protected trace(dt: number, s: PlayerState, before: number) {
    const turned = ((((this.actor.yaw - before) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    this.engine = s.engine;
    this.surge = damp(this.surge, this.boosting ? 1 : 0, 3, dt);
    this.turn = damp(this.turn, clamp(-turned / Math.max(dt, 1e-3) / this.hand.turn, -1, 1), 4, dt);
    this.climb = damp(this.climb, clamp(this.vel.y / this.hand.rise, -1, 1), 4, dt);
    this.sway(dt);
  }

  private sway(dt: number) {
    const { actor, hand: { lean } } = this, t = this.view.time;
    this.throttle = damp(this.throttle, 0.25 + Math.max(0, this.engine) * 0.6 + this.surge * 0.5, 5, dt);
    actor.pose.attitude = [(-this.climb * 11 + (lean - 1) * Math.max(0, this.engine) * 9) - this.surge * 3 * (2 - lean * 1.6) + Math.sin(t * 0.31) * 0.6, 0, this.turn * 15 * lean + Math.sin(t * 0.23) * 1.1];
    actor.pose.height = 0;
  }
}

/** `rows` is how many colours of its own the machine may have. */
export const board = (view: View, craft: Craft, bp: Blueprint, prepare: (unit: Unit) => void, rows = 8): MechPilot | ShipPilot =>
  (craft === 'mecha' ? new MechPilot(view, bp, prepare, rows) : new ShipPilot(view, bp, craft, prepare, rows));
