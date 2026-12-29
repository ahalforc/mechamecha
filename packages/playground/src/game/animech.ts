import * as THREE from 'three';
import type { Blueprint } from '#engine';
import type { Unit } from '../engine/assembly/unit.ts';
import { bipedGait, quadGait, wingBeat, type Joints } from '../models/animech/content/gaits.ts';
import { clips } from '../models/animech/content/swings.ts';
import type { PlayerState } from '../net/protocol.ts';
import { DEG, FOLDED, MechPilot, Spring, clamp, damp, weigh, type Controls } from './pilot.ts';
import type { Hop } from './sphere.ts';
import type { View } from './view.ts';
import type { World } from './world.ts';

/** Energy per second to rise on boosters, to beat wings and to fly flat out, and what a pounce and a kick off a wall take at once. Running costs nothing, however fast. */
const BURN = { lift: 11, beat: 5, fly: 9, dash: 8, kick: 3 };
const GRAVITY = 38;
/** Height above the ground at which boosters give out, and wings. */
const CEILING = { leap: 40, wings: 70 };
/** Compared to a run: a gallop, a glide, a flight. */
const FAST = { gallop: 1.85, glide: 1.5, fly: 2.45 };
/** Seconds that a press of the jump key waits for the ground, and that the ground still counts after it is gone. */
const EARLY = 0.14, LATE = 0.12;
/** How far the body may point away from where it runs, to bring its guns to bear. The neck and the turrets do the rest. */
const TWIST = 0.9;

const wrap = (a: number) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

/* ---- what the legs do when they are not walking. All of it is added to the stance. ---- */

const CROUCH: Joints = { forePitch: 24, foreKnee: -44, foreAnkle: 20, hipPitch: -22, knee: 40, ankle: -18 };
/** On four legs. */
const FOUR = {
  up: { forePitch: -70, foreKnee: 10, foreAnkle: -10, hipPitch: 44, knee: -26, ankle: 30, toe: 20, chest: -8, rump: 10, tailLift: 8 },
  down: { forePitch: -46, foreKnee: 8, foreAnkle: 12, hipPitch: -14, knee: 20, ankle: -4, chest: 6, rump: -8, tailLift: 16 },
  dash: { forePitch: -88, foreKnee: 22, foreAnkle: -34, foreRoll: 6, hipPitch: 48, knee: -34, ankle: 36, chest: -10, rump: 12, tailLift: 14 },
  skid: { forePitch: -38, foreKnee: 12, foreAnkle: 34, hipPitch: -44, knee: 34, ankle: 18, chest: -4, rump: -8, tailLift: -6 },
  dive: { forePitch: -84, foreKnee: 26, foreAnkle: -40, foreRoll: 9, hipPitch: 46, knee: -30, ankle: 34, chest: -4, rump: 8, tailLift: 18 },
} satisfies Record<string, Joints>;
/** On two. A pounce goes claws first. */
const TWO = {
  up: { 'L.hipPitch': -34, 'L.knee': 30, 'R.hipPitch': 30, 'R.knee': -8, ankle: 12, toe: 16, shoulderRoll: 20, shoulderPitch: 12, chest: -5, tailLift: -6 },
  down: { hipPitch: -30, knee: 24, ankle: 4, shoulderRoll: 24, shoulderPitch: -14, chest: 5, tailLift: 14 },
  dash: { hipPitch: -54, knee: -14, ankle: 34, toe: -18, shoulderPitch: -34, shoulderRoll: 26, elbow: 30, chest: -12, tailLift: -12 },
  skid: { 'L.hipPitch': -50, 'R.hipPitch': -26, knee: 24, 'L.ankle': 38, 'R.ankle': 14, shoulderRoll: 26, chest: 6, tailLift: -10 },
  dive: { hipPitch: -68, knee: 16, ankle: 26, toe: -24, shoulderPitch: -40, shoulderRoll: 34, elbow: 20, tailLift: 20 },
} satisfies Record<string, Joints>;
/** In flight: legs along the tail, or hanging down on the spot. */
const TRAIL: Joints = { hipPitch: 100, knee: -56, ankle: 26, toe: 42 }, HANG: Joints = { hipPitch: 26, knee: 6, ankle: 14, toe: 30 };

