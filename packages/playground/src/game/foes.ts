import * as THREE from 'three';
import { PartRegistry, resolve, type ResolvedNode } from '#engine';
import type { Joint } from '../engine/assembly/unit.ts';
import { species, wildlife, type HitBall, type Species } from '../content/wildlife.ts';
import { Actor } from './actor.ts';
import { brains } from './brains.ts';
import type { Game } from './game.ts';
import type { Ball } from './hit.ts';
import { ROW } from './view.ts';

export type FoeState = 'arrive' | 'chase' | 'wind' | 'act' | 'rest' | 'dying' | 'gone';

const registry = new PartRegistry();
for (const s of wildlife) registry.add(s.part);

/** A monster. What it does is in `brains.ts`, this is its body. */
export class Foe {
  readonly actor: Actor;
  readonly vel = new THREE.Vector3();
  readonly center = new THREE.Vector3();
  readonly balls: Ball[];
  /** Radius around `center` that holds every ball. */
  reach = 1;
  hp = 1;
  max = 1;
  state: FoeState = 'gone';
  /** Seconds in this state. */
  t = 0;
  /** What it is doing while it winds up and acts. */
  move = '';
  /** Seconds until it may attack again. */
  calm = 0;
  /** How far through its walk it is, in radians. */
  gait = 0;
  seed = 0;
  /** Counts within one attack: shots fired, props broken. */
  n = 0;
  /** A point it has made up its mind about. */
  readonly spot = new THREE.Vector3();
  readonly dir = new THREE.Vector3(0, 0, 1);
  /** Goes around something for a while: which way, and how long. */
  skirt = 0;
  skirting = 0;
  /** Headings it has had, for a body that follows its head. */
  trail: { yaw: number; pitch: number; d: number }[] = [];
  private joints: Joint[];
  private marks: { at: HitBall['at']; joint: Joint }[];
  private blink = 0;
  readonly glow: THREE.Vector3;

  constructor(readonly g: Game, readonly kind: Species, root: ResolvedNode, index: number) {
    this.actor = new Actor(g.view, registry);
    this.actor.build(root, () => ROW.wild + wildlife.indexOf(kind), { wild: true, index });
    this.joints = this.actor.unit.instances.flatMap((i) => i.joints);
    this.marks = kind.hits.map(({ on, at }) => ({ at, joint: this.joints.find((j) => j.def.channel === on)! }));
    this.balls = kind.hits.map(({ r, weak }) => ({ p: new THREE.Vector3(), r, ...(weak ? { weak } : {}) }));
    this.glow = g.view.palette.color('glow', ROW.wild + wildlife.indexOf(kind));
  }

  get pos() { return this.actor.pos; }
  get alive() { return this.state !== 'gone' && this.state !== 'dying'; }
  /** Shots only count once it is out of the ground. */
  get solid() { return this.alive && !(this.state === 'arrive' && !this.kind.flies && this.t < 0.5); }
  get gone() { return this.state === 'gone'; }
  get index() { return this.actor.unit.instances[0]!.index; }

  wake(at: THREE.Vector3, hp: number) {
    Object.assign(this, { hp, max: hp, state: 'arrive', t: 0, move: '', calm: 1 + Math.random() * 2, seed: Math.random() * 100, n: 0, skirting: 0, trail: [], gait: Math.random() * 6 });
    this.pos.copy(at);
    this.vel.set(0, 0, 0);
    this.actor.pose.joints = {};
    this.actor.pose.attitude = [0, 0, 0];
    this.actor.unit.object.visible = true;
    this.actor.unit.snap();
    const p = this.g.pilot.pos;
    this.actor.yaw = Math.atan2(p.x - at.x, p.z - at.z);
    this.dir.set(Math.sin(this.actor.yaw), 0, Math.cos(this.actor.yaw));
    this.place();
  }

  go(state: FoeState, move = '') { this.state = state; this.t = 0; this.move = move; this.n = 0; }

