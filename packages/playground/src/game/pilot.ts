import * as THREE from 'three';
import { resolve, totalStats, type Blueprint, type BlueprintNode } from '#engine';
import type { Unit } from '../engine/assembly/unit.ts';
import { stunts } from '../models/mecha/content/stunts.ts';
import { SIZE, catalogues, type Craft } from '../roster.ts';
import { FLAG, type Machine, type PlayerState } from '../net/protocol.ts';
import { Actor } from './actor.ts';
import { hullOf, middleOf, onFoot, type Ball } from './hull.ts';
import { supplyOf, type Supply } from './power.ts';
import type { Hop } from './sphere.ts';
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
  /** Boost was pressed in this very frame, or up was. */
  dash: boolean;
  jump: boolean;
  /** Where the camera looks, in radians. Pitch is positive when it looks down. */
  yaw: number;
  pitch: number;
  /** A trigger is down. An exo turns to its target then, and otherwise to wherever it runs. */
  busy: boolean;
}

export interface Tuning {
  hp: number;
  /** Damage per second of the main guns. The other weapons are worked out from it. */
  damage: number;
  speed: number;
  /** Energy regained per second. */
  recharge: number;
  /** 0 for the lightest of its class, 1 for the heaviest. Says how it moves: how quickly it is under way, how far a dash goes, how high it gets, and how hard it is to shove. */
  heft: number;
}

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const damp = (a: number, b: number, rate: number, dt: number) => b + (a - b) * Math.exp(-rate * dt);
export const DEG = 180 / Math.PI;
/** Between what a light machine and what a heavy one gets. */
export const weigh = (light: number, heavy: number, heft: number) => light + (heavy - light) * heft;

/** Turns the stats of a build into numbers for a fight. A heavy build should feel different, not lose. Mechs and ships fight the same monsters, so they hurt about the same: a ship has the range and the hull, a mech the speed. */
export function tune(craft: Craft, s: Record<string, number>): Tuning {
  const stat = (k: string, or: number) => (Number.isFinite(s[k]) ? s[k]! : or);
  if (craft === 'mecha') return {
    hp: Math.round(495 + clamp(stat('armor', 100), 0, 400) * 2.8),
    damage: 142 + clamp(stat('firepower', 80), 0, 320) * 0.6,
    speed: clamp(9.6 + stat('mobility', 60) * 0.034 - Math.max(0, stat('mass', 80) - 90) * 0.014, 8.4, 16),
    heft: clamp((stat('mass', 80) - 45) / 115, 0, 1),
    recharge: clamp(26 + stat('thrust', 80) * 0.09, 26, 52),
  };
  // A crew of hundreds instead of a pilot. It hits like a ship and stands where it is, and everything finds it.
  if (craft === 'dreadmech') return {
    hp: Math.round(1500 + clamp(stat('armor', 280), 0, 480) * 3.4),
    damage: 250 + clamp(stat('firepower', 200), 0, 460) * 0.36,
    speed: clamp(8.2 + stat('mobility', 0) * 0.045 - Math.max(0, stat('mass', 280) - 240) * 0.006, 6.2, 10.4),
    heft: clamp((stat('mass', 280) - 190) / 230, 0, 1),
    recharge: clamp(22 + stat('thrust', 100) * 0.075, 24, 42),
  };
  // Teeth instead of a rifle. It runs faster than a mech boosts, and pays for that with a body that is hard to miss.
  if (craft === 'animech') return {
    hp: Math.round(560 + clamp(stat('armor', 150), 0, 400) * 2.35),
    damage: 138 + clamp(stat('firepower', 150), 0, 320) * 0.42,
    speed: clamp(14.2 + stat('mobility', 60) * 0.05 - Math.max(0, stat('mass', 90) - 90) * 0.02, 12.5, 20),
    heft: clamp((stat('mass', 90) - 35) / 125, 0, 1),
    recharge: clamp(25 + stat('thrust', 70) * 0.13, 28, 48),
  };
  // Half the plate of a mech and a little less punch. In return nothing on the field keeps up with it. What the core has left after its guns goes into the thrusters.
  if (craft === 'exo') return {
    hp: Math.round(290 + clamp(stat('armor', 80), 0, 200) * 2.1),
    heft: clamp((stat('mass', 30) - 20) / 38, 0, 1),
    damage: 57 + clamp(stat('firepower', 180), 0, 360) * 0.225,
    speed: clamp(16.7 + stat('mobility', 90) * 0.0276 - Math.max(0, stat('mass', 30) - 25) * 0.0575, 15, 22.4),
    recharge: clamp(30 + stat('thrust', 100) * 0.06 + clamp(stat('output', 100) + stat('power', -100), 0, 120) * 0.15, 30, 60),
  };
  // The core is no tougher than a mech and far easier to hit. What keeps it alive is the swarm, see `Swarm.absorb`.
  if (craft === 'swarm') return {
    hp: Math.round(640 + clamp(stat('armor', 80), 0, 200) * 3.4),
    damage: 100 + clamp(stat('firepower', 250), 0, 480) * 0.27,
    heft: clamp((stat('mass', 110) - 78) / 64, 0, 1),
    speed: clamp(18 + (stat('thrust', 150) / Math.max(60, stat('mass', 110))) * 6, 20, 34),
    recharge: clamp(20 + stat('output', 200) * 0.05, 24, 44),
  };
  return {
    hp: Math.round(2400 + clamp(stat('armor', 300), 0, 900) * 3.75),
    damage: 94 + clamp(stat('firepower', 500), 0, 1200) * 0.1,
    // Engines against mass, and then again what all that steel does to it.
    speed: clamp(6 + (stat('thrust', 300) / Math.max(200, stat('mass', 900))) * 32 + stat('mobility', 30) * 0.06 + (1000 - stat('mass', 900)) * 0.008, 13, 27),
    recharge: clamp(16 + stat('output', 400) * 0.02, 20, 32),
    heft: clamp((stat('mass', 900) - 700) / 500, 0, 1),
  };
}

