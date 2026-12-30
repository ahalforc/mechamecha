import * as THREE from 'three';
import type { Blueprint } from '#engine';
import type { Unit } from '../engine/assembly/unit.ts';
import { MechPilot, Spring, clamp, damp, weigh, type Controls, type Gait } from './pilot.ts';
import type { Hop } from './sphere.ts';
import type { View } from './view.ts';
import type { World } from './world.ts';

/** Energy per second to march on boosters and to lift all of it off the ground, and what a charge takes at once. */
const BURN = { boost: 9, lift: 7, charge: 14 };
const GRAVITY = 34;
/** Height above the ground at which its lift engines give out. */
const CEILING = 74;
/** Radians per second that it turns at, and how much of that is left in the middle of a blow and of a charge. */
const TURN = { light: 1.45, heavy: 0.9, blow: 0.4, charge: 0.45 };
/** Seconds that a charge lasts, and how fast it is compared to a walk. */
const CHARGE = { time: 0.85, fast: 3.6 };
/** Compared to a walk: a march on boosters, a step to the side, a step back. */
const FAST = { boost: 1.75, side: 0.78, back: 0.58 };
/** What it does to a house in its way, per second. */
const PLOUGH = 2600;
/** Long slow steps, and a body that takes a while to lean and longer to stop. */
const GAIT: Gait = { pace: 0.62, cadence: 1.1, stride: 0.92, prone: 12, climb: 0, spring: [34, 9.5, 30, 8.5] };

const wrap = (a: number) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

/**
 * A fortress on two legs, three times as tall as a mech. Everything about it is late:
 *
 *   turning   the body comes around to where the camera looks, in its own time. Guns and blows go where the body points
 *   Shift     a charge straight ahead. Held, boosters push it into a march. It dodges nothing
 *   Space     lift engines, slow and loud
 *   houses    are no reason to walk around them. What is small ends up under a foot
 */
export class DreadmechPilot extends MechPilot {
  override get ceiling() { return CEILING; }
  override readonly scale = 14;
  protected override crouch = new Spring(62, 10.5);
  /** Radians per second that it is turning at. */
  private swing = 0;
  private prior = 0;
  override hop(h: Hop) { super.hop(h); this.prior += h.turn; }

  constructor(view: View, bp: Blueprint, prepare: (unit: Unit) => void, rows: number) {
    super(view, bp, prepare, rows, 'dreadmech', GAIT);
    const h = clamp(this.size.y, 24, 40);
    Object.assign(this.camera, { height: h * 0.98, distance: h * 1.5, side: clamp(this.size.x * 0.46, 8, 14), widen: 6, lag: 0.07 });
    this.actor.pose.ease = 8;
  }

  /** On its way through whatever is in front of it. */
  get charging() { return this.dashing > 0; }

  override move(dt: number, c: Controls, world: World, aim: THREE.Vector3) {
    const { pos, vel, actor, tuning } = this, fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), hx = Math.sin(this.heading), hz = Math.cos(this.heading);
    let wx = fx * c.z - fz * c.x, wz = fz * c.z + fx * c.x;
    const l = Math.hypot(wx, wz), moving = l > 0.05;
    if (l > 1) { wx /= l; wz /= l; }

    if (c.dash && !this.charging && !this.diving && this.energy > BURN.charge) {
      this.dashing = CHARGE.time; this.lunge = 0; this.dashes++;
      if (this.overdrive <= 0) this.energy = Math.max(0, this.energy - BURN.charge);
      this.events.push({ kind: 'dash', force: 1.6 });
    }
    this.dashing = Math.max(0, this.dashing - dt);
    this.boosting = c.boost && !this.diving && !this.charging && moving && this.spend(BURN.boost, dt);
    if (this.lunge > 0 && (this.lunge -= dt) <= 0) { this.lunge = 0; vel.x *= this.stop; vel.z *= this.stop; }
    this.hang = Math.max(0, this.hang - dt);

    const haste = this.overdrive > 0 ? 1.3 : 1, along = moving ? (wx * hx + wz * hz) / Math.min(1, l) : 1;
    // It walks forward best. To the side and back it shuffles.
    const way = along > 0 ? FAST.side + (1 - FAST.side) * along : FAST.side + (FAST.side - FAST.back) * along, top = tuning.speed * haste * way * (this.boosting ? FAST.boost : 1) * (1 - this.rooted * 0.7), heft = weigh(1.25, 0.8, tuning.heft);
    if (this.charging) {
      const fast = tuning.speed * haste * CHARGE.fast;
      vel.x = damp(vel.x, hx * fast, 4.5, dt); vel.z = damp(vel.z, hz * fast, 4.5, dt);
    } else if (!this.lunge && !this.diving) {
      const rate = (this.grounded ? (moving ? 2.4 : 3.2) : 0.9) * heft;
      vel.x = damp(vel.x, wx * top, rate, dt); vel.z = damp(vel.z, wz * top, rate, dt);
    }

