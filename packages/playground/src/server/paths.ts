import type * as THREE from 'three';
import type { World } from '../game/world.ts';
import type { Prey } from './beast.ts';

/** Edge of one square of the map, squares to each side of the middle, and the room that a small monster needs next to a wall. */
const CELL = 3, HALF = 71, SIDE = HALF * 2 + 1, ROOM = 1.5, FAR = 65535;
const STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
const cell = (v: number) => Math.min(SIDE - 1, Math.max(0, Math.round(v / CELL) + HALF));

/**
 * Ways through the streets. For every player there is a map of how far each square is from them on foot, and a monster
 * that has a house in front of it goes to whichever square next to it is closer. All monsters after one player share the map.
 */
export class Paths {
  private walls = new Uint8Array(SIDE * SIDE);
  private seen = -1;
  private surveyed = -9;
  private maps = new Map<number, { goal: number; at: number; steps: Uint16Array }>();
  private queue = new Uint16Array(SIDE * SIDE);

  constructor(private world: World) {}

  /** Which way to go from `p` to reach the prey, or null if nothing is in between. */
  toward(p: THREE.Vector3, prey: Pick<Prey, 'id' | 'pos'>, time: number): readonly [x: number, z: number] | null {
    if (this.world.changes !== this.seen && Math.abs(time - this.surveyed) > 0.5) this.survey(time);
    const dx = prey.pos.x - p.x, dz = prey.pos.z - p.z, d = Math.hypot(dx, dz);
    let clear = true;
    for (let t = CELL; t < Math.min(d - 1, 30) && clear; t += CELL * 0.7) clear = !this.walls[cell(p.z + (dz / d) * t) * SIDE + cell(p.x + (dx / d) * t)];
    if (clear) return null;
    const { steps } = this.map(prey, time), i = cell(p.x), j = cell(p.z);
    let best = steps[j * SIDE + i]!, way: readonly [number, number] | null = null;
    // Two squares ahead where possible, or it would walk like a rook.
    for (const far of [2, 1]) {
      for (const [a, b] of STEPS) {
        const x = i + a * far, z = j + b * far;
        if (x < 0 || z < 0 || x >= SIDE || z >= SIDE || (far === 2 && this.walls[(j + b) * SIDE + i + a])) continue;
        const s = steps[z * SIDE + x]!;
        if (s < best) { best = s; const ex = (x - HALF) * CELL - p.x, ez = (z - HALF) * CELL - p.z, l = Math.hypot(ex, ez) || 1; way = [ex / l, ez / l]; }
      }
      if (way) break;
    }
    return way;
  }

  private survey(time: number) {
    const { world, walls } = this;
    this.seen = world.changes; this.surveyed = time;
    this.maps.clear();
    for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) {
      const x = (i - HALF) * CELL, z = (j - HALF) * CELL;
      walls[j * SIDE + i] = Math.hypot(x, z) > world.layout.radius || world.near(x, z).some((o) => o.falling < 0 && world.gap(o, x, z) < ROOM) ? 1 : 0;
    }
  }

  private map(prey: Pick<Prey, 'id' | 'pos'>, time: number) {
    const goal = cell(prey.pos.z) * SIDE + cell(prey.pos.x), old = this.maps.get(prey.id);
    if (old && (old.goal === goal || Math.abs(time - old.at) < 0.4)) return old;
    const steps = old?.steps ?? new Uint16Array(SIDE * SIDE), { walls, queue } = this;
    steps.fill(FAR);
    let head = 0, tail = 0;
    // Somebody on a roof is waited for at the foot of the house.
    const gi = goal % SIDE, gj = (goal / SIDE) | 0;
    for (let r = 0; r < 8 && !tail; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) {
      const i = gi + a, j = gj + b, n = j * SIDE + i;
      if (i >= 0 && j >= 0 && i < SIDE && j < SIDE && !walls[n] && steps[n] === FAR) { steps[n] = 0; queue[tail++] = n; }
    }
    while (head < tail) {
      const n = queue[head++]!, i = n % SIDE, j = (n / SIDE) | 0;
      for (const [a, b] of STEPS) {
        const x = i + a, z = j + b, m = z * SIDE + x;
        if (x < 0 || z < 0 || x >= SIDE || z >= SIDE || walls[m] || steps[m] !== FAR || (a && b && (walls[j * SIDE + x] || walls[z * SIDE + i]))) continue;
        steps[m] = steps[n]! + 1; queue[tail++] = m;
      }
    }
    const map = { goal, at: time, steps };
    this.maps.set(prey.id, map);
    return map;
  }
}