/** Joints that walking and aiming need for themselves. Angles that were set by hand in the editor would lock them. */
const DRIVEN = new Set([
  'hipPitch', 'hipRoll', 'hipTwist', 'knee', 'ankle', 'waistYaw', 'waistPitch', 'neckYaw', 'neckPitch',
]);
/** An animal runs with all of it. The head of a scythe also has a `headRoll`, and that one stays as it was set. */
const WILD = new Set(['forePitch', 'foreRoll', 'foreKnee', 'foreAnkle', 'foreToe', 'toe', 'chest', 'chestYaw', 'rump', 'headPitch', 'headRoll', 'tailLift', 'flap', 'wingSweep', 'wingFold', 'wingTip']), HELD = /^(weapon|melee)\./;
export function loosen(n: BlueprintNode): BlueprintNode {
  const joints = Object.fromEntries(Object.entries(n.joints ?? {}).filter(([k]) => !DRIVEN.has(k) && (HELD.test(n.part) || !WILD.has(k))));
  const children = n.children && Object.fromEntries(Object.entries(n.children).map(([k, c]) => [k, c && loosen(c)]));
  const { joints: _, ...rest } = n;
  return { ...rest, ...(Object.keys(joints).length ? { joints } : {}), ...(children ? { children } : {}) };
}

/** `widen` is how many degrees the picture opens up at full thrust, `lag` how many seconds the camera hangs behind. */
export interface Following { height: number; distance: number; side: number; widen?: number; lag?: number }

/** Where the wings of an animal are while it is on its feet. */
export const FOLDED: Readonly<Record<string, number>> = { wingFold: 118, wingSweep: 58, flap: 34, wingTip: 0 };

/** What the player should not feel in the way: guns that float and blades that stick out. */
const LOOSE = new Set(['drone', 'gun', 'melee']);

