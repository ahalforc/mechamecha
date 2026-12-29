import * as THREE from 'three';
import type { Arena } from './arena.ts';
import type { Beast, Prey } from './beast.ts';

/** What the brains have in common. */

export const damp = (a: number, b: number, rate: number, dt: number) => b + (a - b) * Math.exp(-rate * dt);
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const flat = (a: THREE.Vector3, b: THREE.Vector3) => Math.hypot(a.x - b.x, a.z - b.z);
/** Air between the ground and the lowest point of a machine. */
export const altitude = (g: Arena, p: Prey) => p.pos.y + p.keel - g.world.height(p.pos.x, p.pos.z);
export const toPrey = (f: Beast) => { const p = f.prey.pos, d = flat(p, f.pos) || 1; return { d, x: (p.x - f.pos.x) / d, z: (p.z - f.pos.z) / d }; };
/** Does any part of a machine come within `r` of a point? */
export const touches = (p: Prey, at: THREE.Vector3, r: number) => p.alive && p.balls.some((b) => b.p.distanceTo(at) < b.r + r);

const { sin, cos, random } = Math;

/** They keep to the field where they have landed. Whoever leaves it is left alone. */
export function fence(f: Beast, g: Arena) { const m = Math.hypot(f.pos.x, f.pos.z), most = g.world.layout.radius; if (m > most) { f.pos.x *= most / m; f.pos.z *= most / m; } }

/** Walks over the land. Small ones go around what is in the way, big ones through it. Returns the speed it really has. */
export function walk(f: Beast, dt: number, g: Arena, dx: number, dz: number, speed: number, grip = 5) {
  // Whoever is after somebody and has a house in front of them takes the street around it.
  if (!f.kind.boss && f.skirting <= 0 && speed > 0) {
    const { x, z } = toPrey(f), much = Math.hypot(dx, dz), way = dx * x + dz * z > much * 0.3 ? g.paths.toward(f.pos, f.prey, g.time) : null;
    if (way) { dx = way[0] * much; dz = way[1] * much; }
  }
  if (f.skirting > 0) { const a = f.skirt * 1.1, x = dx * cos(a) + dz * sin(a); dz = dz * cos(a) - dx * sin(a); dx = x; }
  f.vel.x = damp(f.vel.x, dx * speed, grip, dt);
  f.vel.z = damp(f.vel.z, dz * speed, grip, dt);
  f.pos.x += f.vel.x * dt;
  f.pos.z += f.vel.z * dt;
  if (f.kind.boss) {
    g.world.trample(f.pos, f.kind.radius * 0.55, true);
    fence(f, g);
  } else {
    if (g.world.collide(f.pos, f.kind.radius) && f.skirting <= 0) { f.skirt = random() < 0.5 ? 1 : -1; f.skirting = 0.7; }
    fence(f, g);
  }
  if (f.kind.mass >= 10 && !f.kind.boss) g.world.trample(f.pos, f.kind.radius * 0.7);
  f.pos.y = g.world.height(f.pos.x, f.pos.z);
  return Math.hypot(f.vel.x, f.vel.z);
}

/** Digs itself out of the ground. */
export function emerge(f: Beast, g: Arena, depth: number, time: number) {
  const h = g.world.height(f.pos.x, f.pos.z), k = Math.min(1, f.t / time);
  f.pos.y = h - depth * (1 - k) ** 2;
  if (k >= 1) { f.pos.y = h; f.go('chase'); }
  return k;
}

/** Orbs that hang in the air for a moment and then come. */
export function volley(f: Beast, g: Arena, from: THREE.Vector3, up: THREE.Vector3, speed: number, damage: number, prey = f.prey) {
  g.muzzle(from, up.clone().normalize(), 1.2, f.glow);
  g.fire(prey, { look: 'orb', p: from, v: up.multiplyScalar(speed), damage, splash: 2.4, size: 0.75, color: f.glow, life: 5.5, turn: 1.15, top: speed * 1.5, r: 0.5 });
  g.sound('zap', from, 1);
}

/** The foot comes down, and everybody nearby feels it. */
export function footfall(f: Beast, g: Arena, size: number) {
  g.puff(f.pos, size * 1.6, 3 + Math.round(size * 2)); g.sound('step', f.pos, size); g.shake(f.pos, 0.05 + size * 0.09, 30 + size * 45);
}

/** Runs the walk cycle on. True whenever a foot comes down. */
export function step(f: Beast, by: number) { const before = f.gait; f.gait += by; return Math.floor(before / Math.PI) !== Math.floor(f.gait / Math.PI); }
export const ahead = (f: Beast, d: number, target = new THREE.Vector3()) => target.set(f.pos.x + sin(f.yaw) * d, f.pos.y, f.pos.z + cos(f.yaw) * d);

const gapTo = new THREE.Vector3();
/** The end of a beam follows its prey, but not as fast as somebody who keeps moving. */
export function chase(f: Beast, dt: number, speed: number) {
  const gap = f.prey.center(gapTo).sub(f.spot), l = gap.length();
  f.spot.addScaledVector(gap, Math.min(1, (speed * dt) / Math.max(l, 1e-3)));
}
/** What a beam does to the town. Whether it burns a player is for their own page to say. */
export function scorchAt(f: Beast, g: Arena, mouth: THREE.Vector3) {
  const dir = f.spot.clone().sub(mouth).normalize(), far = g.world.cast(mouth, dir, 280);
  if (far < 279) g.world.blast(mouth.addScaledVector(dir, far), 4, 160);
}
/** Lets small ones out all around. */
export function hatch(f: Beast, g: Arena, n: number, far: number) {
  for (let i = 0; i < n; i++) { const a = random() * 6.28, at = new THREE.Vector3(f.pos.x + sin(a) * far, 0, f.pos.z + cos(a) * far); at.y = g.world.height(at.x, at.z) - 3; g.spawn('skitter', at); }
}