/** A joint that this moves: the name it has in a pose, that of its channel, where it is at rest, and where it is with the wings folded. */
interface Bone { key: string; channel: string; rest: number; folded: number }
/** Kinds of parts that are flesh, so to speak. Packs and pods look after themselves. */
const FLESH = new Set(['beast', 'head', 'foreleg', 'hindleg', 'arm', 'wing', 'tail']);

/**
 * A machine in the shape of an animal. It runs where the stick points, nose first, and the camera is free to look elsewhere:
 *
 *   on the ground   a trot, and with Shift held a gallop that costs nothing
 *   Shift           a pounce. Hulks charge instead
 *   Space           a leap, long out of a gallop. Held, boosters carry it for a while
 *   with a trigger  it turns to its target as far as its way allows, or walks backwards
 *   wings           Space takes off and climbs, letting go glides for free, Shift flies to where you look, C stoops
 */
export class AnimechPilot extends MechPilot {
  /** Has wings, and knows what they are for. */
  readonly winged: boolean;
  /** Goes on all fours. */
  readonly four: boolean;
  /** Beats its wings to get to where the player looks. */
  flying = false;
  private lifting = false;
  /** Seconds since it last pushed off, that a jump is still wanted for, and that the ground is still remembered. */
  private since = 9;
  private wish = 0;
  private late = 0;
  /** Walks backwards, because its target is behind where it goes. */
  private backing = false;
  private bones: Bone[];
  private readonly rest: { height: number; distance: number };
  /** Hips to ground. */
  private readonly leg: number;
  /** How far ahead of its middle the nose is, for walls. */
  private readonly nose: number;
  private nod = new Spring(130, 17);
  private bank = new Spring(105, 15);
  /** Tilt of the ground under its feet, in degrees, nose up. */
  private slope = { goal: 0, now: 0 };
  private leap = 0;
  private spread = 0;
  private beat = 0;
  private wing = 0;
  private maw = 0;
  private fall = 0;
  override get ceiling() { return this.winged ? CEILING.wings : CEILING.leap; }
  private prior = { vel: new THREE.Vector3(), yaw: 0 };
  override hop(h: Hop) { super.hop(h); h.along(this.prior.vel); this.prior.yaw += h.turn; }
  private jolt = new THREE.Vector3();
  private veer = 0;

  constructor(view: View, bp: Blueprint, prepare: (unit: Unit) => void, rows: number) {
    super(view, bp, prepare, rows, 'animech');
    const { actor, box, size, camera } = this, { instances } = actor.unit, hind = instances.find((i) => i.def.kind === 'hindleg');
    this.winged = instances.some((i) => i.def.kind === 'wing');
    this.four = instances.some((i) => i.def.kind === 'foreleg');
    this.leg = clamp(hind ? new THREE.Vector3().setFromMatrixPosition(hind.object.matrixWorld).y - actor.pos.y : 6, 3.5, 9);
    this.nose = clamp(box.max.z * 0.55, 2.6, 5.4);
    this.bones = instances.filter((i) => FLESH.has(i.def.kind)).flatMap((i) => i.joints.filter((j) => !j.def.follow && !j.def.slide && !j.def.spin && !j.def.fireSpin && (j.def.deploy === undefined || j.def.channel === 'jaw'))
      .map(({ def: { channel, rest } }): Bone => ({ key: i.side ? `${i.side}.${channel}` : channel, channel, rest, folded: (this.winged ? FOLDED[channel] : undefined) ?? rest })));
    // The view hangs behind the tail, high enough to see over the back.
    this.rest = { height: clamp(size.y * 1.04, 9.5, 14), distance: clamp(12 - box.min.z, 19, 27) };
    Object.assign(camera, { ...this.rest, side: 4.2, widen: 11, lag: 0.03 });
    Object.assign(actor.pose, { ease: 21, holds: ['jaw'] });
  }

  /** 0..1, from a run to flat out. */
  get rush() { return clamp((Math.hypot(this.vel.x, this.vel.z) - this.tuning.speed * 1.15) / (this.tuning.speed * 0.6), 0, 1); }