/** What there is to say about a machine that is only carried along. */
const IDLE: PlayerState = { id: 0, flags: 0, site: 0, pos: [0, 0, 0], vel: [0, 0, 0], yaw: 0, aim: [0, 0, 0], hp: 1, engine: 0.9, salvo: 0, special: 0, move: 0, dash: 0, swarm: 0 };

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
  events: { kind: 'step' | 'land' | 'jump' | 'hop' | 'dash' | 'kick'; force: number; side?: number }[] = [];
  /** Balls that shots can hit, in the world. */
  readonly balls: Ball[];
  private hull: { at: THREE.Vector3; r: number }[];
  /** How the camera follows: height of the pivot, distance, and how far to the side. */
  abstract readonly camera: Following;
  abstract readonly craft: Craft;
  abstract readonly scale: number;
  /** Metres above the ground at which its thrusters give out. */
  abstract readonly ceiling: number;

  /** Where it faces, whatever its body is doing meanwhile. */
  heading = 0;
  /** Counts dashes, so that other pages can tell one from the next. */
  dashes = 0;
  /** What the core gives and what the guns take, for machines whose guns live off it. */
  readonly supply: Supply | null;

  constructor(protected view: View, readonly bp: Blueprint, craft: Craft, prepare: (unit: Unit) => void, rows: number) {
    const { registry } = catalogues[craft], root = resolve(registry, loosen(bp.root));
    this.supply = craft === 'exo' ? supplyOf(registry, root) : null;
    this.stats = this.supply?.stats ?? totalStats(registry, root);
    this.tuning = tune(craft, this.stats);
    this.hp = this.tuning.hp;
    this.actor = new Actor(view, registry);
    this.actor.scale = SIZE[craft];
    this.actor.groundKinds = craft === 'mecha' || craft === 'dreadmech' ? ['leg', 'knee', 'pelvis'] : craft === 'exo' ? ['leg'] : craft === 'animech' ? ['foreleg', 'hindleg'] : [];
    this.actor.pose.grounded = onFoot(craft);
    this.coat = view.coat(bp, root, rows);
    this.actor.build(root, this.coat.rowOf, { coat: this.coat, prepare });
    // Wings are measured the way they are carried, not spread out.
    if (craft === 'animech') Object.assign(this.actor.pose.joints, FOLDED);
    for (let i = craft === 'animech' ? 12 : 1; i; i--) this.actor.update(0.05, 0, { deploy: 0, aim: null, throttle: 0, power: 1, idle: false });
    // Drones come and go. The body is what is left when they are away.
    const { unit } = this.actor;
    this.box.setFromPoints(unit.instances.filter((i) => !LOOSE.has(i.def.kind)).flatMap((i) => unit.corners(i.path, false)));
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
    if (this.craft === 'animech') { const s = Math.sin(this.heading), c = Math.cos(this.heading); this.hull.forEach(({ at }, i) => this.balls[i]!.p.set(this.pos.x + at.x * c + at.z * s, this.pos.y + at.y, this.pos.z - at.x * s + at.z * c)); }
    else if (onFoot(this.craft)) this.hull.forEach(({ at }, i) => this.balls[i]!.p.copy(this.pos).add(at));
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
    if (this.dashes !== s.dash) { if (this.seen) this.events.push({ kind: 'dash', force: onFoot(this.craft) ? 1 : 2 }); this.dashes = s.dash; }
    if (this.seen && onFoot(this.craft)) { if (flying && this.grounded && fall < -8) this.events.push({ kind: 'land', force: clamp(-fall / 40, 0.2, 1) }); else if (!flying && !this.grounded && this.vel.y > 6) this.events.push({ kind: 'jump', force: 1 }); }
    this.seen = true;
    this.trace(dt, s, before, aim);
  }
  private seen = false;
  /** On to the next map. It stays where it is, only the numbers for that are others. */
  hop(h: Hop) { h.point(this.pos); h.along(this.vel); this.actor.yaw += h.turn; this.heading += h.turn; }
  /** Something else than its own legs moves it. The body still goes along with the speed it has. */
  carry(dt: number, yaw: number, aim: THREE.Vector3) {
    const before = this.actor.yaw, { x, y, z } = this.vel, fast = this.vel.length();
    this.actor.yaw = yaw; this.grounded = false;
    if (fast > 48) this.vel.multiplyScalar(48 / fast);
    this.trace(dt, IDLE, before, aim);
    this.heading = yaw;
    this.vel.set(x, y, z);
  }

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

export type Angles = Record<string, number>;
const LEGS = ['L.hipPitch', 'R.hipPitch', 'L.knee', 'R.knee', 'L.ankle', 'R.ankle', 'hipRoll', 'hipTwist'] as const;
const STAND: Angles = { 'L.hipPitch': -8, 'R.hipPitch': -2, 'L.knee': 14, 'R.knee': 10, 'L.ankle': -7, 'R.ankle': -8, hipRoll: 8, hipTwist: 12 };
/** Sliding along the ground on thrusters, one leg ahead. */
const SKATE: Angles = { 'L.hipPitch': -44, 'R.hipPitch': 10, 'L.knee': 62, 'R.knee': 44, 'L.ankle': -20, 'R.ankle': -30, hipRoll: 11, hipTwist: 8 };
/** Feet dug in, to lose all that speed. */
const SKID: Angles = { 'L.hipPitch': -62, 'R.hipPitch': -22, 'L.knee': 34, 'R.knee': 74, 'L.ankle': 24, 'R.ankle': -34, hipRoll: 16, hipTwist: 16 };
const RISE: Angles = { 'L.hipPitch': 12, 'R.hipPitch': -20, 'L.knee': 40, 'R.knee': 44, 'L.ankle': 44, 'R.ankle': 36, hipRoll: 7, hipTwist: 6 };
const FALL: Angles = { 'L.hipPitch': -34, 'R.hipPitch': -12, 'L.knee': 52, 'R.knee': 30, 'L.ankle': -4, 'R.ankle': 4, hipRoll: 15, hipTwist: 12 };
/** Flat out through the air, legs trailing. */
const SOAR: Angles = { 'L.hipPitch': 16, 'R.hipPitch': 26, 'L.knee': 14, 'R.knee': 46, 'L.ankle': 52, 'R.ankle': 50, hipRoll: 5, hipTwist: 4 };

