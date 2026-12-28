import * as THREE from 'three';
import type { Foe } from './foes.ts';
import type { Game } from './game.ts';
import { steer, sweep, sweepAll } from './hit.ts';
import { WHITE, scatter } from './effects.ts';
import { fade } from '../content/weapons.ts';

export type ShotLook = 'bolt' | 'shell' | 'needle' | 'grenade' | 'flame' | 'mine' | 'missile' | 'homing' | 'pulse' | 'slash' | 'acid' | 'orb' | 'rock' | 'meteor';

/** What a hit does besides hurting, see `content/weapons.ts`. */
export interface Extra {
  /** Times the damage on a weak spot, and how far it throws a big one off balance. */
  crit?: number;
  shock?: number;
  /** Seconds that it burns, and how many others it jumps on to. */
  burn?: number;
  chain?: number;
  pull?: boolean;
  color?: THREE.Vector3;
}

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
  extra: Extra;
  /** Metres it has come, how many of those cost it nothing, and what is left of it at twice as many. */
  flown: number;
  range: number;
  far: number;
  /** Seconds before it starts to turn, how much it winds, and how quickly it gets up to speed. */
  arm: number;
  weave: number;
  haste: number;
  /** Comes apart into this many when it gets close. */
  split: number;
  /** Goes this many metres, and then stays and waits for somebody. */
  halt: number;
}