  override move(dt: number, c: Controls, world: World, aim: THREE.Vector3) {
    const { pos, vel, tuning, wall, camera, rest, winged } = this, { heft } = tuning, fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), up = -Math.sin(c.pitch), level = Math.cos(c.pitch);
    let wx = fx * c.z - fz * c.x, wz = fz * c.z + fx * c.x;
    const l = Math.hypot(wx, wz), moving = l > 0.05;
    if (l > 1) { wx /= l; wz /= l; }
    const run = tuning.speed * (this.overdrive > 0 ? 1.3 : 1) * (1 - this.rooted * 0.6), before = Math.hypot(vel.x, vel.z), most = winged ? CEILING.wings : CEILING.leap, room = clamp((world.height(pos.x, pos.z) + most - pos.y) / 12, 0, 1);
    this.since += dt;
    this.wish = c.jump ? EARLY : Math.max(0, this.wish - dt);
    this.late = this.grounded ? LATE : Math.max(0, this.late - dt);
    this.hang = Math.max(0, this.hang - dt);
    if (this.lunge > 0 && (this.lunge -= dt) <= 0) { this.lunge = 0; vel.multiplyScalar(this.stop); }

    /* ---- the pounce ---- */
    if (c.dash && this.pay(BURN.dash)) {
      const d = new THREE.Vector3(moving ? wx / Math.min(1, l) : fx, 0, moving ? wz / Math.min(1, l) : fz).normalize(), aloft = !this.grounded;
      if (aloft && winged && (c.z > 0 || !moving)) d.set(d.x * level, clamp(up, -0.85, 0.7 * room), d.z * level).normalize();
      const fast = tuning.speed * weigh(3.1, 2.35, heft);
      vel.x = d.x * fast; vel.z = d.z * fast;
      // Off all four feet at once, unless there is too much of it for that.
      if (aloft) vel.y = winged ? d.y * fast : Math.max(vel.y * 0.3, 2); else if (heft < 0.7) { vel.y = weigh(9.5, 6, heft); this.grounded = false; this.since = 0; }
      this.dashing = 0.26; this.lunge = 0; this.diving = false; this.dashes++;
      this.events.push({ kind: 'dash', force: 1 });
      this.stunt(d.x * fx + d.z * fz, d.x * fz - d.z * fx);
    } else if (this.dashing > 0 && (this.dashing -= dt) <= 0) {
      this.dashing = 0;
      if (!c.boost || !moving) { vel.x *= 0.5; vel.z *= 0.5; }
    }

    /* ---- along the ground, or through the air ---- */
    const free = !this.dashing && !this.lunge && !this.diving;
    this.flying = winged && !this.grounded && free && c.boost && (moving || c.up) && this.spend(BURN.fly, dt);
    this.boosting = this.flying || (c.boost && moving && !this.diving && (this.grounded || before > run * 1.2));
    const against = moving && vel.x * wx + vel.z * wz < -0.3 * before, brakes = this.grounded && free && before > run * (this.skid > 0.3 ? 0.35 : 1.2) && (!moving || against);
    this.skid = damp(this.skid, brakes ? 1 : 0, brakes ? 14 : 9, dt);
    if (!free) {
      // A pounce, a lunge and a stoop go where they were sent.
    } else if (this.flying) {
      const goal = new THREE.Vector3(fx * c.z * level - fz * c.x, up * c.z + (c.up ? 0.6 : 0) - (c.down ? 0.8 : 0), fz * c.z * level + fx * c.x);
      if (goal.y > 0) goal.y *= room;
      if (goal.lengthSq() > 1) goal.normalize();
      vel.lerp(goal.multiplyScalar(run * FAST.fly), 1 - Math.exp(-weigh(4.2, 2.8, heft) * dt));
    } else if (moving) {
      const gallop = this.boosting ? FAST.gallop : 1, back = this.backing ? 0.72 : 1;
      if (this.grounded) this.steer(wx, wz, run * gallop * back * Math.min(1, l), weigh(9.5, 5.5, heft) * (this.boosting ? 0.72 : 1), weigh(7, 3.8, heft) * (this.boosting ? 0.62 : 1), dt);
      else if (winged) this.steer(wx, wz, run * FAST.glide * Math.min(1, l), weigh(4.6, 3, heft), 1.6, dt, 0.7);
      // Without wings there is not much to steer with. What it left the ground with, it keeps.
      else this.steer(wx, wz, Math.max(run, Math.min(before, run * 2.6)) * Math.min(1, l), 2.6, 2.4, dt, 0.3);
    } else { const rate = this.grounded ? (brakes ? 3.8 : weigh(11, 6, heft)) : winged ? 1.4 : 0.6; vel.x = damp(vel.x, 0, rate, dt); vel.z = damp(vel.z, 0, rate, dt); }