const GRAVITY = 34;
/** Energy that a mech burns per second to go fast, to go up, and on top of the first to do both. A dash costs its share at once, and so does a kick off a wall. */
const BURN = { boost: 11, lift: 8, both: 4, dash: 7, kick: 3 };
/** Height above the ground at which the thrusters of a mech give out. */
const CEILING = 66;

/** A value that hangs on a spring. It runs past where it is going, and settles. That is all it takes to give a machine some weight. */
export class Spring {
  v = 0;
  constructor(private stiff: number, private loss: number, public x = 0) {}
  to(goal: number, dt: number) {
    for (let left = dt; left > 1e-6; left -= 1 / 120) { const h = Math.min(left, 1 / 120); this.v += ((goal - this.x) * this.stiff - this.v * this.loss) * h; this.x += this.v * h; }
    return this.x;
  }
}

/** How a body on two legs carries itself. The angles are the same for all of them, only what brings them about differs. */
export interface Gait {
  /** What a metre per second counts for. A small one that runs as fast as a big one is not leaning as far. */
  pace: number;
  /** Walk cycles per second at most, and metres that one takes for each metre of height. */
  cadence: number;
  stride: number;
  /** How far it lies down in full flight, and how much of the way up or down it then turns into. */
  prone: number;
  climb: number;
  /** Stiffness and loss of the springs that lean it, forward and to the side. */
  spring: readonly [number, number, number, number];
}
export type Walker = 'mecha' | 'dreadmech' | 'animech' | 'exo';
/**
 * How hard somebody hits up close, compared to what their guns do.
 *   exo         has guns the size of a thumb, but it stands right there and picks its spot. In the end it cuts as deep as a mech
 *   mech        is good at both
 *   animech     is always where its teeth have to be, so they are worth a little less
 *   dreadmech   hits air half of the time, and flattens what it does hit
 */
export const MIGHT: Record<Walker, number> = { mecha: 0.95, dreadmech: 1.18, animech: 0.88, exo: 1.78 };
const MECH: Gait = { pace: 1, cadence: 9, stride: 1, prone: 26, climb: 0, spring: [95, 12, 80, 10] };

export class MechPilot extends Pilot {
  get ceiling() { return CEILING; }
  readonly craft: Walker;
  readonly scale: number = 5;
  readonly camera: Following;
  /** Position in the walk cycle, in radians. One step is half a turn. */
  protected gait = 0;
  /** How far the knees give, 1 for a hard landing. */
  protected crouch = new Spring(150, 13);
  private leanX: Spring;
  private leanY: Spring;
  protected air = 0;
  protected skate = 0;
  protected soar = 0;
  /** Degrees that something else tips it to the side, like a wall under its feet. */
  protected tip = 0;
  /** Feet that run although there is no ground under them, and how fast they do if it is not along the ground. */
  protected treads = false;
  protected tread = 0;
  /** 0..1: how low it stays. */
  protected stoop = 0;
  /** Lies in the air instead of hanging in it. */
  protected get flat() { return this.boosting; }
  /** 0..1: feet dug in. */
  skid = 0;
  /** Seconds left of a dash. */
  dashing = 0;
  private raise = { L: 0, R: 0 };
  protected was = new THREE.Vector3();
  /** Speed and heading of the last frame, and what they changed by, evened out. */
  private before = { vel: new THREE.Vector3(), yaw: 0 };
  override hop(h: Hop) { super.hop(h); h.along(this.before.vel); this.before.yaw += h.turn; }
  private push = new THREE.Vector3();
  private turning = 0;
  /** A wall it touched, which way that faces, and how many seconds ago. */
  protected wall = { x: 0, z: 0, ago: 9 };
  /** Seconds of a melee lunge that is still pushing forward, and how much of its speed is left after it. */
  lunge = 0;
  stop = 1;
  /** Seconds that it hangs in the air after a cut. */
  hang = 0;
  /** 0..1: how much of its own speed it gives up, because it is busy with a blade. */
  rooted = 0;
  /** On its way down with the blade first. Nothing but the ground, or somebody's back, ends it. */
  diving = false;

