import * as THREE from 'three';
import { clamp } from './pilot.ts';
import type { Game } from './game.ts';
import { across } from './ray.ts';
import { onFoot } from './hull.ts';

const WARN = new THREE.Vector3(1, 0.36, 0.12), DULL = WARN.clone().multiplyScalar(0.55);
/** Posts around the field, and how tall they are. */
const POSTS = 96, TALL = 6;
const a = new THREE.Vector3(), b = new THREE.Vector3(), tint = new THREE.Vector3();

/**
 * Where the field ends. A fence of light runs all the way around it, over the stripes on the ground, and can be seen from
 * far away. Whoever comes close sees a wall go up in front of them.
 */
export class Edge {
  /** Metres between the own machine and the end. */
  gap = Infinity;
  /** Close enough to say something about it. */
  near = false;
  private bump = 0;

  constructor(private g: Game) {}

  update(dt: number) {
    const { g } = this, { pilot, world, view: { sprites, camera } } = g, { radius } = world.layout, { pos, vel } = pilot, d = Math.hypot(pos.x, pos.z) || 1, foot = onFoot(pilot.craft), out = (vel.x * pos.x + vel.z * pos.z) / d;
    this.gap = Math.max(0, radius - d);
    this.near = g.out && (this.gap < (foot ? 9 : 24) || (this.gap < (foot ? 34 : 75) && out > 2));
    this.bump -= dt;

    const at = (i: number, up: number, to: THREE.Vector3) => { const t = (i / POSTS) * Math.PI * 2, x = Math.sin(t) * radius, z = Math.cos(t) * radius; return to.set(x, Math.max(-0.8, world.height(x, z)) + up, z); };
    for (let i = 0; i < POSTS; i++) {
      at(i, -0.5, a);
      const far = a.distanceTo(camera.position);
      if (far > 330) continue;
      sprites.draw('beam', a, 0.32, WARN, 0.1, { x: 0, y: TALL + 0.5, z: 0 });
      sprites.draw('glow', at(i, TALL, a), 1.5, WARN, 0.2);
      for (const up of [2.2, TALL - 0.6]) { at(i, up, a); at(i + 1, up, b); sprites.draw('beam', a, 0.16, DULL, 0.1, b.sub(a)); }
    }

    // The wall is only as wide as somebody needs to see that it is one.
    const show = clamp(1 - this.gap / (foot ? 42 : 100), 0, 1);
    if (!show || !g.out) return;
    const here = Math.atan2(pos.x, pos.z), step = foot ? 3 : 7, wide = foot ? 14 : 13, high = foot ? 22 : 70, floor = world.height(Math.sin(here) * radius, Math.cos(here) * radius);
    for (let i = -wide; i <= wide; i++) {
      const t = here + (i * step) / radius, k = show * (1 - Math.abs(i) / (wide + 1));
      a.set(Math.sin(t) * radius, floor - 1, Math.cos(t) * radius);
      tint.copy(WARN).multiplyScalar(0.15 + 0.55 * k);
      sprites.draw('beam', a, foot ? 0.14 : 0.4, tint, 0.35, { x: 0, y: high * (0.4 + 0.6 * k), z: 0 });
      if (i === wide) continue;
      const n = t + step / radius;
      for (let up = 0; up < 6; up++) { const y = floor + ((up + 0.5) / 6) * high * (0.4 + 0.6 * k); a.set(Math.sin(t) * radius, y, Math.cos(t) * radius); b.set(Math.sin(n) * radius, y, Math.cos(n) * radius); sprites.draw('beam', a, foot ? 0.1 : 0.3, tint, 0.45, b.sub(a)); }
    }
    if (this.gap > 0.4 || out < 1.5 || this.bump > 0) return;
    this.bump = 0.5;
    a.set(-pos.x / d, 0, -pos.z / d); pilot.center(b).addScaledVector(a, -pilot.scale * 0.4);
    sprites.emit('pulse', b, { size: pilot.scale * 0.5, grow: 3, color: WARN, life: 0.4, ...across(a) });
    g.sound.play('zap', null, 1.4);
  }
}