    /* ---- up ---- */
    this.lifting = false;
    if (this.wish > 0 && !this.diving && (this.grounded || this.late > 0)) {
      // Out of a gallop it goes far.
      const far = before > run * 1.4;
      if (far && before < run * 2.6) { vel.x *= 1.12; vel.z *= 1.12; }
      this.dashing = 0;
      this.off(weigh(25, 17.5, heft), 'jump', far ? 1.4 : 1);
    } else if (this.wish > 0 && !this.diving && wall.ago < 0.22 && this.pay(BURN.kick)) {
      vel.x = wall.x * run * 1.5 + wx * run * 0.7; vel.z = wall.z * run * 1.5 + wz * run * 0.7;
      wall.ago = 9;
      this.off(weigh(24, 18, heft), 'kick', 1);
    } else if (!this.grounded && !this.flying && free && c.up && this.since > 0.24 && room > 0.02 && this.spend(winged ? BURN.beat : BURN.lift, dt)) {
      this.lifting = true;
      const climb = (winged ? weigh(16, 12, heft) : weigh(14, 10, heft)) * room;
      vel.y = vel.y < climb ? Math.min(climb, vel.y + (GRAVITY + 26) * dt) : damp(vel.y, climb, 4, dt);
    }
    // A short press is a short leap.
    if (!c.up && vel.y > 7 && this.since < 0.3 && free && !this.flying) vel.y = damp(vel.y, 5, 10, dt);
    if (!this.grounded && !this.flying && free) {
      if (winged && !c.down) {
        // It glides, and sinks slower the faster it goes.
        const sink = this.lifting ? vel.y : -clamp(6.5 - before * 0.22, 1.6, 6.5);
        if (vel.y > sink) vel.y = Math.max(sink, vel.y - GRAVITY * 0.7 * dt); else vel.y = damp(vel.y, sink, 5, dt);
      } else {
        const weight = this.hang > 0 && vel.y < 4 ? 0.12 : this.lifting ? 1 : vel.y < 0 ? 1.2 : 1;
        vel.y -= GRAVITY * world.pull * weight * dt + (c.down ? 60 * dt : 0);
        if (this.hang > 0 && vel.y < -1) vel.y = damp(vel.y, -1, 9, dt);
        // Dry, the boosters still break its fall.
        if (c.up && this.spent && vel.y < -10) vel.y = damp(vel.y, -10, 5, dt);
      }
      vel.y = Math.max(vel.y, c.down ? -72 : -56);
    }

    this.travel(dt, world);
    this.level(world);
    if (!this.flying && !this.lifting && !this.dashing) this.regain(tuning.recharge * (this.grounded ? 1.5 : winged ? 0.8 : 1), dt);
    this.throttle = damp(this.throttle, this.dashing || this.diving ? 1.35 : this.lifting || this.flying ? 1.15 : this.boosting ? 0.9 : moving ? 0.4 : 0.15, 12, dt);

