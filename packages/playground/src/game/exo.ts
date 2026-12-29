import * as THREE from 'three';
import type { Blueprint } from '#engine';
import type { Instance, Unit } from '../engine/assembly/unit.ts';
import { stunts } from '../models/exo/content/stunts.ts';
import type { PlayerState } from '../net/protocol.ts';
import { DEG, MechPilot, Spring, clamp, damp, weigh, type Controls, type Gait } from './pilot.ts';
import type { View } from './view.ts';
import type { World } from './world.ts';

/** Energy per second to fly and to rise, and what a dash and a hop in the air take at once. Running costs nothing, however fast. */
const BURN = { fly: 10, lift: 8, dash: 8, hop: 5 };
const GRAVITY = 40;
/** Height above the ground at which the wings find no hold any more. */
const CEILING = 72;
/** Compared to running: a sprint, a flight, a dash. */
const FAST = { sprint: 2.05, fly: 2.7, dash: 4.4 };
/** Seconds that a press of the jump key waits for the ground, and that the ground still counts after it is gone. */
const EARLY = 0.13, LATE = 0.1;
/** Seconds along a wall, or up one, before the feet let go. */
const CLING = 1.5;
/** Half the width of the shoulders. */
const WIDE = 0.42;

const GAIT: Gait = { pace: 0.62, cadence: 3.1, stride: 1.3, prone: 64, climb: 0.9, spring: [230, 22, 195, 19] };

/** A gun on its mounting point, before it takes off: where it floats, seen from the ground point of the exo, and whether it gets any power. */
export interface Mount { inst: Instance; home: THREE.Vector3; live: boolean }

/**
 * A suit of armour, twice as tall as the one who wears it. It shares the body language of a mech and nothing of its weight:
 *
 *   on the ground   it is at full speed after a few steps, and turns without losing any of it
 *   Shift           a dash wherever the stick points, two in a row if you like. Held, a sprint, for free
 *   Space           a jump. Again in the air, a hop in any direction. Held, the wings lift it
 *   Shift aloft     a dash to where you look, and then flight to where you look
 *   walls           Shift held, it runs along them and up them. Space kicks off
 *   C               on the ground a slide that keeps its speed, and a jump out of it is the fastest start there is. In the air, down
 */
export class ExoPilot extends MechPilot {
  override readonly scale: number = 1.1;
  readonly mounts: Mount[];
  /** Goes to where the player looks, on its wings. */
  flying = false;
  /** Seconds since it last pushed off, that a jump is still wanted for, and that the ground is still remembered. */
  private since = 9;
  private wish = 0;
  private late = 0;
  private lifting = false;
  sliding = false;
  /** Seconds on this wall so far. */
  private cling = 0;
  private climbing = false;
  private fan = new Spring(170, 16, 20);
  private sweep = new Spring(170, 16, 30);
  private drag = new Spring(90, 9);
  private rest: { height: number; distance: number };
  /** Seconds that it has been standing around. */
  private calm = 0;
  private ends: { bone: THREE.Object3D; local: THREE.Vector3; at: THREE.Vector3; was: THREE.Vector3 }[];

  constructor(private stage: View, bp: Blueprint, prepare: (unit: Unit) => void, rows: number) {
    super(stage, bp, prepare, rows, 'exo', GAIT);
    const { actor, supply, camera } = this, h = clamp(this.size.y, 1.1, 1.7);
    this.rest = { height: h * 1.02, distance: h * 2.75 };
    Object.assign(camera, { ...this.rest, side: h * 0.5, widen: 12, lag: 0.016 });
    Object.assign(actor.pose, { ease: 22, holds: ['wingYaw', 'wingFan'] });
    this.mounts = actor.unit.instances.filter((i) => i.def.kind === 'gun').map((inst) => ({ inst, home: new THREE.Vector3().setFromMatrixPosition((inst.bones.at(-1) ?? inst).object.matrixWorld).sub(actor.pos), live: !supply!.cold.has(inst.path) }));
    // The corner of a wing that is farthest out. It hangs on the last bone that has any size.
    const back = actor.pos.clone().setY(actor.pos.y + h * 0.7);
    this.ends = actor.unit.instances.filter((i) => i.def.kind === 'wing').flatMap((inst) => {
      const bone = inst.bones.findLast((b) => b.mesh)?.object, far = actor.unit.corners(inst.path, false).sort((a, b) => b.distanceTo(back) - a.distanceTo(back))[0];
      return bone && far ? [{ bone, local: far.applyMatrix4(bone.matrixWorld.clone().invert()), at: new THREE.Vector3(), was: new THREE.Vector3() }] : [];
    });
  }