  constructor(view: View, bp: Blueprint, prepare: (unit: Unit) => void, rows: number, craft: Walker = 'mecha', protected carriage: Gait = MECH) {
    super(view, bp, craft, prepare, rows);
    this.craft = craft;
    const h = clamp(this.size.y, 8, 13), [stiff, loss, stiffY, lossY] = carriage.spring;
    this.leanX = new Spring(stiff, loss); this.leanY = new Spring(stiffY, lossY);
    this.camera = { height: h * 0.98, distance: h * 1.55, side: clamp(this.size.x * 0.5, 3.2, 5) };
  }

  move(dt: number, c: Controls, world: World, aim: THREE.Vector3) {
    const { pos, vel, actor, tuning, wall } = this, fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
    // The unit's left is +X, so right is the other way.
    let wx = fx * c.z - fz * c.x, wz = fz * c.z + fx * c.x;
    const l = Math.hypot(wx, wz), moving = l > 0.05;
    if (l > 1) { wx /= l; wz /= l; }

    this.boosting = c.boost && !this.diving && (moving || !this.grounded) && this.spend(BURN.boost, dt);
    if (c.dash && this.energy > BURN.dash) {
      const dx = moving ? wx / Math.max(l, 1) : fx, dz = moving ? wz / Math.max(l, 1) : fz;
      const leap = Math.max(tuning.speed, 10) * weigh(3.5, 2.8, tuning.heft);
      vel.x = dx * leap; vel.z = dz * leap;
      if (!this.grounded) vel.y = Math.max(vel.y * 0.3, 1.5);
      this.dashing = 0.22; this.lunge = 0; this.diving = false; this.dashes++;
      if (this.overdrive <= 0) this.energy = Math.max(0, this.energy - BURN.dash);
      this.events.push({ kind: 'dash', force: 1 });
      this.stunt(dx * fx + dz * fz, dx * fz - dz * fx);
    }
    this.dashing = Math.max(0, this.dashing - dt);
    if (this.lunge > 0 && (this.lunge -= dt) <= 0) { this.lunge = 0; vel.multiplyScalar(this.stop); }
    this.hang = Math.max(0, this.hang - dt);

    const haste = this.overdrive > 0 ? 1.35 : 1, top = tuning.speed * haste * (this.boosting ? weigh(2.2, 2, tuning.heft) : 1) * (1 - this.rooted * (this.boosting ? 0.25 : 0.6)), fast = Math.hypot(vel.x, vel.z);
    // Letting go at speed does not stop five storeys of steel. It digs its feet in.
    const against = moving && vel.x * wx + vel.z * wz < -0.3 * fast, sliding = this.grounded && !this.boosting && !this.dashing && !this.lunge && (!moving || against) && fast > tuning.speed * (this.skid > 0.3 ? 0.35 : 1.15);
    this.skid = damp(this.skid, sliding ? 1 : 0, sliding ? 16 : 9, dt);
    if (!this.dashing && !this.lunge && !this.diving) {
      // A light one is off at once. A heavy one takes its time, and does not stop on the spot either.
      const rate = (this.grounded ? (sliding ? 3.6 : this.boosting ? 5 : moving ? 9 : 12) : moving ? 4 : 2.2) * weigh(1.3, 0.72, tuning.heft);
      vel.x = damp(vel.x, wx * top, rate, dt);
      vel.z = damp(vel.z, wz * top, rate, dt);
    }

    // Up: a hop off the ground or off a wall, then thrusters for as long as there is energy.
    let lifting = false;
    if (c.jump && !this.grounded && wall.ago < 0.22 && !this.diving && this.energy > BURN.kick) {
      const away = tuning.speed * 1.9;
      vel.x = wall.x * away + wx * tuning.speed * 0.8; vel.z = wall.z * away + wz * tuning.speed * 0.8; vel.y = 21;
      wall.ago = 9; this.lunge = 0; this.hang = 0;
      if (this.overdrive <= 0) this.energy = Math.max(0, this.energy - BURN.kick);
      this.events.push({ kind: 'kick', force: 1 });
      actor.unit.act(stunts.flip, null);
    } else if (c.up && this.grounded) {
      // Out of a dash it goes far, not high.
      const leap = this.dashing > 0 || fast > tuning.speed * 1.7;
      vel.y = (leap ? 17 : 15) * weigh(1.1, 0.88, tuning.heft); this.grounded = false; this.crouch.v -= 5;
      this.events.push({ kind: 'jump', force: leap ? 1.4 : 1 });
      if (this.dashing > 0) { this.dashing = 0; actor.unit.act(stunts.vault, null); }
    } else if (c.up && !this.lunge && !this.diving && (lifting = this.spend(this.boosting ? BURN.both : BURN.lift, dt))) {
      const most = weigh(17.5, 13.5, tuning.heft) * clamp((world.height(pos.x, pos.z) + CEILING - pos.y) / 12, 0, 1);
      vel.y = vel.y < most ? Math.min(most, vel.y + (GRAVITY + 34) * dt) : damp(vel.y, most, 5, dt);
    }
    if (c.down && !this.grounded && !this.lunge) vel.y -= 40 * dt;
    // Under full thrust it holds its height by itself. A cut in the air holds it for a moment too.
    const cruise = this.boosting && !this.grounded && !c.down;
    if (cruise && !lifting && vel.y < 0) vel.y = damp(vel.y, -0.6, 6, dt);
    if (this.hang > 0 && !this.lunge && vel.y < -1) vel.y = damp(vel.y, -1, 9, dt);
    vel.y -= GRAVITY * world.pull * dt * (this.lunge || this.diving ? 0 : cruise && vel.y <= 0 ? 0 : this.hang > 0 && vel.y < 4 ? 0.12 : 1);
    // Out of energy, what is left in the tanks still breaks the fall.
    if (c.up && this.spent && vel.y < -9) vel.y = damp(vel.y, -9, 5, dt);

    this.was.copy(pos);
    pos.addScaledVector(vel, dt);
    const gx = pos.x, gz = pos.z;
    wall.ago += dt;
    if (world.collide(pos, 1.5)) { const nx = pos.x - gx, nz = pos.z - gz, n = Math.hypot(nx, nz); if (n > 1e-4) Object.assign(wall, { x: nx / n, z: nz / n, ago: 0 }); }
    const ground = world.floor(pos.x, pos.z, this.was.y), slope = ground - world.floor(this.was.x, this.was.z, this.was.y);
    if (pos.y <= ground || (this.grounded && vel.y <= 0 && pos.y - ground < Math.max(0.5, -slope + 0.3))) {
      if (!this.grounded && vel.y < -8) this.touch(clamp(-vel.y / 40, 0.2, 1), fast);
      pos.y = ground; vel.y = 0; this.grounded = true;
    } else this.grounded = false;

    if (!this.boosting && !lifting) this.regain(tuning.recharge * (this.grounded ? 1.5 : 1.1), dt);
    this.throttle = damp(this.throttle, this.dashing || this.diving ? 1.3 : this.boosting || lifting ? 1.15 : moving ? 0.4 : 0.18, 12, dt);

    actor.yaw = c.yaw;
    this.animate(dt, c.yaw, aim);
  }