    let lifting = false;
    if (c.up && this.grounded && !this.rooted) {
      vel.y = weigh(12, 9.5, tuning.heft); this.grounded = false; this.crouch.v -= 3;
      this.events.push({ kind: 'jump', force: 1.5 });
    } else if (c.up && !this.grounded && !this.diving && (lifting = this.spend(BURN.lift, dt))) {
      const most = weigh(15.5, 12, tuning.heft) * clamp((world.height(pos.x, pos.z) + CEILING - pos.y) / 12, 0, 1);
      vel.y = vel.y < most ? Math.min(most, vel.y + (GRAVITY * world.pull + 17) * dt) : damp(vel.y, most, 4, dt);
    }
    if (c.down && !this.grounded) vel.y -= 46 * dt;
    vel.y = Math.max(-78, vel.y - GRAVITY * world.pull * dt * (this.diving ? 0 : this.hang > 0 && vel.y < 4 ? 0.35 : 1));
    if (c.up && this.spent && vel.y < -12) vel.y = damp(vel.y, -12, 4, dt);

    pos.addScaledVector(vel, dt);
    this.plough(dt, world);
    const ground = world.height(pos.x, pos.z);
    if (pos.y <= ground || (this.grounded && vel.y <= 0 && pos.y - ground < 2.5)) {
      if (!this.grounded && vel.y < -7) this.touch(clamp(-vel.y / 34, 0.3, 1));
      pos.y = ground; vel.y = 0; this.grounded = true;
    } else this.grounded = false;

    if (!this.boosting && !lifting && !this.charging) this.regain(tuning.recharge * (this.grounded ? 1.4 : 1), dt);
    this.throttle = damp(this.throttle, this.charging || this.diving ? 1.4 : this.boosting || lifting ? 1.2 : moving ? 0.45 : 0.22, 6, dt);

    this.turn(dt, c.yaw, haste);
    actor.yaw = this.heading;
    this.animate(dt, this.heading, aim);
  }

  /** The bow comes around. It gets going slowly, and in the middle of something else it hardly does at all. */
  private turn(dt: number, yaw: number, haste: number) {
    const most = weigh(TURN.light, TURN.heavy, this.tuning.heft) * haste * (this.charging ? TURN.charge : this.rooted ? TURN.blow : 1);
    this.swing = damp(this.swing, clamp(wrap(yaw - this.heading) * 3.4, -most, most), 6, dt);
    this.heading += this.swing * dt;
    // On the spot it has to step around.
    this.tread = this.grounded ? Math.abs(this.swing) * 4 : 0;
  }

  /** Walks through houses. That takes a moment, and then there is no house. */
  private plough(dt: number, world: World) {
    const { pos, vel, size } = this, fast = Math.hypot(vel.x, vel.z), at = new THREE.Vector3();
    if (fast < 0.5) return;
    for (const up of [1.5, 0.3, 0.6]) {
      const o = world.solidAt(at.set(pos.x + (vel.x / fast) * 2.5, pos.y + (up > 1 ? up : size.y * up), pos.z + (vel.z / fast) * 2.5), size.x * 0.24);
      if (!o) continue;
      world.damage(o, PLOUGH * (this.charging ? 4 : 1) * dt, at.addScaledVector(vel, -0.5));
      const drag = Math.exp(-(this.charging ? 0.6 : 2.2) * dt); vel.x *= drag; vel.z *= drag;
    }
  }

  protected override touch(force: number) { this.crouch.v += force * 9; this.events.push({ kind: 'land', force }); }
  /** It does not roll out of the way of anything. */
  protected override stunt() {}

  protected override animate(dt: number, yaw: number, aim: THREE.Vector3) {
    // On the page of somebody else only its heading is known.
    if (dt > 0) { const turned = wrap(yaw - this.prior) / dt; this.prior = yaw; if (this.grounded) this.tread = Math.max(this.tread * 0.9, Math.min(5, Math.abs(turned) * 4)); else this.tread = 0; }
    super.animate(dt, yaw, aim);
  }
}