  /** Where the ends of its wings are, and where they were. */
  tips() { for (const e of this.ends) e.at.copy(e.local).applyMatrix4(e.bone.matrixWorld); return this.ends; }

  override get bulk() { return super.bulk * 1.35; }
  protected override get flat() { return this.flying; }
  /** 0..1, from a run to flat out. */
  get rush() { return clamp((this.vel.length() - this.tuning.speed * 1.1) / (this.tuning.speed * 1.7), 0, 1); }

  override move(dt: number, c: Controls, world: World, aim: THREE.Vector3) {
    const { pos, vel, tuning, wall, camera, rest } = this, fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), up = -Math.sin(c.pitch), level = Math.cos(c.pitch);
    let wx = fx * c.z - fz * c.x, wz = fz * c.z + fx * c.x;
    const l = Math.hypot(wx, wz), moving = l > 0.05;
    if (l > 1) { wx /= l; wz /= l; }
    const run = tuning.speed * (this.overdrive > 0 ? 1.3 : 1) * (1 - this.rooted * 0.55), before = Math.hypot(vel.x, vel.z), ceiling = clamp((world.height(pos.x, pos.z) + CEILING - pos.y) / 10, 0, 1);
    this.since += dt;
    this.wish = c.jump ? EARLY : Math.max(0, this.wish - dt);
    this.late = this.grounded ? LATE : Math.max(0, this.late - dt);
    this.hang = Math.max(0, this.hang - dt);
    if (this.lunge > 0 && (this.lunge -= dt) <= 0) { this.lunge = 0; vel.multiplyScalar(this.stop); }

    if (c.dash && this.pay(BURN.dash)) {
      const d = new THREE.Vector3(moving ? wx / Math.min(1, l) : fx, 0, moving ? wz / Math.min(1, l) : fz).normalize(), aloft = !this.grounded;
      // Off the ground it goes where the eyes go.
      if (aloft && (c.z > 0 || !moving)) d.set(d.x * level, clamp(up, -0.85, 0.85 * ceiling), d.z * level).normalize();
      vel.copy(d).multiplyScalar(tuning.speed * FAST.dash * weigh(1.06, 0.98, tuning.heft));
      this.dashing = 0.15; this.lunge = 0; this.diving = false; this.dashes++; this.flying = aloft; this.since = 9; this.cling = 0;
      this.events.push({ kind: 'dash', force: 1 });
      this.stunt(d.x * fx + d.z * fz, d.x * fz - d.z * fx);
    } else if (this.dashing > 0 && (this.dashing -= dt) <= 0) {
      this.dashing = 0;
      // Whoever holds on keeps the speed. Whoever lets go stands where they wanted to be.
      if (!c.boost || !moving) { vel.x *= 0.36; vel.z *= 0.36; }
      vel.y *= 0.4;
    }

    const free = !this.dashing && !this.lunge && !this.diving;
    if (this.grounded || !c.boost || this.diving || this.lunge > 0) this.flying = false;
    else if (c.up && this.since > 0.26 && !this.treads) this.flying = true;
    if (this.flying && !this.dashing && !this.spend(BURN.fly, dt)) this.flying = false;
    this.boosting = c.boost && !this.diving && (this.flying || (moving && (this.grounded || this.treads || before > run * 1.2)));