  /** Feet on the ground again. */
  protected touch(force: number, fast: number) {
    this.crouch.v += force * 21;
    this.events.push({ kind: 'land', force });
    if (force > 0.72 && !this.diving && !this.lunge && fast < this.tuning.speed * 0.6) this.actor.unit.act(stunts.touchdown, null);
  }

  /** What the body does in a dash that goes `ahead` and to the `left`. */
  protected stunt(ahead: number, left: number) {
    const { unit } = this.actor, side = left > 0 ? 'L' : 'R';
    if (Math.abs(left) > Math.abs(ahead) * 1.2) unit.act(this.grounded ? stunts.slip : stunts.roll, null, side); else unit.act(ahead > 0 ? stunts.dart : stunts.recoil, null, side);
  }

  protected trace(dt: number, _: PlayerState, __: number, aim: THREE.Vector3) {
    const { vel, tuning } = this, fx = Math.sin(this.actor.yaw), fz = Math.cos(this.actor.yaw), fast = Math.hypot(vel.x, vel.z);
    for (const e of this.events) { if (e.kind === 'dash') { this.dashing = 0.22; this.stunt(vel.x * fx + vel.z * fz, vel.x * fz - vel.z * fx); } else if (e.kind === 'land') this.crouch.v += e.force * 21; }
    this.dashing = Math.max(0, this.dashing - dt);
    const moving = fast > 2;
    this.skid = damp(this.skid, this.grounded && !this.boosting && !this.dashing && !this.lunge && fast > tuning.speed * 1.5 ? 1 : 0, 10, dt);
    this.lunge = Math.max(0, this.lunge - dt);
    this.throttle = damp(this.throttle, this.dashing ? 1.3 : this.boosting || (!this.grounded && this.vel.y > 1) ? 1.15 : moving ? 0.4 : 0.18, 12, dt);
    this.animate(dt, this.actor.yaw, aim);
  }

