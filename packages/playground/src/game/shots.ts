import * as THREE from 'three';
import type { Foe } from './foes.ts';
import type { Game } from './game.ts';
import { steer, sweep, sweepAll } from './hit.ts';
import { WHITE, scatter } from './effects.ts';

export type ShotLook = 'bolt' | 'shell' | 'missile' | 'homing' | 'pulse' | 'slash' | 'acid' | 'orb' | 'rock' | 'meteor';

export interface Shot {
  look: ShotLook;
  /** Number that the server gave it. 0 for what players fire. */
  id: number;
  /** Fired by a monster. */
  foe: boolean;
  /** Fired from this page. Only these do damage here: what other players hit is for their own pages to say. */
  mine: boolean;
  /** The player it goes after. */
  prey: number;
  p: THREE.Vector3;
  v: THREE.Vector3;
  age: number;
  life: number;
  damage: number;
  /** Radius of the blast. 0 hits only what it touches. */
  splash: number;
  size: number;
  /** Thickness for hit tests. */
  r: number;
  color: THREE.Vector3;
  gravity: number;
  /** Radians per second it can turn toward its target. */
  turn: number;
  target: Foe | null;
  /** Speed it works up to. */
  top: number;
  /** Goes through everything, and hits each thing once. */
  pierce: boolean;
  touched: Set<Foe>;
  /** Across its flight, for a cut. */
  side: THREE.Vector3;
  /** Where it has been, newest first. Only for the ones that draw a tail. */
  tail: THREE.Vector3[];
  seed: number;
}

const DEFAULTS = { id: 0, foe: false, mine: true, prey: 0, life: 2, splash: 0, r: 0.2, gravity: 0, turn: 0, target: null, top: 0, pierce: false };
const LOST = new THREE.Vector3(), q = new THREE.Vector3(), w = new THREE.Vector3();

/** Everything in the air. */
export class Shots {
  live: Shot[] = [];
  constructor(private g: Game) {}

  fire(o: Pick<Shot, 'look' | 'p' | 'v' | 'damage' | 'size' | 'color'> & Partial<Shot>) {
    // When it gets crowded, the shots of others are the first that nobody will miss.
    if (this.live.length > (o.foe || (o.mine ?? true) ? 700 : 380)) return;
    this.live.push({ ...DEFAULTS, age: 0, touched: new Set(), side: new THREE.Vector3(1, 0, 0), tail: [], seed: Math.random(), ...o, p: o.p.clone(), v: o.v.clone() });
  }

  /** Hits at once, everything the ray meets first. Returns where it ends. */
  beam(from: THREE.Vector3, dir: THREE.Vector3, far: number, damage: number, size: number, color: THREE.Vector3, mine = true) {
    const { g } = this, reach = g.world.cast(from, dir, far), end = from.clone().addScaledVector(dir, reach);
    let hit: { foe: Foe; t: number; weak: boolean } | null = null;
    for (const foe of g.foes.live) {
      if (!foe.solid || sweep(from, end, foe.center, foe.reach) === null) continue;
      const s = sweepAll(from, end, foe.balls, size * 0.35);
      if (s && (!hit || s.t < hit.t)) hit = { foe, t: s.t, weak: !!s.ball.weak };
    }
    if (hit) end.copy(from).lerp(end, hit.t);
    const back = dir.clone().negate();
    g.view.sprites.emit('beam', from, { size: Math.max(0.14, size * 0.55), color, life: 0.16 + size * 0.04, axis: end.clone().sub(from) });
    if (hit) { g.effects.impact(end, back, 0.7 + size * 0.6, color); if (mine) g.strike(hit.foe, damage, end, dir, hit.weak); }
    else if (reach < far) {
      g.effects.impact(end, back, 0.6 + size * 0.5, color);
      const prop = g.world.solidAt(q.copy(end).addScaledVector(dir, 1.6), 0.6);
      if (prop) { if (mine) g.world.damage(prop, damage, from); } else g.effects.scorch(q.copy(end).setY(g.world.height(end.x, end.z)), 0.6 + size, color);
    }
    return end;
  }