    /* ---- along the ground, a wall, or through the air ---- */
    this.sliding = this.grounded && c.down && free && !this.rooted && before > run * (this.sliding ? 0.45 : 0.8);
    const back = moving && vel.x * wx + vel.z * wz < -0.35 * before, brakes = this.grounded && free && !this.sliding && before > run * (this.skid > 0.3 ? 0.4 : 1.25) && (!moving || back);
    this.skid = damp(this.skid, this.sliding || brakes ? 1 : 0, 18, dt);
    this.stoop = this.sliding ? 0.62 : 0;
    this.onWall(dt, c, wx, wz, moving, run);
    if (!free) {
      // A dash, a lunge and a dive go where they were sent.
    } else if (this.sliding) {
      // Downhill it even gains.
      const ahead = world.floor(pos.x + (vel.x / before) * 0.8, pos.z + (vel.z / before) * 0.8, pos.y, true), fall = clamp((pos.y - ahead) / 0.8, -0.6, 0.6);
      this.steer(moving ? wx : vel.x / before, moving ? wz : vel.z / before, before * Math.exp((fall * 1.4 - 0.42) * dt), 2.6, 1e3, dt, 1e3);
    } else if (this.flying) {
      const goal = new THREE.Vector3(fx * c.z * level - fz * c.x, up * c.z + (c.up ? 0.6 : 0) - (c.down ? 0.8 : 0), fz * c.z * level + fx * c.x);
      if (goal.y > 0) goal.y *= ceiling;
      if (goal.lengthSq() > 1) goal.normalize();
      vel.lerp(goal.multiplyScalar(run * FAST.fly), 1 - Math.exp(-6.5 * dt));
    } else if (this.climbing) {
      // Up is up. The stick only shifts it a little to the side.
      const along = wx * wall.z - wz * wall.x;
      vel.x = damp(vel.x, wall.z * along * run * 0.6, 14, dt); vel.z = damp(vel.z, -wall.x * along * run * 0.6, 14, dt);
    } else if (moving) {
      const top = run * (this.boosting ? FAST.sprint : 1);
      if (this.grounded || this.treads) this.steer(wx, wz, top * Math.min(1, l), 21, this.boosting ? 8 : 15, dt); else this.steer(wx, wz, Math.max(top, Math.min(before, run * 3)) * Math.min(1, l), 7, 5, dt);
    } else { const rate = this.grounded ? (brakes ? 7.5 : 16) : 0.9; vel.x = damp(vel.x, 0, rate, dt); vel.z = damp(vel.z, 0, rate, dt); }

