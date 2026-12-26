import * as THREE from 'three';

export interface Ball { p: THREE.Vector3; r: number; weak?: boolean }

/** Where a moving point first touches a ball, as 0..1 of its way from `a` to `b`. Null if it passes by. */
export function sweep(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, r: number): number | null {
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, fx = a.x - c.x, fy = a.y - c.y, fz = a.z - c.z;
  const A = dx * dx + dy * dy + dz * dz, B = fx * dx + fy * dy + fz * dz, C = fx * fx + fy * fy + fz * fz - r * r;
  if (C <= 0) return 0;
  if (A < 1e-9 || B >= 0) return null;
  const D = B * B - A * C;
  if (D < 0) return null;
  const t = (-B - Math.sqrt(D)) / A;
  return t <= 1 ? t : null;
}

/** The first of a group of balls on the way. A weak spot wins over the armour it is set in. */
export function sweepAll(a: THREE.Vector3, b: THREE.Vector3, balls: readonly Ball[], r = 0): { t: number; ball: Ball } | null {
  let best: { t: number; ball: Ball } | null = null;
  const lead = 1.5 / Math.max(1e-3, a.distanceTo(b));
  for (const ball of balls) {
    const t = sweep(a, b, ball.p, ball.r + r);
    if (t !== null && (!best || t - (ball.weak ? lead : 0) < best.t - (best.ball.weak ? lead : 0))) best = { t, ball };
  }
  return best;
}

/** Turns a direction toward another one by at most `angle` radians. Both are unit vectors. */
export function steer(dir: THREE.Vector3, to: THREE.Vector3, angle: number) {
  const between = dir.angleTo(to);
  if (between <= angle || between < 1e-4) return dir.copy(to);
  const axis = new THREE.Vector3().crossVectors(dir, to);
  if (axis.lengthSq() < 1e-8) axis.set(0, 1, 0);
  return dir.applyAxisAngle(axis.normalize(), angle).normalize();
}

/** Velocity that throws something from `a` to `b` in `time` seconds under `gravity`. */
export const lob = (a: THREE.Vector3, b: THREE.Vector3, time: number, gravity: number) =>
  new THREE.Vector3((b.x - a.x) / time, (b.y - a.y) / time + (gravity * time) / 2, (b.z - a.z) / time);