  update(dt: number) {
    this.live = this.live.filter((s) => {
      s.age += dt;
      if (s.age > s.life) { if (s.splash && s.look !== 'acid') this.burst(s, s.p, null); return false; }
      if (s.turn) this.home(s, dt);
      s.v.y -= s.gravity * dt;
      const to = w.copy(s.p).addScaledVector(s.v, dt).clone();
      const done = s.foe ? this.atPlayers(s, to) : this.atFoes(s, to);
      if (done) return false;
      if (!s.pierce || s.look !== 'slash') {
        const wall = this.wall(s, to);
        if (wall) { this.burst(s, wall, null); return false; }
      }
      s.p.copy(to);
      if (s.look === 'homing' || s.look === 'missile') { s.tail.unshift(to.clone()); if (s.tail.length > 7) s.tail.pop(); }
      this.draw(s, dt);
      return true;
    });
  }

  private home(s: Shot, dt: number) {
    const speed = s.v.length(), next = s.top ? speed + (s.top - speed) * Math.min(1, dt * 3) : speed, dir = s.v.normalize();
    const prey = s.foe ? this.g.machine(s.prey) : null, goal = s.foe ? (prey?.alive ? prey.center(LOST) : null) : s.target?.solid ? s.target.center : null;
    // It climbs out of its tube before it starts to turn.
    if (goal && s.age > 0.16) steer(dir, q.subVectors(goal, s.p).normalize(), s.turn * dt * Math.min(1, s.age * 2.2));
    s.v.copy(dir).multiplyScalar(next);
  }

  /** Does this page report what the shot does to the scenery? Exactly one page should: the shooter's, or that of the prey. */
  private counts(s: Shot) { return s.foe ? s.splash > 0 && s.prey === this.g.me : s.mine; }

  private wall(s: Shot, to: THREE.Vector3): THREE.Vector3 | null {
    const { world } = this.g, n = Math.max(1, Math.ceil(s.p.distanceTo(to) / 1.3));
    for (let i = 1; i <= n; i++) {
      q.copy(s.p).lerp(to, i / n);
      const h = world.height(q.x, q.z);
      if (q.y < h) return new THREE.Vector3(q.x, h + 0.05, q.z);
      const prop = world.solidAt(q, s.r * 0.5);
      if (prop) { if (this.counts(s)) world.damage(prop, s.damage, s.p); return q.clone(); }
    }
    return null;
  }

  private atFoes(s: Shot, to: THREE.Vector3) {
    const { g } = this;
    for (const foe of g.foes.live) {
      if (!foe.solid || s.touched.has(foe) || sweep(s.p, to, foe.center, foe.reach + s.r) === null) continue;
      const hit = sweepAll(s.p, to, foe.balls, s.r);
      if (!hit) continue;
      const at = s.p.clone().lerp(to, hit.t);
      if (s.pierce) {
        s.touched.add(foe);
        g.effects.impact(at, w.copy(s.v).normalize().negate(), Math.min(3, 1 + s.size * 0.4), s.color);
        // A cut is so wide that it would always find the weak spot, so it never counts.
        if (s.look === 'slash') g.bite(foe, s.damage, at, q.copy(s.v).normalize().clone(), s.side, s.size, s.color, s.size > 7.5, s.mine);
        else if (s.mine) g.strike(foe, s.damage, at, q.copy(s.v).normalize(), !!hit.ball.weak);
        continue;
      }
      this.burst(s, at, foe, !!hit.ball.weak);
      return true;
    }
    return false;
  }

  /** Whoever gets in its way stops it. But only the page of that player says what it did. */
  private atPlayers(s: Shot, to: THREE.Vector3) {
    for (const o of this.g.machines()) if (o.alive && sweepAll(s.p, to, o.balls, s.r)) { this.burst(s, s.p, null, false, o === this.g.pilot); return true; }
    return false;
  }

  /** Flak got it. */
  pop(id: number) {
    const s = this.live.find((x) => x.foe && x.id === id);
    if (!s) return;
    this.g.effects.explode(s.p, 1.1, s.color, { smoke: false });
    s.life = 0; s.splash = 0;
  }

  /** The end of a shot. */
  private burst(s: Shot, at: THREE.Vector3, foe: Foe | null, weak = false, player = false) {
    const { g } = this, dir = s.v.clone().normalize(), back = dir.clone().negate();
    if (s.splash) {
      g.effects.explode(at, s.splash * 0.55, s.color, { smoke: s.splash > 2 && s.look !== 'acid' });
      g.sound.boom(at, s.splash);
      const ground = g.world.height(at.x, at.z);
      if (at.y - ground < s.splash * 0.7) g.effects.scorch(new THREE.Vector3(at.x, ground, at.z), s.splash * 0.7, s.color);
    } else g.effects.impact(at, back, Math.min(2.4, 0.45 + s.size * 0.6), s.color);
    if (s.foe) {
      const near = player || (s.splash > 0 && g.pilot.alive && g.pilot.balls.some((b) => b.p.distanceTo(at) < b.r + s.splash));
      if (near) g.wound(s.damage, s.p, player ? 0.35 : 0.5);
      return;
    }
    if (!s.mine) return;
    if (foe) g.strike(foe, s.damage, at, dir, weak);
    if (s.splash) g.blast(at, s.splash, s.damage * 0.6, foe);
  }