  protected animate(dt: number, yaw: number, aim: THREE.Vector3) {
    const { vel, pos, actor, before, push, carriage: { pace, cadence, stride: wide, prone, climb } } = this, { joints } = actor.pose, fx = Math.sin(yaw) * pace, fz = Math.cos(yaw) * pace;
    const ahead = vel.x * fx + vel.z * fz, left = vel.x * fz - vel.z * fx, speed = Math.max(Math.hypot(ahead, left), this.tread);
    if (dt > 0) {
      const k = 1 - Math.exp(-13 * dt), spin = yaw - before.yaw, clip = 120;
      push.x += (clamp((vel.x - before.vel.x) / dt, -clip, clip) - push.x) * k; push.z += (clamp((vel.z - before.vel.z) / dt, -clip, clip) - push.z) * k;
      this.turning += (clamp((spin - Math.PI * 2 * Math.round(spin / (Math.PI * 2))) / dt, -6, 6) - this.turning) * k;
      before.vel.copy(vel); before.yaw = yaw;
    }
    const shoveAhead = push.x * fx + push.z * fz, shoveLeft = push.x * fz - push.z * fx;

    // The legs turn toward where the mech is going and the body keeps facing its target. Backwards, they walk in reverse.
    let turn = speed > 0.8 ? Math.atan2(left, ahead) * DEG : 0, way = 1;
    if (Math.abs(turn) > 100) { turn -= Math.sign(turn) * 180; way = -1; }
    const reach = (this.size.y / 11) * wide * pace, stride = (8.4 + Math.min(1, speed / 22) * 5) * reach, was = this.gait;
    this.gait += way * Math.min(speed / stride, cadence) * dt * Math.PI * 2;
    this.air = damp(this.air, this.grounded || this.treads ? 0 : 1, 10, dt);
    this.skate = damp(this.skate, this.grounded && (this.boosting || this.dashing > 0 || this.lunge > 0) ? 1 : 0, 10, dt);
    this.soar = damp(this.soar, !this.grounded && !this.treads && this.flat && ahead > this.tuning.speed * pace ? 1 : 0, this.boosting ? 5 : 8, dt);
    const crouch = clamp(this.crouch.to(this.stoop, dt), -0.22, 1.15), { air, skate, skid, soar } = this;
    if (this.grounded && skate < 0.5 && skid < 0.4 && speed > 2 && Math.floor(was / Math.PI) !== Math.floor(this.gait / Math.PI)) {
      this.events.push({ kind: 'step', force: Math.min(1, speed / 14), side: Math.floor(this.gait / Math.PI) & 1 ? -1 : 1 });
      this.crouch.v += Math.min(1, speed / 14) * 1.9; // the knees take every step
    }

    const s = Math.sin(this.gait), k = Math.cos(this.gait), go = Math.min(1, speed / 5), run = clamp((speed - 9) / 7, 0, 1), A = 30 + 12 * Math.min(1, speed / 16) + 6 * run, lift = 62 + 26 * run;
    const walk: Angles = {
      'L.hipPitch': -9 - 5 * run + s * A, 'R.hipPitch': -9 - 5 * run - s * A, 'L.knee': 14 + Math.max(0, -k) * lift, 'R.knee': 14 + Math.max(0, k) * lift,
      'L.ankle': -5 - s * 16 + Math.max(0, s) * 14 * run, 'R.ankle': -5 + s * 16 + Math.max(0, -s) * 14 * run, hipRoll: 4, hipTwist: 4,
    };
    const up = clamp((vel.y + 4) / 12, 0, 1), rising = Math.atan2(vel.y * pace, Math.max(4, speed)) * DEG;
    for (const j of LEGS) {
      const step = STAND[j]! + (walk[j]! - STAND[j]!) * go, glide = step + (SKATE[j]! - step) * skate, land = glide + (SKID[j]! - glide) * skid, hover = FALL[j]! + (RISE[j]! - FALL[j]!) * up, fly = hover + (SOAR[j]! - hover) * soar;
      joints[j] = land + (fly - land) * air;
    }
    for (const side of ['L', 'R']) { joints[`${side}.hipPitch`]! -= 38 * crouch; joints[`${side}.knee`]! += 70 * crouch; joints[`${side}.ankle`]! -= 30 * crouch; }

    // It leans into its speed, further into any change of it, into turns, and back a little to look up.
    const dy = aim.y - (pos.y + this.size.y * 0.72), flat = Math.max(4, Math.hypot(aim.x - pos.x, aim.z - pos.z)), pitch = clamp(Math.atan2(dy, flat) * DEG, -50, 70);
    const brisk = this.boosting || this.dashing;
    const leanX = this.leanX.to(clamp(ahead * (brisk ? 0.95 : 0.55 + run * 0.2) + shoveAhead * 0.13, -20, 28) * (1 - skid) + soar * (prone - rising * climb) - skid * 17 * Math.sign(ahead || 1) - pitch * 0.22 * (1 - soar) + Math.max(0, crouch) * 12, dt);
    const leanY = this.leanY.to(clamp(-left * (brisk ? 0.62 : 0.5) - shoveLeft * 0.11 - this.turning * Math.min(speed, 30) * 0.3, -27, 27), dt);
    const sway = go * (1 - skate) * (1 - air) * (1 - skid);
    actor.pose.attitude = [leanX, 0, leanY + this.tip + s * 2.2 * sway];
    joints.waistYaw = clamp(turn * (1 - soar * 0.6), -48, 48) + s * (6 + 5 * run) * sway;
    joints.waistPitch = clamp(-leanX * 0.75 * (1 - soar * 0.8), -24, 24);
    joints.neckPitch = -leanX * (0.5 + soar * 0.35);

    for (const [side, sign] of [['L', -1], ['R', 1]] as const) {
      this.raise[side] = damp(this.raise[side], this.arms[side], this.arms[side] ? 16 : 4, dt);
      const r = this.raise[side], put = (name: string, rest: number, aimed: number) => { joints[`${side}.${name}`] = rest + (aimed - rest) * r; };
      put('shoulderPitch', 2 + sign * s * (30 + 14 * run) * sway + 34 * air * up * (1 - soar) + 26 * skate + 44 * soar - 34 * skid - 10 * crouch, -88 - pitch - leanX);
      // Arms fly out in a fall, and with the side that is pushed.
      put('shoulderRoll', 14 + 16 * air + 8 * skate + 26 * skid + 12 * air * (1 - up) * (1 - soar) + clamp(-sign * shoveLeft * 0.2, 0, 22), 5);
      put('elbow', -22 - 22 * go - 34 * run * sway - 10 * skate + 12 * soar - 14 * skid, -4);
      put('weaponPitch', 34 + 22 * soar, 88);
    }
    this.heading = yaw;
  }
}

