import * as THREE from 'three';
import type { Pilot } from './pilot.ts';
import type { View } from './view.ts';
import type { World } from './world.ts';

const damp = (a: number, b: number, rate: number, dt: number) => b + (a - b) * Math.exp(-rate * dt);
const UP = new THREE.Vector3(0, 1, 0);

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
  private clock = 0;

  constructor(private view: View) {}

  turn(yaw: number, pitch: number) {
    this.yaw += yaw;
    this.pitch = Math.min(1.05, Math.max(-1.1, this.pitch + pitch));
  }

  /** 0..1. Adds up, and shakes with the square of it, so small hits stay small. */
  shake(amount: number) { this.trauma = Math.min(1, this.trauma + amount); }

  /** Goes along with a blow: tips the horizon to one side, and lets the picture jump. */
  swing(tilt: number, kick: number) { this.tilt = tilt * 0.03; this.kick = Math.min(2.5, this.kick + kick); }

  /** Jump to the player instead of gliding there. */
  snap(p: Pilot) { this.pivot.copy(p.pos); this.lead.set(0, 0, 0); this.reach = p.camera.distance; this.trauma = this.widen = this.kick = this.tilt = 0; }

  follow(p: Pilot, dt: number, world: World) {
    const { camera } = this.view, { height, distance, side } = p.camera, c = Math.cos(this.pitch);
    this.clock += dt;
    this.dir.set(Math.sin(this.yaw) * c, -Math.sin(this.pitch), Math.cos(this.yaw) * c);
    // The camera falls behind a little when the player speeds up.
    this.lead.lerp(p.vel, 1 - Math.exp(-5 * dt));
    this.pivot.copy(p.pos).addScaledVector(this.lead, -0.045);
    const right = new THREE.Vector3(-Math.cos(this.yaw), 0, Math.sin(this.yaw)), from = this.pivot.clone().setY(this.pivot.y + height).addScaledVector(right, side);

    // Nothing solid between the camera and the player.
    const back = this.dir.clone().negate(), free = world.cast(from, back, distance + 1.5) - 1.2;
    this.reach = free < this.reach ? Math.max(3, free) : damp(this.reach, Math.min(distance, Math.max(3, free)), 4, dt);
    this.eye.copy(from).addScaledVector(back, this.reach);
    this.eye.y = Math.max(this.eye.y, world.height(this.eye.x, this.eye.z) + 1.2);

    this.trauma = Math.max(0, this.trauma - dt * 1.5);
    const k = this.trauma ** 2, t = this.clock * 31, wobble = (n: number) => Math.sin(t * (1 + n * 0.37) + n * 4) * Math.sin(t * 0.71 + n * 2.3);
    camera.position.copy(this.eye).add(new THREE.Vector3(wobble(1), wobble(2), wobble(3)).multiplyScalar(k * p.scale * 0.16));
    camera.up.copy(UP).applyAxisAngle(this.dir, wobble(4) * k * 0.06 + this.tilt);
    camera.lookAt(this.look.copy(camera.position).add(this.dir));
    this.widen = damp(this.widen, p.boosting ? 1 : 0, 5, dt);
    this.kick = damp(this.kick, 0, 7, dt); this.tilt = damp(this.tilt, 0, 8, dt);
    camera.fov = 56 + this.widen * 9 + this.kick * 5;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }
  private look = new THREE.Vector3();

  /** Circles a point, for the hangar and after a defeat. */
  orbit(center: THREE.Vector3, distance: number, angle: number, height: number, world: World, shift = 0) {
    const { camera } = this.view;
    camera.position.set(center.x + Math.sin(angle) * distance, center.y + height, center.z + Math.cos(angle) * distance);
    camera.position.y = Math.max(camera.position.y, world.height(camera.position.x, camera.position.z) + 1.5);
    camera.up.copy(UP);
    camera.fov = 40;
    camera.lookAt(center);
    // Slides the picture sideways, to leave room for a panel.
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[8]! += shift;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();
  }
}
