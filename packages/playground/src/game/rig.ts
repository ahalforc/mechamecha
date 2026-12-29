import * as THREE from 'three';
import { onFoot } from './hull.ts';
import type { Pilot } from './pilot.ts';
import type { Hop } from './sphere.ts';
import type { View } from './view.ts';
import type { World } from './world.ts';

const damp = (a: number, b: number, rate: number, dt: number) => b + (a - b) * Math.exp(-rate * dt);
const UP = new THREE.Vector3(0, 1, 0);
/** From high up the land is so far away that the depth of the picture has to be spent on it, and not on what is right in front of the lens. */
const clear = (y: number, distance: number) => 0.1 + Math.min(1.4, distance * 0.22) * Math.min(1, Math.max(0, (y - 90) / 300));

/** The camera that hangs behind the player. Pitch is positive when it looks down. */
export class Rig {
  yaw = 0;
  pitch = 0.08;
  readonly dir = new THREE.Vector3(0, 0, 1);
  readonly eye = new THREE.Vector3();
  private pivot = new THREE.Vector3();
  private reach = 10;
  private trauma = 0;
  private widen = 0;
  /** Kick of the picture and tilt of the horizon. Both come and go in a blink. */
  private kick = 0;
  private tilt = 0;
  private lead = new THREE.Vector3();
  /** Knocks from blows and landings, on a spring, and the slow lean into a curve. */
  private knock = new THREE.Vector3();
  private drift = new THREE.Vector3();
  private bank = 0;
  private was = 0;
  /** Leans in while a blow is on its way. */
  private focus = 0;
  private clock = 0;
  /** How big the player is, compared to a mech. A knock that rocks the one would throw the other out of the picture. */
  private size = 1;

  constructor(private view: View) {}

  turn(yaw: number, pitch: number) {
    this.yaw += yaw;
    this.pitch = Math.min(1.05, Math.max(-1.1, this.pitch + pitch));
  }

  /** 0..1. Adds up, and shakes with the square of it, so small hits stay small. */
  shake(amount: number) { this.trauma = Math.min(1, this.trauma + amount); }

  /** Goes along with a blow: tips the horizon to one side, and lets the picture jump. */
  swing(tilt: number, kick: number) { this.tilt = tilt * 0.03; this.kick = Math.min(2.5, this.kick + kick); }

  /** Knocks the camera, in metres per second. It swings back by itself. */
  push(v: THREE.Vector3) { this.drift.addScaledVector(v, this.size).clampLength(0, 26 * this.size); }

  /** Holds its breath for a blow. */
  brace(amount: number) { this.focus = Math.max(this.focus, amount); }

  /** Opens the picture further, 0..1, for speeds that no engine gives. */
  stretch = 0;
  private strain = 0;
  /** Goes along to another map. */
  hop(h: Hop) {
    h.point(this.pivot); for (const v of [this.lead, this.knock, this.drift]) h.along(v);
    this.yaw += h.turn; this.was += h.turn;
  }

  /** Jump to the player instead of gliding there. */
  snap(p: Pilot) { this.size = Math.min(1, p.scale / 5); this.pivot.copy(p.pos); this.lead.set(0, 0, 0); this.reach = p.camera.distance; this.trauma = this.widen = this.kick = this.tilt = this.bank = this.focus = 0; this.knock.set(0, 0, 0); this.drift.set(0, 0, 0); this.was = this.yaw; }

  follow(p: Pilot, dt: number, world: World) {
    const { camera } = this.view, { height, distance, side, widen = 9, lag = 0.045 } = p.camera, c = Math.cos(this.pitch);
    this.clock += dt;
    this.dir.set(Math.sin(this.yaw) * c, -Math.sin(this.pitch), Math.cos(this.yaw) * c);
    // The camera falls behind a little when the player speeds up.
    this.lead.lerp(this.look.copy(p.vel).clampLength(0, 70), 1 - Math.exp(-5 * dt));
    this.pivot.copy(p.pos).addScaledVector(this.lead, -lag);
    const right = new THREE.Vector3(-Math.cos(this.yaw), 0, Math.sin(this.yaw)), from = this.pivot.clone().setY(this.pivot.y + height).addScaledVector(right, side * Math.min(1, camera.aspect / 1.2));

    // Nothing solid between the camera and the player.
    const small = distance < 9, room = small ? 0.3 : 1.2, near = small ? 0.9 : 3, back = this.dir.clone().negate(), free = world.cast(from, back, distance + room * 1.25, small ? 0.3 : 1.5) - room;
    this.reach = free < this.reach ? Math.max(near, Math.min(free, damp(this.reach, distance, 8, dt))) : damp(this.reach, Math.min(distance, Math.max(near, free)), small ? 7 : 4, dt);
    this.eye.copy(from).addScaledVector(back, this.reach);
    this.eye.y = Math.max(this.eye.y, world.height(this.eye.x, this.eye.z) + room);

    this.trauma = Math.max(0, this.trauma - dt * 1.5);
    // Swings back past the middle once, which is what makes a knock feel like one.
    for (let left = dt; left > 1e-6; left -= 1 / 120) { const h = Math.min(left, 1 / 120); this.drift.addScaledVector(this.knock, -190 * h).multiplyScalar(Math.exp(-15 * h)); this.knock.addScaledVector(this.drift, h); }
    if (dt > 0 && onFoot(p.craft)) {
      const across = -(p.vel.x * right.x + p.vel.z * right.z), turn = (this.yaw - this.was) / dt;
      this.bank = damp(this.bank, Math.max(-0.075, Math.min(0.075, -across * 0.0014 - turn * Math.min(30, Math.hypot(p.vel.x, p.vel.z)) * 0.0011)), 5, dt);
    } else this.bank = damp(this.bank, 0, 5, dt);
    this.was = this.yaw;
    this.focus = damp(this.focus, 0, 6, dt);
    const k = this.trauma ** 2, t = this.clock * 31, wobble = (n: number) => Math.sin(t * (1 + n * 0.37) + n * 4) * Math.sin(t * 0.71 + n * 2.3);
    camera.position.copy(this.eye).add(this.knock).add(new THREE.Vector3(wobble(1), wobble(2), wobble(3)).multiplyScalar(k * p.scale * 0.16));
    camera.up.copy(UP).applyAxisAngle(this.dir, wobble(4) * k * 0.06 + this.tilt + this.bank);
    camera.lookAt(this.look.copy(camera.position).add(this.dir));
    this.widen = damp(this.widen, p.boosting ? 1 : 0, 5, dt);
    this.kick = damp(this.kick, 0, 7, dt); this.tilt = damp(this.tilt, 0, 8, dt);
    this.strain = damp(this.strain, this.stretch, 2.5, dt);
    camera.fov = 56 + this.widen * widen + this.kick * 5 - this.focus * 3 + this.strain * 34;
    camera.near = clear(camera.position.y, distance);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }
  private look = new THREE.Vector3();

  /** Circles a point, for the hangar and after a defeat. */
  orbit(center: THREE.Vector3, distance: number, angle: number, height: number, world: World, lift = 0) {
    const { camera } = this.view;
    camera.position.set(center.x + Math.sin(angle) * distance, center.y + height, center.z + Math.cos(angle) * distance);
    camera.position.y = Math.max(camera.position.y, world.height(camera.position.x, camera.position.z) + Math.min(1.5, distance * 0.12));
    camera.up.copy(UP);
    camera.fov = 40; camera.near = clear(camera.position.y, distance);
    camera.lookAt(center);
    // Slides the picture up, to leave room for the panels on a phone that is held upright.
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[9]! -= lift;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();
  }
}