/** How something that flies handles: radians per second, how quickly it takes up a new course, metres per second upward, energy that the afterburner takes, and how far it leans. */
interface Handling { turn: number; grip: number; rise: number; burn: number; lean: number }
const HANDLING: Record<Flyer, Handling> = {
  dreadnought: { turn: 0.54, grip: 1.5, rise: 13, burn: 24, lean: 1 },
  swarm: { turn: 1.2, grip: 2.6, rise: 22, burn: 21, lean: 1.7 },
};
export type Flyer = 'dreadnought' | 'swarm';

/** Flies like a ship: a throttle that stays where it is put, a bow that has to come around. The core of a swarm does too, only lighter. */
export class ShipPilot extends Pilot {
  readonly ceiling = 78;
  readonly scale: number;
  private hand: Handling;
  readonly camera: Following;
  /** Set by W and S, and stays where it is. */
  engine = 0.35;
  private turn = 0;
  private climb = 0;
  private surge = 0;

  constructor(view: View, bp: Blueprint, readonly craft: Flyer, prepare: (unit: Unit) => void, rows: number) {
    super(view, bp, craft, prepare, rows);
    const small = craft === 'swarm';
    // A big hull comes around like one.
    const { turn, grip, rise, ...rest } = HANDLING[craft], { heft } = this.tuning;
    this.hand = { ...rest, turn: turn * weigh(1.35, 0.8, heft), grip: grip * weigh(1.3, 0.8, heft), rise: rise * weigh(1.25, 0.85, heft) };
    this.scale = small ? 7 : 22;
    // Twice the ship does not get twice the distance, or it would look no bigger than before.
    this.camera = small ? { height: this.box.max.y + 5, distance: 27, side: 0 } : { height: this.box.max.y + 6, distance: clamp(this.size.z * 1.3, 64, 100), side: 0 };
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
    // A core is too small to go through a house. It slides along the wall, and rises until it is over the roof.
    if (this.craft === 'dreadnought') this.plough(dt, world, fx, fz);
    else if (world.collide(pos, 2.6)) vel.y = damp(vel.y, 14, 6, dt);
    const floor = world.height(pos.x, pos.z) - this.box.min.y + (this.craft === 'swarm' ? 2.5 : 5);
    if (pos.y < floor) { pos.y = damp(pos.y, floor, 6, dt); vel.y = Math.max(0, vel.y); }
    const most = Math.max(0, world.height(pos.x, pos.z)) + this.ceiling;
    if (pos.y > most) { pos.y = damp(pos.y, most, 4, dt); vel.y = Math.min(0, vel.y); }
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