const DEFAULTS = { id: 0, foe: false, mine: true, prey: 0, life: 2, splash: 0, r: 0.2, gravity: 0, turn: 0, target: null, top: 0, pierce: false, extra: {}, flown: 0, range: Infinity, far: 1, arm: 0.16, weave: 0, haste: 3, split: 0, halt: 0 };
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

  /** Hits at once: whoever the ray meets first, or all of them if it goes through. Returns where it ends. */
  beam(from: THREE.Vector3, dir: THREE.Vector3, long: number, damage: number, size: number, color: THREE.Vector3, mine = true, o: { range?: number; far?: number; pierce?: boolean; big?: number; extra?: Extra } = {}) {
    const { g } = this, { range = Infinity, far = 1, pierce = false, big = 1, extra = {} } = o, reach = g.world.cast(from, dir, long), end = from.clone().addScaledVector(dir, reach);
    const hits: { foe: Foe; t: number; weak: boolean }[] = [];
    for (const foe of g.foes.live) {
      if (!foe.solid || sweep(from, end, foe.center, foe.reach + size * big * 0.35) === null) continue;
      const s = sweepAll(from, end, foe.balls, size * big * 0.35);
      if (s) hits.push({ foe, t: s.t, weak: !!s.ball.weak });
    }
    hits.sort((a, b) => a.t - b.t);
    if (!pierce) hits.length = Math.min(1, hits.length);
    const back = dir.clone().negate(), wide = Math.max(0.14, size * big * 0.55), first = hits[0], stop = first && !pierce ? from.clone().lerp(end, first.t) : end;
    g.view.sprites.emit('beam', from, { size: wide, color, life: 0.16 + size * big * 0.04, axis: stop.clone().sub(from) });
    if (big > 1.4) { g.view.sprites.emit('beam', from, { size: wide * 0.4, color: WHITE, life: 0.12, axis: stop.clone().sub(from) }); g.view.sprites.emit('beam', from, { size: wide * 2.4, color: color.clone().multiplyScalar(0.3), life: 0.3 + big * 0.06, axis: stop.clone().sub(from) }); }
    for (const h of hits) {
      const at = from.clone().lerp(end, h.t);
      g.effects.impact(at, back, 0.7 + size * big * 0.6, color);
      if (mine) g.strike(h.foe, damage * fade(h.t * reach, range, far), at, dir, h.weak, extra); else if (extra.burn) g.ignite(h.foe, 0, extra.burn, color);
    }
    if (mine) g.world.cut(from, stop, size * big * 0.35, damage);
    if ((pierce || !first) && reach < long) {
      g.effects.impact(end, back, 0.6 + size * 0.5, color);
      const prop = g.world.solidAt(q.copy(end).addScaledVector(dir, 1.6), 0.6);
      if (prop) { if (mine) g.world.damage(prop, damage, from); } else g.effects.scorch(q.copy(end).setY(g.world.height(end.x, end.z)), 0.6 + size, color);
    }
    return stop;
  }

  update(dt: number) {
    // Some come apart and make new ones on the way. Those are put in line behind the others.
    const now = this.live;
    this.live = [];
    const left = now.filter((s) => {
      s.age += dt;
      if (s.age > s.life) { if (s.splash && s.look !== 'acid') this.burst(s, s.p, null); return false; }
      if (s.turn) this.home(s, dt);
      if (s.halt && s.flown >= s.halt) s.v.multiplyScalar(Math.exp(-5 * dt));
      if (s.split && this.part(s)) return false;
      s.v.y -= s.gravity * dt;
      const to = w.copy(s.p).addScaledVector(s.v, dt).clone();
      s.flown += s.p.distanceTo(to);
      const done = s.foe ? this.atPlayers(s, to) : this.atFoes(s, to);
      if (done) return false;
      if (this.counts(s)) this.g.world.cut(s.p, to, s.look === 'slash' ? s.size * 0.6 : s.r, s.damage);
      if (!s.pierce || s.look !== 'slash') {
        const wall = this.wall(s, to);
        if (wall) { this.burst(s, wall, null); return false; }
      }
      s.p.copy(to);
      if (s.look === 'homing' || s.look === 'missile') { s.tail.unshift(to.clone()); if (s.tail.length > 7) s.tail.pop(); }
      this.draw(s, dt);
      return true;
    });
    this.live = [...left, ...this.live];
  }

  private home(s: Shot, dt: number) {
    const speed = s.v.length(), next = s.top && s.age >= s.arm * 0.8 ? speed + (s.top - speed) * Math.min(1, dt * s.haste) : speed, dir = s.v.normalize();
    const prey = s.foe ? this.g.machine(s.prey) : null, goal = s.foe ? (prey?.alive ? prey.center(LOST) : null) : s.target?.solid ? s.target.center : null;
    // It climbs out of its tube before it starts to turn.
    if (goal && s.age > s.arm) {
      q.subVectors(goal, s.p);
      const d = q.length(), a = s.age * 8 + s.seed * 6.3;
      q.divideScalar(d || 1);
      // The ones that wind their way in find a straight line only at the very end.
      if (s.weave && d > 9) { const wide = s.weave * Math.min(1, d / 40); q.x += (Math.sin(a) * dir.z + Math.cos(a * 0.8) * 0.3) * wide; q.y += Math.cos(a) * wide; q.z -= Math.sin(a) * dir.x * wide; q.normalize(); }
      steer(dir, q, s.turn * dt * Math.min(1, (s.age - s.arm + 0.16) * 2.2) * (s.foe || !s.mine ? 1 : Math.min(1, s.target?.grip ?? 1)));
    }
    s.v.copy(dir).multiplyScalar(next);
  }

  /** Comes apart shortly before it arrives. */
  private part(s: Shot) {
    const { target } = s, near = target?.solid ? target.center.distanceTo(s.p) - target.reach < 20 : s.age > 0.9;
    if (s.age < 0.45 || !near) return false;
    this.g.effects.impact(s.p, w.copy(s.v).normalize(), 1.4, s.color);
    for (let i = 0; i < s.split; i++) this.fire({ ...s, split: 0, damage: s.damage / s.split, size: s.size * 0.6, life: 2, age: 0, arm: 0.1, turn: 6, v: s.v.clone().addScaledVector(scatter(), s.v.length() * 0.5), touched: new Set(), tail: [], seed: Math.random() } as Shot);
    return true;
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
    // Something that lies in wait goes off as soon as anybody is near.
    const { g } = this, r = s.look === 'flame' ? s.r + s.flown * 0.11 : s.halt && s.flown >= s.halt ? s.splash * 0.7 : s.r;
    for (const foe of g.foes.live) {
      if (!foe.solid || s.touched.has(foe) || sweep(s.p, to, foe.center, foe.reach + r) === null) continue;
      const hit = sweepAll(s.p, to, foe.balls, r);
      if (!hit) continue;
      const at = s.p.clone().lerp(to, hit.t);
      if (s.pierce) {
        s.touched.add(foe);
        g.effects.impact(at, w.copy(s.v).normalize().negate(), Math.min(3, 1 + s.size * 0.4), s.color);
        // A cut is so wide that it would always find the weak spot, so it never counts.
        if (s.look === 'slash') g.bite(foe, s.damage, at, q.copy(s.v).normalize().clone(), s.side, s.size, s.color, s.size > 7.5, s.mine);
        else if (s.mine) g.strike(foe, s.damage * fade(s.flown, s.range, s.far), at, q.copy(s.v).normalize().clone(), !!hit.ball.weak, s.extra);
        else if (s.extra.burn) g.ignite(foe, 0, s.extra.burn, s.color);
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
    const { g } = this, dir = s.v.lengthSq() > 1e-6 ? s.v.clone().normalize() : new THREE.Vector3(0, 1, 0), back = dir.clone().negate(), damage = s.foe ? s.damage : s.damage * fade(s.flown, s.range, s.far);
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
    if (!s.mine) { if (foe && s.extra.burn) g.ignite(foe, 0, s.extra.burn, s.color); return; }
    if (foe) g.strike(foe, damage, at, dir, weak, s.extra);
    if (s.splash) g.blast(at, s.splash, damage * 0.6, foe, s.extra.shock);
  }

  private draw(s: Shot, dt: number) {
    const { sprites } = this.g.view, { p, v, size, color, age } = s;
    if (s.look === 'bolt' || s.look === 'shell') {
      const l = Math.min(age * v.length(), s.look === 'bolt' ? 3.6 + size * 2 : 2.2 + size * 1.6);
      q.copy(v).normalize().multiplyScalar(l);
      sprites.draw('bolt', w.copy(p).sub(q), Math.max(0.14, size * (s.look === 'bolt' ? 0.34 : 0.27)), color, 0, q, undefined, s.seed);
    } else if (s.look === 'needle') {
      // Thin and very long, with a hot point.
      q.copy(v).normalize().multiplyScalar(Math.min(age * v.length(), 7 + size * 7));
      sprites.draw('beam', w.copy(p).sub(q), Math.max(0.08, size * 0.14), color, 0.25, q, undefined, s.seed);
      sprites.draw('glow', p, 0.4 + size * 0.5, color, 0.2);
    } else if (s.look === 'grenade') {
      // Something with weight, tumbling, and a thread of smoke behind it.
      sprites.draw('orb', p, 0.35 + size * 0.34, color); sprites.draw('glow', p, 1 + size * 0.8, color, 0.5);
      if (Math.random() < dt * 38) sprites.emit('smoke', p, { size: 0.3 + size * 0.2, grow: 2.2, color: this.g.effects.dust, life: 0.6, drag: 2 });
    } else if (s.look === 'flame') {
      const k = Math.min(1, s.flown / Math.max(1, s.range * 1.4));
      sprites.draw('fire', p, 0.5 + s.flown * 0.13 * (0.5 + size), color, 0.1 + k * 0.7, undefined, undefined, s.seed);
      if (Math.random() < dt * 9) sprites.emit('spark', p, { size: 0.08, color, life: 0.4, vel: v.clone().multiplyScalar(0.4).addScaledVector(scatter(), 6), gravity: -8 });
    } else if (s.look === 'mine') {
      const beat = 0.5 + 0.5 * Math.sin(age * (s.flown >= s.halt ? 9 : 24)), side = w.set(Math.cos(age * 2), 0, Math.sin(age * 2)).clone();
      sprites.draw('orb', p, 0.5 + size * 0.5, color); sprites.draw('glow', p, 1.2 + size * (0.8 + beat), color, 0.35);
      sprites.draw('pulse', p, 1.2 + size * 1.1 + beat * 0.4, color, 0.3, side, w.set(0, 1, 0).clone(), s.seed);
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
