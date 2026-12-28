import * as THREE from 'three';
import { FIRE, scatter } from './effects.ts';
import type { Game } from './game.ts';
import type { Ball } from './hull.ts';
import type { Extra } from './shots.ts';

const to = new THREE.Vector3();

/** Two directions square to a line of flight. */
export const across = (dir: THREE.Vector3) => { const axis = new THREE.Vector3(dir.z, 0, -dir.x).normalize(); return { axis, side: new THREE.Vector3().crossVectors(dir, axis) }; };

/** A crooked line of light. */
export function lightning(g: Game, from: THREE.Vector3, end: THREE.Vector3, color: THREE.Vector3, life: number, wide = 0.2) {
  const { sprites } = g.view, n = Math.min(9, Math.max(2, Math.round(from.distanceTo(end) / 4)));
  let last = from.clone();
  for (let i = 1; i <= n; i++) {
    const at = from.clone().lerp(end, i / n);
    if (i < n) at.addScaledVector(scatter(), 1.1);
    sprites.emit('beam', last, { size: wide * (0.8 + Math.random() * 0.5), color, life, axis: at.clone().sub(last) });
    last = at;
  }
}

export interface Ray {
  mine: boolean;
  at: THREE.Vector3;
  dir: THREE.Vector3;
  size: number;
  color: THREE.Vector3;
  /** What it does to somebody who stays in it from beginning to end. */
  damage: number;
  /** Seconds since it came on, and how many it lasts. */
  on: number;
  long: number;
  /** Below 1 when there are several of them side by side, so that the screen does not shake to pieces. */
  some: number;
  /** Metres that it reaches. Left out, across the whole field. */
  reach?: number;
  /** Thin enough to find a weak spot. */
  keen?: boolean;
  extra?: Extra;
}

/** One frame of a beam that stays on and melts whatever it passes over. `own` keeps the time between two bites. Returns false when it is out. */
export function shine(g: Game, own: { tick: number }, dt: number, o: Ray): boolean {
  const { at, dir, size, color, on, long, some, mine } = o, { sprites } = g.view, t = on / long, shake = (v: number) => { if (mine) g.rig.shake(v); };
  const reach = o.reach ?? g.world.layout.radius * 2, land = Math.min(reach, g.world.cast(at, dir, reach)), end = at.clone().addScaledVector(dir, land), wide = (1 + size * 0.5) * (1 + 0.12 * Math.sin(on * 40)), dim = color.clone().multiplyScalar(0.6), k = Math.sin(Math.min(1, t * 7) * Math.PI * 0.5) * Math.min(1, Math.max(0, 1 - t) * 5), axis = end.clone().sub(at);
  sprites.draw('beam', at, wide * 1.7, dim.clone().multiplyScalar(0.5), 1 - k, axis, undefined, 0.1);
  sprites.draw('beam', at, wide * (0.9 + 0.2 * Math.random()), dim, 1 - k, axis, undefined, 0.3);
  sprites.draw('beam', at, wide * 0.42, new THREE.Vector3(1, 1, 1), 1 - k, axis, undefined, 0.7);
  sprites.draw('glow', at, wide * 3, dim, 1 - k * 0.8);
  if (Math.random() < dt * 26) { const d = 6 + Math.random() * Math.min(120, land); sprites.emit('pulse', at.clone().addScaledVector(dir, d), { size: wide * 1.3, grow: 2, color: dim, life: 0.24, vel: dir.clone().multiplyScalar(90), ...across(dir) }); }
  for (const d of [14, 40, 80]) if (d < land) g.view.spark(at.clone().addScaledVector(dir, d), 34, dim, 0.05);
  shake(dt * 2.4 * some);
  own.tick -= dt;
  if (own.tick <= 0) {
    own.tick += 0.1;
    const part = (o.damage * 0.1) / long;
    if (mine) g.world.cut(at, end, wide * 0.5, part);
    for (const f of [...g.foes.live]) {
      if (!f.solid) continue;
      const touch = (b: Ball) => { const along = Math.max(0, to.subVectors(b.p, at).dot(dir)); return along < land + 2 && to.addScaledVector(dir, -along).length() < b.r + wide * (o.keen ? 0.8 : 1.5); }, weak = o.keen ? f.balls.find((b) => b.weak && touch(b)) : undefined, hit = weak ?? f.balls.find(touch);
      // Most are so wide that they would always find the weak spot. Like the cut of a blade, those never count.
      if (hit) { if (mine) g.strike(f, part, hit.p.clone(), dir, !!weak, o.extra); else if (o.extra?.burn) g.ignite(f, 0, o.extra.burn, color); g.effects.impact(hit.p, dir.clone().negate(), 2.6, color); }
    }
    if (land < reach) {
      g.effects.explode(end, 5, FIRE); g.effects.scorch(end.clone().setY(g.world.height(end.x, end.z)), 6, color); g.sound.boom(end, 4);
      if (mine) g.blast(end, 9, part * 0.8, null);
    }
  }
  if (on < long) return true;
  // It goes out with a bang at the far end.
  if (land < reach) { g.effects.explode(end, 13, color); g.effects.shockwave(end.clone().setY(g.world.height(end.x, end.z)), 26, color, 0.7); g.sound.boom(end, 9); if (mine) g.blast(end, 20, o.damage * 0.2, null); }
  return false;
}
