import type * as THREE from 'three';
import type { Species } from '../content/wildlife.ts';
import type { World } from '../game/world.ts';
import type { Bullet, Smite } from '../net/protocol.ts';
import type { Beast, Prey } from './beast.ts';

/** Whoever is to blame: a monster, or the weather. */
export interface Culprit { pos: THREE.Vector3; kind: { name: string } }
import type { Paths } from './paths.ts';

type V = THREE.Vector3;

/** All that a brain can see and do. The battle implements it. */
export interface Arena {
  readonly world: World;
  /** Ways around the houses. */
  readonly paths: Paths;
  /** Seconds since the battle began. */
  readonly time: number;
  readonly level: number;
  readonly beasts: readonly Beast[];
  /** Players who can be hit right now. */
  readonly targets: readonly Prey[];
  /** How many small ones are about to bite, and how many may at once. Keeps a crowd from biting together. */
  readonly biting: number;
  readonly bites: number;
  /** Whether one more of the kaiju may start something now. A pack takes turns. */
  readonly mayRage: boolean;
  spawn(id: Species['id'], at: V): void;
  /** A kaiju enters its next phase. */
  turn(f: Beast): void;

  /** Hurts one player. `push` is a shove in units per second. */
  wound(prey: Prey, damage: number, f: Beast, shake: number, push?: readonly [number, number, number]): void;
  /** Hurts everybody close to a point. */
  smite(f: Culprit, s: Pick<Smite, 'r' | 'up' | 'damage' | 'shake' | 'push' | 'one'> & { at: V }): void;
  fire(prey: Prey, s: Omit<Bullet, 'id' | 'prey' | 'p' | 'v' | 'color'> & { p: V; v: V; color: V }): void;
  /** Marks the ground where something will come down in `life` seconds. */
  warn(at: V, r: number, life: number, color: V): void;
  /** A wave that runs outward along the ground. Whoever is in the air when it passes is safe. */
  quake(at: V, max: number, damage: number, color: V, speed?: number): void;

  puff(at: V, size: number, n: number): void;
  shockwave(at: V, r: number): void;
  scorch(at: V, size: number, color: V): void;
  explode(at: V, size: number, color: V, smoke?: boolean): void;
  muzzle(at: V, dir: V, size: number, color: V): void;
  impact(at: V, back: V, size: number, color: V): void;
  /** Claws through the air. `along` is the length of the cut, `ahead` the way it travels. */
  rake(at: V, along: V, ahead: V, size: number, color: V): void;
  sound(name: string, at: V, size: number): void;
  boom(at: V, size: number): void;
  /** Felt within `range`, less with distance. */
  shake(at: V, amount: number, range: number): void;
}
