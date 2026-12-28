import * as THREE from 'three';
import { shieldOf, type Shield as Spec } from '../content/shields.ts';
import { scatter } from './effects.ts';
import type { Game } from './game.ts';
import type { MechPilot, ShipPilot } from './pilot.ts';
import { across } from './ray.ts';

/** Seconds after it went up in which it stops a hit completely and for free. */
export const PARRY = 0.24;
/** Seconds after it went down before it starts to load, and how full it has to be again once it broke. */
const REST = 0.9, WHOLE = 0.4;
/** Plates that a shield is drawn with. */
const PLATES = 52;
const to = new THREE.Vector3(), n = new THREE.Vector3(), heart = new THREE.Vector3(), at = new THREE.Vector3(), tint = new THREE.Vector3();

export interface Blocked { /** What still gets through. */ left: number; stopped: number; parried: boolean; broke: boolean }

/** The shield of one machine. It is up for as long as its key is held, runs down meanwhile, and loads while it is down. */
export class Shield {
  readonly spec: Spec;
  /** 0..1 */
  charge = 1;
  up = false;
  broken = false;
  /** Seconds since it went up or down. */
  private age = 9;
  /** 1 right after a hit, and where that came from. */
  private flash = 0;
  private struck = new THREE.Vector3(0, 0, 1);

  constructor(private pilot: MechPilot | ShipPilot) {
    this.spec = shieldOf(pilot.craft, pilot.actor.unit.instances.map((i) => i.def.id), pilot.tuning.hp, pilot.stats.output);
  }

  reset() { this.charge = 1; this.up = this.broken = false; this.age = 9; this.flash = 0; }

  /** Returns what happened: it went up, it went down, it is whole again. */
  update(dt: number, held: boolean): 'up' | 'down' | 'whole' | null {
    const was = this.up, { spec } = this;
    this.age += dt; this.flash = Math.max(0, this.flash - dt * 4);
    this.up = held && !this.broken && this.charge > (was ? 0 : 0.08);
    if (was !== this.up) this.age = 0;
    if (this.up) { this.charge = Math.max(0, this.charge - dt / spec.hold); if (!this.charge) this.broken = true; return was ? null : 'up'; }
    if (this.age > REST) this.charge = Math.min(1, this.charge + dt / spec.load);
    if (this.broken && this.charge >= WHOLE) { this.broken = false; return 'whole'; }
    return was ? 'down' : null;
  }

  /** Something comes in from `from` while the machine looks at `aim`. */
  block(amount: number, from: THREE.Vector3, aim: THREE.Vector3, steady = false): Blocked {
    const { spec, pilot } = this, none = { left: amount, stopped: 0, parried: false, broke: false };
    if (!this.up) return none;
    pilot.center(heart);
    to.subVectors(from, heart); n.subVectors(aim, heart);
    if (spec.arc < 3 && to.lengthSq() > 1e-4 && Math.abs(Math.atan2(to.x * n.z - to.z * n.x, to.x * n.x + to.z * n.z)) > spec.arc) return none;
    this.flash = 1; this.struck.copy(to).normalize();
    if (!steady && this.age < PARRY) return { left: 0, stopped: amount, parried: true, broke: false };
    // The last of it stops as much as is left, and then it breaks.
    const stopped = Math.min(amount * spec.cut, this.charge * spec.most);
    this.charge -= stopped / spec.most;
    const broke = this.charge <= 1e-3;
    if (broke) { this.charge = 0; this.broken = true; this.up = false; this.age = 0; }
    return { left: amount - stopped, stopped, parried: false, broke };
  }

  /** How far out it stands. */
  private reach() { return new THREE.Vector3().copy(this.pilot.box.max).sub(this.pilot.box.min).multiplyScalar(this.pilot.craft === 'dreadnought' ? 0.62 : 0.72); }

  /** Plates of light on a shell around the machine, brighter where it was hit. Those of others look the same. */
  draw(g: Game, aim: THREE.Vector3, mine: boolean) {
    if (!this.up) return;
    const { pilot, spec } = this, { sprites } = g.view, { x, y, z } = this.reach(), wall = spec.arc < 3, wide = Math.cbrt(x * y * z) || 1, s = Math.sin(pilot.actor.yaw), c = Math.cos(pilot.actor.yaw), fresh = Math.max(0, 1 - this.age / PARRY);
    pilot.center(heart);
    tint.copy(pilot.coat.color(spec.id === 'mirror' ? 'light' : 'glow')).multiplyScalar(0.55 + 0.45 * this.charge);
    n.subVectors(aim, heart).setY(0).normalize();
    for (let i = 0; i < PLATES; i++) {
      const up = 1 - (2 * i + 1) / PLATES, r = Math.sqrt(1 - up * up), a = i * 2.39996;
      to.set(Math.cos(a) * r, up, Math.sin(a) * r);
      if (wall && to.x * n.x + to.z * n.z < 0.3) continue;
      const hit = Math.max(0, to.dot(this.struck)) ** 3 * this.flash, away = to.dot(g.rig.dir);
      // Nobody could see past the plates that hang between the own machine and its camera.
      const calm = mine && away < -0.1 ? 0.985 : 0.88;
      // On the ellipsoid that the machine fills: along its own axes, then turned with it.
      const lx = (to.x * c - to.z * s) * x, lz = (to.x * s + to.z * c) * z;
      at.set(lx * c + lz * s, to.y * y, lz * c - lx * s).add(heart);
      const { axis, side } = across(to);
      sprites.draw('pulse', at, wide * 0.3, tint, Math.max(0, calm - hit * 0.8 - fresh * 0.5), axis, side, i / PLATES);
    }
  }

  /** It goes to pieces. */
  shatter(g: Game) {
    const { pilot } = this, r = pilot.scale * 0.8, color = pilot.coat.color('glow');
    pilot.center(heart);
    for (let i = 0; i < 18; i++) { const d = scatter(); g.view.sprites.emit('spark', at.copy(heart).addScaledVector(d, r), { size: 0.05 + pilot.scale * 0.02, color, life: 0.5, vel: d.multiplyScalar(6 + r * 5).clone(), gravity: 20 }); }
    g.view.sprites.emit('ring', heart, { size: r, grow: 2.4, color, life: 0.35 });
  }
}