    /* ---- up ---- */
    this.lifting = false;
    if (this.wish > 0 && !this.diving) {
      if (this.grounded || this.late > 0) {
        // Out of a sprint it goes far. Out of a slide it goes further than that.
        const gain = this.sliding ? 1.22 : before > run * 1.5 ? 1.08 : 1, most = run * 3;
        if (before * gain < most) { vel.x *= gain; vel.z *= gain; }
        if (this.dashing) { this.dashing = 0; this.actor.unit.act(stunts.vault, null); }
        this.off(15.5, 'jump', before > run * 1.5 ? 1.2 : 0.8);
      } else if (wall.ago < 0.24) {
        vel.x = vel.x * 0.7 + wall.x * run * 1.15 + wx * run * 0.5; vel.z = vel.z * 0.7 + wall.z * run * 1.15 + wz * run * 0.5;
        wall.ago = 9; this.cling = 0;
        this.off(17, 'kick', 1);
        this.actor.unit.act(stunts.flip, null);
      } else if (c.jump && !this.flying && this.since > 0.14 && this.pay(BURN.hop)) {
        // In the air it can still change its mind about where to go.
        if (moving) { const keep = Math.max(before, run * 1.1); vel.x = wx * keep; vel.z = wz * keep; }
        this.off(4 + 10.5 * ceiling, 'hop', 0.8);
        this.fan.v += 900; this.sweep.v -= 700;
        if (moving && Math.abs(c.x) > Math.abs(c.z)) this.actor.unit.act(stunts.roll, null, c.x < 0 ? 'L' : 'R');
      }
    } else if (!this.grounded && !this.flying && free && !this.treads && c.up && this.since > 0.26 && ceiling > 0.05 && this.spend(BURN.lift, dt)) {
      this.lifting = true;
      const most = 14 * ceiling;
      vel.y = vel.y < most ? Math.min(most, vel.y + (GRAVITY + 50) * dt) : damp(vel.y, most, 5, dt);
    }
    // A short press is a short jump.
    if (!c.up && vel.y > 5 && this.since < 0.3 && free && !this.flying) vel.y = damp(vel.y, 4, 14, dt);
    if (!this.grounded && !this.flying && !this.treads && free) {
      // It hangs at the top for a moment, and comes down harder than it went up.
      const weight = this.hang > 0 && vel.y < 4 ? 0.12 : Math.abs(vel.y) < 3.5 ? 0.62 : vel.y < 0 ? 1.3 : 1;
      vel.y -= GRAVITY * world.pull * weight * dt + (c.down ? 90 * dt : 0);
      if (this.hang > 0 && vel.y < -1) vel.y = damp(vel.y, -1, 9, dt);
      // Dry, the wings still carry it down.
      if (c.up && this.spent && vel.y < -5.5) vel.y = damp(vel.y, -5.5, 8, dt);
      vel.y = Math.max(vel.y, c.down ? -80 : -54);
    }

    // Leans on the wall, or it would lose touch with it.
    if (this.treads) { vel.x -= wall.x * 5; vel.z -= wall.z * 5; }
    this.travel(dt, world, before);
    if (!this.flying && !this.lifting && !this.dashing) this.regain(tuning.recharge * (this.grounded || this.treads ? 1.6 : 0.9), dt);
    this.throttle = damp(this.throttle, this.dashing || this.diving ? 1.4 : this.flying || this.lifting ? 1.2 : this.boosting ? 0.8 : moving ? 0.35 : 0.15, 14, dt);

    // It turns to its target with a blade, or with a trigger down. Anything faster than a run goes nose first.
    const quick = Math.hypot(vel.x, vel.z), toward = this.lunge > 0 || this.rooted > 0 || (c.busy && !this.boosting) ? Math.atan2(aim.x - pos.x, aim.z - pos.z) : this.climbing ? Math.atan2(-wall.x, -wall.z) : quick > 3 && (moving || this.sliding || this.dashing) ? Math.atan2(vel.x, vel.z) : moving || this.grounded ? c.yaw : this.heading;
    const off = toward - this.heading, turn = off - Math.PI * 2 * Math.round(off / (Math.PI * 2)), yaw = this.heading + turn * (1 - Math.exp(-(this.rooted || this.lunge ? 30 : moving ? 17 : 7) * dt));
    this.actor.yaw = yaw;