  joint(name: string) { return this.joints.find((j) => j.def.channel === name); }
  /** World position of a point on one of its joints. */
  point(name: string, x = 0, y = 0, z = 0) { return new THREE.Vector3(x, y, z).applyMatrix4(this.joint(name)!.bone.object.matrixWorld); }
  set(name: string, v: number) { this.actor.pose.joints[name] = v; }

  /** Turns toward a point on the map, at most `rate` radians per second. Returns how far it still has to go. */
  face(p: THREE.Vector3, rate: number, dt: number) {
    const want = Math.atan2(p.x - this.pos.x, p.z - this.pos.z), off = ((((want - this.actor.yaw) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    this.actor.yaw += Math.sign(off) * Math.min(Math.abs(off), rate * dt);
    return Math.abs(off);
  }

  blinkWhite() { if (this.blink <= 0) { this.actor.flash(0.05); this.blink = 0.14; } }

  update(dt: number) {
    if (this.gone) return; // or its brain would send it off to chase again
    this.t += dt;
    this.calm -= dt;
    this.blink -= dt;
    this.skirting -= dt;
    if (this.state === 'dying') this.g.dying(this, dt); else brains[this.kind.id](this, dt, this.g);
    if (this.gone) return;
    const a = this.actor;
    a.update(dt, this.g.view.time + this.seed, { deploy: 0, aim: null, throttle: 0, power: 1, idle: true });
    this.place();
  }

  private place() {
    let r = 0;
    this.center.copy(this.pos).setY(this.pos.y + this.kind.middle);
    this.marks.forEach(({ at, joint }, i) => {
      const b = this.balls[i]!;
      b.p.set(at[0], at[1], at[2]).applyMatrix4(joint.bone.object.matrixWorld);
      r = Math.max(r, b.p.distanceTo(this.center) + b.r);
    });
    this.reach = r;
  }

  sleep() { this.state = 'gone'; this.actor.unit.object.visible = false; }
}

/** A warning on the ground, and what happens when it runs out. */
interface Zone { at: THREE.Vector3; r: number; age: number; life: number; color: THREE.Vector3 }
/** A wave that runs outward along the ground. Whoever is in the air when it passes is safe. */
interface Quake { at: THREE.Vector3; r: number; max: number; speed: number; damage: number; color: THREE.Vector3; hit: boolean }

export class Foes {
  live: Foe[] = [];
  private spare = new Map<Species['id'], Foe[]>();
  private zones: Zone[] = [];
  private quakes: Quake[] = [];
  private made = 0;

  constructor(private g: Game) {}

  get boss() { return this.live.find((f) => f.kind.boss); }
  /** How many are about to hurt somebody up close. Keeps a crowd from biting all at once. */
  get biting() { return this.live.filter((f) => !f.kind.boss && !f.kind.flies && (f.state === 'wind' || f.state === 'act')).length; }

  spawn(id: Species['id'], at: THREE.Vector3): Foe {
    const kind = species[id], pool = this.spare.get(id) ?? [];
    const foe = pool.pop() ?? new Foe(this.g, kind, resolve(registry, { part: kind.part.id }), 100 + (this.made++ % 130));
    this.spare.set(id, pool);
    foe.wake(at, Math.round(kind.hp * this.g.harden.hp));
    this.live.push(foe);
    if (!kind.flies) this.g.effects.shockwave(new THREE.Vector3(at.x, this.g.world.height(at.x, at.z), at.z), kind.radius * 1.6);
    return foe;
  }

  /** Somewhere to appear: out of the way, but not so far that the player has to look for it. */
  place(id: Species['id']): THREE.Vector3 {
    const { g } = this, kind = species[id], { radius } = g.world.layout, ship = g.pilot.craft === 'dreadnought', p = g.pilot.pos, v = new THREE.Vector3();
    for (let i = 0; i < 24; i++) {
      // Mostly ahead of the player.
      const a = g.rig.yaw + (Math.random() - 0.5) * (i < 12 ? 2.4 : 6.28), d = (kind.boss ? 85 : 45 + Math.random() * 35) * (ship ? 1.7 : 1);
      v.set(p.x + Math.sin(a) * d, 0, p.z + Math.cos(a) * d);
      if (Math.hypot(v.x, v.z) < radius * 0.92 && !g.world.near(v.x, v.z).some((o) => o.falling < 0 && Math.hypot(o.x - v.x, o.z - v.z) < o.r + kind.radius)) break;
    }
    const m = Math.hypot(v.x, v.z), most = radius * 0.9;
    if (m > most) v.multiplyScalar(most / m);
    v.y = g.world.height(v.x, v.z) + (kind.flies ? 26 + Math.random() * 16 : -kind.middle * 2);
    return v;
  }

  warn(at: THREE.Vector3, r: number, life: number, color: THREE.Vector3) { this.zones.push({ at: at.clone().setY(this.g.world.height(at.x, at.z) + 0.35), r, age: 0, life, color }); }

  quake(at: THREE.Vector3, max: number, damage: number, color: THREE.Vector3, speed = 34) { this.quakes.push({ at: at.clone(), r: 3, max, speed, damage, color, hit: false }); }

  update(dt: number) {
    const { g } = this, { sprites } = g.view;
    this.push();
    for (const f of [...this.live]) f.update(dt);
    this.live = this.live.filter((f) => { if (!f.gone) return true; this.spare.get(f.kind.id)!.push(f); return false; });
    this.zones = this.zones.filter((z) => { sprites.draw('reticle', z.at, z.r, z.color, Math.min(1, z.age / z.life)); return (z.age += dt) < z.life; });
    this.quakes = this.quakes.filter((q) => {
      const { pilot } = g, before = q.r, d = Math.hypot(pilot.pos.x - q.at.x, pilot.pos.z - q.at.z);
      q.r += q.speed * dt;
      sprites.draw('wave', { x: q.at.x, y: g.world.height(q.at.x, q.at.z) + 0.8, z: q.at.z }, q.r / 0.9, q.color, (q.r / q.max) * 0.7);
      if (Math.random() < dt * 60) { const a = Math.random() * 6.28, x = q.at.x + Math.cos(a) * q.r, z = q.at.z + Math.sin(a) * q.r; sprites.emit('smoke', { x, y: g.world.height(x, z) + 0.4, z }, { size: 1.1, grow: 2, color: g.effects.dust, life: 0.6, vel: { x: 0, y: 3, z: 0 } }); }
      if (!q.hit && d >= before - 1 && d <= q.r + 1 && pilot.pos.y - g.world.height(pilot.pos.x, pilot.pos.z) < 1.6 && pilot.craft === 'mecha') { q.hit = true; g.wound(q.damage, q.at, 0.5); pilot.shove(0, 9, 0); }
      return q.r < q.max;
    });
  }

  /** Nobody stands inside anybody else. */
  private push() {
    const list = this.live;
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i]!, b = list[j]!;
      if (!!a.kind.flies !== !!b.kind.flies || a.kind.id === 'wyrm' || b.kind.id === 'wyrm') continue;
      const dx = b.pos.x - a.pos.x, dy = a.kind.flies ? b.pos.y - a.pos.y : 0, dz = b.pos.z - a.pos.z, d = Math.hypot(dx, dy, dz) || 0.01, gap = (a.kind.radius + b.kind.radius) * 1.05 - d;
      if (gap <= 0) continue;
      const k = (gap / d) * 0.5, wa = b.kind.mass / (a.kind.mass + b.kind.mass), wb = 1 - wa;
      a.pos.x -= dx * k * wa; a.pos.y -= dy * k * wa; a.pos.z -= dz * k * wa;
      b.pos.x += dx * k * wb; b.pos.y += dy * k * wb; b.pos.z += dz * k * wb;
    }
  }

  clear() {
    for (const f of this.live) { f.sleep(); this.spare.get(f.kind.id)!.push(f); }
    this.live = []; this.zones = []; this.quakes = [];
  }
}