  private draw(s: Shot, dt: number) {
    const { sprites } = this.g.view, { p, v, size, color, age } = s;
    if (s.look === 'bolt' || s.look === 'shell') {
      const l = Math.min(age * v.length(), s.look === 'bolt' ? 3.6 + size * 2 : 2.2 + size * 1.6);
      q.copy(v).normalize().multiplyScalar(l);
      sprites.draw('bolt', w.copy(p).sub(q), Math.max(0.14, size * (s.look === 'bolt' ? 0.34 : 0.27)), color, 0, q, undefined, s.seed);
    } else if (s.look === 'missile') {
      sprites.draw('bolt', w.copy(p).addScaledVector(q.copy(v).normalize(), -0.9 - size), 0.16 + size * 0.16, color, 0, q.multiplyScalar(1.2 + size * 1.4), undefined, s.seed);
      if (Math.random() < dt * 45) sprites.emit('smoke', p, { size: 0.22 + size * 0.2, grow: 2.6, color: this.g.effects.dust, life: 0.55, drag: 2 });
    } else if (s.look === 'homing') {
      const { tail } = s;
      for (let i = 0; i + 1 < tail.length; i++) sprites.draw('beam', tail[i + 1]!, 0.12 + size * 0.17, color, (i / tail.length) * 0.8, q.subVectors(tail[i]!, tail[i + 1]!), undefined, s.seed);
      sprites.draw('glow', p, 0.6 + size * 0.7, color, 0.2);
    } else if (s.look === 'pulse') {
      const dir = q.copy(v).normalize(), side = w.set(dir.z, 0, -dir.x).normalize(), up = new THREE.Vector3().crossVectors(dir, side);
      sprites.draw('pulse', p, size * (0.6 + Math.min(1, age * 2.4)), color, age / s.life, side, up, s.seed);
      sprites.draw('glow', p, size * 0.8, color, 0.35);
    } else if (s.look === 'slash') {
      // It snaps open, with a hotter one inside and an echo of itself behind.
      const l = size * (0.55 + Math.min(1, age * 14) * 0.35 + age * 1.6), dir = q.copy(v).normalize().clone(), t = age / s.life, arc = (back: number, k: number, wide: number, c: THREE.Vector3, fade: number) => sprites.draw('crescent', w.copy(p).addScaledVector(dir, -back).addScaledVector(s.side, -l * k), l * wide, c, fade, s.side.clone().multiplyScalar(l * 2 * k), dir, s.seed);
      arc(size * 0.9, 0.82, 0.7, color, 0.35 + t * 0.65); arc(0, 1, 0.85, color, t); arc(-0.1, 0.8, 0.4, WHITE, t);
      if (Math.random() < dt * 60) sprites.emit('spark', w.copy(p).addScaledVector(s.side, (Math.random() - 0.5) * 2 * l), { size: 0.1, color, life: 0.3, vel: dir.multiplyScalar(26), gravity: 12, drag: 2 });
    } else if (s.look === 'meteor') {
      q.copy(v).normalize().multiplyScalar(-Math.min(age * v.length(), 9 + size * 4));
      sprites.draw('beam', p, size * 0.75, color, 0.35, q, undefined, s.seed);
      sprites.draw('orb', p, size, color); sprites.draw('glow', p, size * 3, color, 0.3);
      if (Math.random() < dt * 34) sprites.emit('fire', p, { size: size * 0.7, grow: 0.6, color, life: 0.4, vel: scatter().multiplyScalar(3) });
    } else if (s.look === 'rock') {
      sprites.draw('orb', p, size, color);
      if (Math.random() < dt * 30) sprites.emit('smoke', p, { size, grow: 1.6, color: this.g.effects.dust, life: 0.5 });
    } else {
      sprites.draw('orb', p, size, color);
      sprites.draw('glow', p, size * 2, color, 0.45);
      if (Math.random() < dt * 22) sprites.emit('spark', p, { size: 0.1, color, life: 0.35, vel: scatter().multiplyScalar(4), gravity: 14 });
    }
  }

  clear() { this.live = []; }
}