    const { rush } = this;
    camera.distance = damp(camera.distance, rest.distance * (1 + 0.14 * rush + 0.22 * this.rooted), 5, dt);
    camera.height = damp(camera.height, rest.height * (1 + 0.12 * rush - (this.sliding ? 0.24 : 0)), 7, dt);
    this.animate(dt, yaw, c.busy || this.rooted ? aim : new THREE.Vector3(pos.x + Math.sin(yaw) * 30, pos.y + this.size.y * 0.72, pos.z + Math.cos(yaw) * 30));
  }

  /** Pays for something at once, if there is enough. */
  private pay(amount: number) {
    if (this.overdrive > 0) return true;
    if (this.energy < amount) return false;
    this.energy -= amount;
    return true;
  }

  private off(speed: number, kind: 'jump' | 'hop' | 'kick', force: number) {
    this.vel.y = Math.max(speed, Math.min(this.vel.y, speed * 1.2));
    this.grounded = this.treads = this.climbing = false; this.wish = this.late = this.since = this.hang = 0; this.lunge = 0;
    this.crouch.v -= 6;
    this.events.push({ kind, force });
  }

  /** Changes where it goes without giving up how fast. Only a turn on the heel costs something. */
  private steer(wx: number, wz: number, top: number, turn: number, rate: number, dt: number, loss = 2.8) {
    const { vel } = this, fast = Math.hypot(vel.x, vel.z), l = Math.hypot(wx, wz) || 1, x = wx / l, z = wz / l;
    if (fast < 1.5 || (vel.x * x + vel.z * z) / fast < -0.35) { vel.x = damp(vel.x, x * top, rate, dt); vel.z = damp(vel.z, z * top, rate, dt); return; }
    const k = 1 - Math.exp(-turn * dt), dx = vel.x / fast + (x - vel.x / fast) * k, dz = vel.z / fast + (z - vel.z / fast) * k, n = Math.hypot(dx, dz) || 1;
    // What a dash or a slide has left over runs out slowly.
    const now = damp(fast, top, fast > top ? loss : rate, dt);
    vel.x = (dx / n) * now; vel.z = (dz / n) * now;
  }

  /** Walls are ground too, for a moment and with enough of a run-up. */
  private onWall(dt: number, c: Controls, wx: number, wz: number, moving: boolean, run: number) {
    const { vel, wall } = this, into = -(wx * wall.x + wz * wall.z), was = this.climbing;
    if (this.grounded) this.cling = 0;
    const holds = wall.ago < 0.07 && c.boost && moving && !c.down && !this.diving && !this.lunge && !this.dashing && !this.flying && this.cling < CLING && into > -0.2;
    this.climbing = holds && into > 0.72;
    this.treads = holds && (this.climbing || (!this.grounded && Math.hypot(vel.x, vel.z) > run * 0.9));
    this.tread = this.climbing ? 15 : 0;
    // Over the edge, and on.
    if (was && !this.climbing && !this.grounded && wall.ago < 0.3) { vel.y = Math.min(vel.y, 9); vel.x = wx * run * 1.2; vel.z = wz * run * 1.2; }
    this.tip = damp(this.tip, this.treads && !this.climbing ? -(wall.x * Math.cos(this.heading) - wall.z * Math.sin(this.heading)) * 30 : 0, 12, dt);
    if (!this.treads) return;
    this.cling += dt;
    if (this.climbing) { this.grounded = false; vel.y = damp(vel.y, 20 * (1 - (this.cling / CLING) ** 3), 14, dt); } else vel.y = damp(vel.y, 2.4 - this.cling * 4, 10, dt);
  }

  /** Small and fast means that one frame can be longer than a house is thick. So it goes in short steps. */
  private travel(dt: number, world: World, fast: number) {
    const { pos, vel, wall } = this, n = Math.max(1, Math.ceil((vel.length() * dt) / 0.4)), h = dt / n;
    wall.ago += dt;
    for (let i = 0; i < n; i++) {
      this.was.copy(pos);
      pos.addScaledVector(vel, h);
      const gx = pos.x, gz = pos.z;
      if (world.collide(pos, WIDE, true)) {
        const nx = pos.x - gx, nz = pos.z - gz, l = Math.hypot(nx, nz);
        if (l > 1e-5) {
          Object.assign(wall, { x: nx / l, z: nz / l, ago: 0 });
          // It slides along, and loses only what went into the wall.
          const lost = vel.x * wall.x + vel.z * wall.z;
          if (lost < 0) { vel.x -= wall.x * lost; vel.z -= wall.z * lost; }
          if (this.flying && lost < -this.tuning.speed * 0.8) vel.y = Math.max(vel.y, 13);
        }
      }
      const ground = world.floor(pos.x, pos.z, this.was.y, true), slope = ground - world.floor(this.was.x, this.was.z, this.was.y, true);
      if (pos.y <= ground || (this.grounded && vel.y <= 0 && pos.y - ground < Math.max(0.32, -slope + 0.2))) {
        if (!this.grounded && vel.y < -7) this.touch(clamp(-vel.y / 46, 0.15, 1), fast);
        pos.y = ground; vel.y = Math.max(0, vel.y); if (vel.y < 0.01) this.grounded = true;
      } else this.grounded = false;
    }
  }

  /** It does not stop for a landing. The knees take it, and it runs on. */
  protected override touch(force: number, fast: number) {
    this.crouch.v += force * 17;
    this.events.push({ kind: 'land', force });
    if (force > 0.85 && !this.diving && !this.lunge && fast < this.tuning.speed * 0.4) this.actor.unit.act(stunts.touchdown, null);
  }

  protected override trace(dt: number, s: PlayerState, before: number, aim: THREE.Vector3) {
    this.flying = this.boosting && !this.grounded;
    this.lifting = !this.grounded && !this.flying && this.vel.y > 9;
    super.trace(dt, s, before, aim);
  }

  protected override animate(dt: number, yaw: number, aim: THREE.Vector3) {
    super.animate(dt, yaw, aim);
    const { actor, vel, skate, soar, air, lifting, flying } = this, { joints, attitude } = actor.pose, mix = (name: string, to: number, k: number) => { joints[name] = joints[name]! + (to - joints[name]!) * k; };
    // Arms and blade trail behind it as soon as it is in a hurry.
    const hurry = Math.max(skate, this.treads ? 0.7 : 0) * (1 - this.skid) * (1 - air);
    for (const s of ['L', 'R']) {
      mix(`${s}.shoulderPitch`, 58, hurry); mix(`${s}.shoulderRoll`, 20, hurry); mix(`${s}.elbow`, -16, hurry); mix(`${s}.weaponPitch`, 86, Math.max(hurry, soar));
      mix(`${s}.shoulderPitch`, 14, soar); mix(`${s}.shoulderRoll`, 20, soar); mix(`${s}.elbow`, -10, soar);
    }
    // Lying in the air, its middle stays where it was when it stood.
    actor.raise = damp(actor.raise, soar * this.size.y * 0.4, 12, dt);

    /* ---- wings: with nothing to do it spreads them a little, because it can ---- */
    this.calm = damp(this.calm, this.grounded && vel.length() < 1 && !this.rooted ? 1 : 0, this.grounded && vel.length() < 1 ? 1.2 : 14, dt);
    const t = this.stage.time, quick = this.rush, beat = lifting ? Math.sin(t * 17) : flying && vel.y > 6 ? Math.sin(t * 11) * 0.6 : 0;
    const [fan, sweep] = this.dashing > 0 ? [26, 78] : this.grounded || this.treads ? (this.boosting ? [40, 64] : [12 + 46 * this.calm, 36 - 12 * this.calm]) : flying ? [96 - quick * 14, 30 + quick * 22] : lifting ? [104, 14] : vel.y > 2 ? [92, 22] : [84, 8];
    joints.wingFan = clamp(this.fan.to(fan + beat * 9, dt), -8, 126);
    joints.wingYaw = clamp(this.sweep.to(sweep - beat * 20, dt), -45, 84);

    /* ---- cloth: it hangs down, and the wind has other plans ---- */
    const ahead = vel.x * Math.sin(yaw) + vel.z * Math.cos(yaw), K = 0.062, wind = clamp(Math.atan2(K * ahead, 1 + K * vel.y) * DEG, -70, 150), flutter = Math.sin(t * 13) * Math.min(7, vel.length() * 0.18);
    const hang = this.drag.to(clamp(wind - (attitude?.[0] ?? 0), -60, 104), dt) + flutter;
    joints.cape = joints.train = -clamp(hang, -6, 100);
    for (let i = 1; i < 7; i++) joints[`rag${i}`] = -clamp(hang + Math.sin(t * 9 + i * 1.7) * Math.min(9, vel.length() * 0.3), -6, 100);
    joints.cloth = joints.clothB = clamp(hang, -70, 12);
    joints.veilL = joints.veilR = clamp(hang, -50, 60);
  }
}