    /* ---- where it faces ---- */
    const quick = Math.hypot(vel.x, vel.z), way = Math.atan2(vel.x, vel.z), face = Math.atan2(aim.x - pos.x, aim.z - pos.z);
    let toward = this.heading, rate = weigh(10, 6, heft);
    const off = Math.abs(wrap(face - way));
    // It would rather turn around than run backwards, but not with a target in its jaws.
    this.backing = c.busy && !this.boosting && this.grounded && quick > 2 && off > (this.backing ? 1.5 : 2);
    if (this.lunge > 0 || this.rooted > 0 || this.diving) { toward = face; rate = 24; }
    else if (c.busy && (quick < 2.5 || !moving)) toward = face;
    else if (c.busy) { const along = this.backing ? way + Math.PI : way; toward = along + clamp(wrap(face - along), -TWIST, TWIST); }
    else if (quick > 3) toward = way;
    else if (moving) toward = Math.atan2(wx, wz);
    const yaw = this.heading + wrap(toward - this.heading) * (1 - Math.exp(-rate * dt));
    this.actor.yaw = yaw;

    const { rush } = this;
    camera.distance = damp(camera.distance, rest.distance * (1 + 0.08 * rush + (this.grounded ? 0 : 0.08)), 4, dt);
    camera.height = damp(camera.height, rest.height * (1 + 0.06 * rush), 5, dt);
    this.maw = damp(this.maw, c.busy || this.rooted ? 22 : this.boosting ? 13 : 0, 8, dt);
    this.animate(dt, yaw);
  }

  /** Pays for something at once, if there is enough. */
  private pay(amount: number) {
    if (this.overdrive > 0) return true;
    if (this.energy < amount) return false;
    this.energy -= amount;
    return true;
  }

  private off(speed: number, kind: 'jump' | 'kick', force: number) {
    this.vel.y = speed;
    this.grounded = false; this.wish = this.late = this.since = this.hang = 0; this.lunge = 0;
    this.crouch.v -= 5;
    this.events.push({ kind, force });
  }

  /** Changes where it goes without giving up how fast. A heavy one takes a wider curve. */
  private steer(wx: number, wz: number, top: number, turn: number, rate: number, dt: number, loss = 2.2) {
    const { vel } = this, fast = Math.hypot(vel.x, vel.z), l = Math.hypot(wx, wz) || 1, x = wx / l, z = wz / l;
    if (fast < 2 || (vel.x * x + vel.z * z) / fast < -0.35) { vel.x = damp(vel.x, x * top, rate, dt); vel.z = damp(vel.z, z * top, rate, dt); return; }
    const k = 1 - Math.exp(-turn * dt), dx = vel.x / fast + (x - vel.x / fast) * k, dz = vel.z / fast + (z - vel.z / fast) * k, n = Math.hypot(dx, dz) || 1, now = damp(fast, top, fast > top ? loss : rate, dt);
    vel.x = (dx / n) * now; vel.z = (dz / n) * now;
  }

  /** The body is long, so its nose meets a wall before its middle does. */
  private travel(dt: number, world: World) {
    const { pos, vel, wall, nose } = this, n = Math.max(1, Math.ceil((vel.length() * dt) / 1.2)), h = dt / n, sx = Math.sin(this.heading), sz = Math.cos(this.heading), tip = new THREE.Vector3();
    wall.ago += dt;
    for (let i = 0; i < n; i++) {
      this.was.copy(pos);
      pos.addScaledVector(vel, h);
      const gx = pos.x, gz = pos.z;
      tip.set(pos.x + sx * nose, pos.y, pos.z + sz * nose);
      if (world.collide(tip, 1.7)) { pos.x = tip.x - sx * nose; pos.z = tip.z - sz * nose; }
      world.collide(pos, 2.1);
      const nx = pos.x - gx, nz = pos.z - gz, l = Math.hypot(nx, nz);
      if (l > 1e-4) {
        Object.assign(wall, { x: nx / l, z: nz / l, ago: 0 });
        const lost = vel.x * wall.x + vel.z * wall.z;
        if (lost < 0) { vel.x -= wall.x * lost; vel.z -= wall.z * lost; }
      }
      const ground = world.floor(pos.x, pos.z, this.was.y), slope = ground - world.floor(this.was.x, this.was.z, this.was.y);
      if (pos.y <= ground || (this.grounded && vel.y <= 0 && pos.y - ground < Math.max(0.6, -slope + 0.4))) {
        if (!this.grounded && vel.y < -8) this.touch(clamp(-vel.y / 42, 0.2, 1));
        pos.y = ground; vel.y = 0; this.grounded = true;
      } else this.grounded = false;
    }
  }

  /** On four legs it stands along a hillside, not across it. */
  level(world: World) {
    const { pos, slope, heading } = this, reach = this.leg * 0.65, x = Math.sin(heading) * reach, z = Math.cos(heading) * reach;
    const rise = this.four && this.grounded ? world.floor(pos.x + x, pos.z + z, pos.y + 2) - world.floor(pos.x - x, pos.z - z, pos.y + 2) : 0;
    // A step that high is the edge of a roof.
    slope.goal = Math.abs(rise) > reach * 1.3 ? 0 : Math.atan2(rise, reach * 2) * DEG;
  }

  /** It does not stop for a landing. The legs take it, and it runs on. */
  protected override touch(force: number) {
    this.crouch.v += force * 19;
    this.events.push({ kind: 'land', force });
  }

  /** Something with wings rolls out of the way. Everybody else just goes. */
  protected override stunt(ahead: number, left: number) {
    if (this.winged && !this.grounded && Math.abs(left) > Math.abs(ahead)) this.actor.unit.act(clips.corkscrew, null, left > 0 ? 'L' : 'R');
  }

  protected override trace(dt: number, s: PlayerState, before: number, aim: THREE.Vector3) {
    this.flying = this.winged && this.boosting && !this.grounded;
    this.lifting = !this.grounded && !this.flying && this.vel.y > 7;
    this.backing = this.grounded && Math.hypot(this.vel.x, this.vel.z) > 2 && Math.abs(wrap(Math.atan2(this.vel.x, this.vel.z) - this.actor.yaw)) > 1.9;
    this.maw = damp(this.maw, this.boosting ? 13 : 6, 8, dt);
    super.trace(dt, s, before, aim);
  }

  protected override animate(dt: number, yaw: number) {
    const { vel, actor, four, winged, prior, jolt, leg, tuning } = this, { joints } = actor.pose, fx = Math.sin(yaw), fz = Math.cos(yaw), speed = Math.hypot(vel.x, vel.z);
    if (dt > 0) {
      const k = 1 - Math.exp(-10 * dt), most = 90;
      jolt.x += (clamp((vel.x - prior.vel.x) / dt, -most, most) - jolt.x) * k; jolt.z += (clamp((vel.z - prior.vel.z) / dt, -most, most) - jolt.z) * k;
      this.veer += (clamp(wrap(yaw - prior.yaw) / dt, -5, 5) - this.veer) * k;
      prior.vel.copy(vel); prior.yaw = yaw;
    }
    const { veer } = this, shove = jolt.x * fx + jolt.z * fz;

    /* ---- steps: longer the faster it goes, and an elephant never gallops ---- */
    // Turning on the spot takes steps, too.
    const pace = Math.max(speed, Math.abs(veer) * 3.4), run = Math.min(clamp((pace - 5) / Math.max(8, tuning.speed * 1.65 - 5), 0, 1), four && tuning.heft > 0.85 ? 0.5 : 1), bold = clamp((pace - 4) / 22, 0, 1), reach = 15 + 25 * bold, lift = 30 + (four ? 16 : 26) * bold;
    const stride = 4 * leg * Math.sin(reach / DEG) * (1 + 0.42 * Math.max(0, run * 2 - 1)), was = this.gait;
    this.gait += (this.backing ? -1 : 1) * Math.min(pace / stride, 2.3) * dt * Math.PI * 2;
    this.air = damp(this.air, this.grounded ? 0 : 1, this.grounded ? 13 : 9, dt);
    this.leap = damp(this.leap, this.dashing > 0 || (this.lunge > 0.02 && !four) ? 1 : 0, this.dashing > 0 ? 18 : 7, dt);
    this.spread = damp(this.spread, winged && !this.grounded ? 1 : 0, this.grounded ? 7 : 11, dt);
    this.fall = damp(this.fall, this.diving ? 1 : 0, 13, dt);
    const { air, leap, skid, spread, fall } = this, crouch = clamp(this.crouch.to(0, dt), -0.25, 1.1), go = Math.min(1, pace / 3) * (1 - air) * (1 - skid);
    if (this.grounded && skid < 0.4 && pace > 2 && Math.floor(was / Math.PI) !== Math.floor(this.gait / Math.PI)) {
      this.events.push({ kind: 'step', force: Math.min(1, pace / 18) * weigh(0.7, 1.25, tuning.heft), side: Math.floor(this.gait / Math.PI) & 1 ? -1 : 1 });
      this.crouch.v += Math.min(1, pace / 18) * 1.1;
    }

    /* ---- wings ---- */
    const rising = clamp(Math.atan2(vel.y, Math.max(6, speed)) * DEG, -70, 60), force = this.lifting ? 1 : this.flying ? 0.55 + clamp(vel.y / 24, 0, 0.45) : speed < 8 ? 0.7 : 0.1;
    this.beat = damp(this.beat, this.diving || vel.y < -24 ? 0 : force, 6, dt);
    this.wing += dt * (3.4 + this.beat * 7.5);

    const steps = four ? quadGait({ a: this.gait, reach, lift, run }) : bipedGait({ a: this.gait, reach, lift, run }), body = four ? FOUR : TWO, rise = clamp((vel.y + 8) / 20, 0, 1), jump = air * (1 - leap) * (1 - spread) * (1 - fall), trail = clamp((speed - 6) / 14, 0, 1);
    const swoop = Math.max(fall, clamp((-vel.y - 16) / 24, 0, 1)), loose = spread * (1 - fall);
    const parts: readonly (readonly [Joints, number])[] = [
      [steps, go * (1 - leap)], [CROUCH, crouch * (1 - air * 0.6)], [body.up, jump * rise], [body.down, jump * (1 - rise)], [body.dash, leap * (1 - spread)], [body.skid, skid * (1 - air) * (1 - leap)],
      [TRAIL, loose * trail], [HANG, loose * (1 - trail)], [body.dive, fall], [wingBeat(this.wing, this.beat), spread * (1 - swoop)], [STOOP, spread * swoop],
    ];
    // The tail hangs behind in a curve, and the chest goes first.
    const curve = clamp(veer * 9, -24, 24), drag = clamp(-vel.y * 0.7, -16, 26) * air;
    for (const { key, channel, rest, folded } of this.bones) {
      let v = winged ? folded + (rest - folded) * spread : rest;
      for (const [set, k] of parts) if (k) v += (set[key] ?? set[channel] ?? 0) * k;
      if (channel === 'chestYaw') v += curve * 0.5; else if (channel === 'jaw') v += this.maw; else if (channel === 'tailLift') v += drag + run * 5; else if (/^tail\d/.test(channel)) v -= curve * 0.45;
      joints[key] = v;
    }

    /* ---- the body goes with it ---- */
    const { slope } = this, gallop = Math.max(0, run * 2 - 1) * go;
    slope.now = damp(slope.now, slope.goal * (1 - air), 9, dt);
    const nod = this.nod.to((four ? 0 : 3 + run * 7) * (1 - air) + clamp(shove * -0.06, -7, 7) - skid * (four ? 9 : 14) - rising * air * (winged ? 0.75 : 0.5) + crouch * 4, dt);
    const bank = this.bank.to(clamp(-veer * Math.min(speed, 34) * (spread > 0.5 ? 0.62 : 0.26), spread > 0.5 ? -52 : -17, spread > 0.5 ? 52 : 17), dt);
    actor.pose.attitude = [nod - slope.now + (four ? Math.cos(this.gait - 0.3) * 5.5 * gallop : 0), 0, bank];
    // All four feet leave the ground in a gallop, and a body in the air stays where it was on its legs.
    actor.raise = gallop * (0.55 + 0.75 * Math.sin(this.gait - 0.6)) * (four ? 1 : 0.6) + air * (spread * leg * 0.62 + (1 - spread) * leg * 0.2) + Math.sin(this.wing - 0.5) * -0.8 * this.beat * spread;
    this.heading = yaw;
  }
}

/** Wings half closed, and down. */
const STOOP: Joints = { wingFold: 46, wingSweep: 34, flap: 10, neckPitch: -6 };
