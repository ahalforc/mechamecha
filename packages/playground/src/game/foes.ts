import * as THREE from 'three';
import { GROUND, KAIJU_RIG, OPEN, SHELL, catalogue, kaijuKind, marksOf, type KaijuKind } from '../content/kaiju.ts';
import { gripOn, powerOn, verdictOn } from '../content/matchups.ts';
import { modelOf, wildlife, type Species } from '../content/wildlife.ts';
import { mix, mixTurn, type Moment } from '../net/link.ts';
import { KAIJU, type FoePose, type FoeState, type Move, type Threat } from '../net/protocol.ts';
import { Actor } from './actor.ts';
import { aura } from './auras.ts';
import type { Game } from './game.ts';
import type { Ball } from './hull.ts';
import { deployed, rigOf } from './rig-of.ts';
import { ROW, type Coat } from './view.ts';

const TREMBLE = new THREE.Vector3();

export const softness = (f: { state: FoeState; move: Move; kaiju: unknown }) => (f.state === 'reel' ? OPEN : f.kaiju && f.move === 'roar' && (f.state === 'wind' || f.state === 'act') ? SHELL : 1);

/** A monster as the page shows it. What it does is up to the server, see `server/brains.ts`. */
export class Foe {
  readonly actor: Actor;
  /** Worked out from where it is and where it was. Shots lead by this. */
  readonly vel = new THREE.Vector3();
  readonly center = new THREE.Vector3();
  readonly balls: Ball[];
  /** Radius around `center` that holds every ball. */
  reach = 1;
  id = 0;
  /** 0..1 */
  hp = 1;
  /** 0..1, how close it is to losing its balance, and how often it has changed its ways. */
  strain = 0;
  phase = 0;
  state: FoeState = 'gone';
  move: Move = '';
  /** Seconds in this state. */
  t = 0;
  /** What a big one looks at, or where its beam ends. */
  readonly spot = new THREE.Vector3();
  readonly glow: THREE.Vector3;
  readonly kaiju: KaijuKind | null;
  private marks: { at: THREE.Vector3; on: THREE.Object3D }[];
  /** The sizes of its balls before anybody aims at it. */
  private sizes: number[];
  private rig: readonly string[];
  private blink = 0;
  /** Seconds of trembling that are left after a blow, how hard, and where it came from. */
  private hurt = 0;
  private jolt = new THREE.Vector3();
  private coat: Coat | null = null;
  private was = new THREE.Vector3();

  constructor(readonly g: Game, readonly kind: Species | KaijuKind, index: number, rows = 4) {
    const { view } = g;
    if (kind.id === 'kaiju') {
      const k = (this.kaiju = kind as KaijuKind);
      this.coat = view.coat(k.bp, k.root, rows);
      this.actor = new Actor(view, catalogue);
      this.actor.scale = k.scale;
      this.actor.groundKinds = GROUND;
      this.actor.pose.grounded = true;
      this.actor.build(k.root, this.coat.rowOf, { coat: this.coat, index });
      const joints: Record<string, number> = {};
      this.angles = joints;
      this.actor.pose.loop = () => ({ joints });
      const marks = marksOf(this.actor.unit);
      this.marks = marks;
      this.balls = marks.map((m) => ({ p: new THREE.Vector3(), r: m.r * k.scale, ...(m.weak ? { weak: true } : {}) }));
      this.glow = this.coat.color('glow');
      this.rig = KAIJU_RIG;
    } else {
      const s = kind as Species, { registry, root } = modelOf(s), row = ROW.wild + wildlife.indexOf(s);
      this.kaiju = null;
      this.actor = new Actor(view, registry);
      this.actor.build(root, () => row, { index });
      this.angles = this.actor.pose.joints;
      this.marks = s.hits.map(({ on, at }) => ({ at: new THREE.Vector3(...at), on: this.actor.joint(on)!.bone.object }));
      this.balls = s.hits.map(({ r, weak }) => ({ p: new THREE.Vector3(), r, ...(weak ? { weak } : {}) }));
      this.glow = view.palette.color('glow', row);
      this.rig = rigOf(this.actor.unit);
    }
    this.sizes = this.balls.map((b) => b.r);
    this.sleep();
  }
  private angles: Record<string, number>;

  get pos() { return this.actor.pos; }
  get alive() { return this.state !== 'gone' && this.state !== 'dying'; }
  /** Shots only count once it is out of the ground. */
  get solid() { return this.alive && !(this.state === 'arrive' && !this.kind.flies && this.t < 0.5); }
  get gone() { return this.state === 'gone'; }
  /** Times the damage it takes right now: more when it is down, less while it roars. */
  get soft() { return softness(this); }
  /** What the own machine does to it, and how easy it is to hit for that machine. */
  get power() { return powerOn(this.kind, this.g.pilot.craft); }
  get grip() { return gripOn(this.kind, this.g.pilot.craft); }
  get verdict() { return verdictOn(this.kind, this.g.pilot.craft); }
  get index() { return this.actor.unit.instances[0]!.index; }

  /** World position of a point on one of its joints. */
  point(name: string, x = 0, y = 0, z = 0) { return new THREE.Vector3(x, y, z).applyMatrix4(this.actor.joint(name)!.bone.object.matrixWorld); }
  /** Something this big fills the screen, so it blinks less often than the small ones. */
  blinkWhite() { if (this.blink <= 0) { this.actor.flash(0.05); this.blink = this.kaiju ? 0.5 : 0.14; } }

  /** A blow goes through it: it gives way, and trembles for a moment. Only for show, the server knows nothing of it. */
  stagger(dir: THREE.Vector3, hard: number) {
    const weight = this.kaiju ? 0.35 : 1 / (1 + this.kind.radius * 0.18);
    this.hurt = Math.max(this.hurt, 0.1 + hard * 0.08);
    this.jolt.addScaledVector(dir, (0.7 + hard * 0.8) * weight).clampLength(0, 2.6);
  }

  wake(p: FoePose) {
    this.hurt = 0; this.jolt.set(0, 0, 0);
    this.id = p.id;
    this.vel.set(0, 0, 0); this.was.set(...p.pos);
    for (const k of Object.keys(this.angles)) delete this.angles[k];
    this.actor.unit.object.visible = true;
    this.take(p, p, 0);
    this.actor.unit.snap();
  }

  private take(a: FoePose, b: FoePose, k: number) {
    const { actor, angles } = this, same = a.state === b.state;
    this.state = a.state; this.move = a.move; this.t = same ? mix(a.t, b.t, k) : a.t + k * 0.05; this.hp = b.hp; this.strain = mix(a.strain, b.strain, k); this.phase = b.phase;
    this.pos.set(mix(a.pos[0], b.pos[0], k), mix(a.pos[1], b.pos[1], k), mix(a.pos[2], b.pos[2], k));
    this.spot.set(mix(a.spot[0], b.spot[0], k), mix(a.spot[1], b.spot[1], k), mix(a.spot[2], b.spot[2], k));
    actor.yaw = mixTurn(a.yaw, b.yaw, k);
    actor.pose.attitude = [mix(a.pitch, b.pitch, k), 0, mix(a.roll, b.roll, k)];
    this.rig.forEach((name, i) => { const v = b.joints[i]; if (v === undefined || Number.isNaN(v)) delete angles[name]; else angles[name] = v; });
  }

  update(dt: number, a: FoePose, b: FoePose, k: number) {
    this.take(a, b, k);
    this.blink -= dt;
    if (dt > 0) this.vel.lerp(this.was.subVectors(this.pos, this.was).divideScalar(dt), 1 - Math.exp(-12 * dt));
    this.was.copy(this.pos);
    if (this.hurt > 0 || this.jolt.lengthSq() > 1e-4) {
      this.hurt = Math.max(0, this.hurt - dt); this.jolt.multiplyScalar(Math.exp(-9 * dt));
      const t = this.g.view.time * 95, shake = Math.min(1, this.hurt * 7) * (this.kaiju ? 0.22 : 0.16);
      this.pos.add(this.jolt).add(TREMBLE.set(Math.sin(t) * shake, 0, Math.cos(t * 1.27) * shake));
    }
    this.actor.update(dt, this.g.link.time + this.id, { deploy: deployed(this.state, this.move), aim: this.kaiju ? this.spot : null, throttle: 0, power: 1, idle: true });
    this.place();
    aura(this, dt, this.g);
  }

  private place() {
    let r = 0;
    const { grip } = this;
    this.center.copy(this.pos).setY(this.pos.y + this.kind.middle);
    this.marks.forEach(({ at, on }, i) => { const b = this.balls[i]!; b.p.copy(at).applyMatrix4(on.matrixWorld); b.r = this.sizes[i]! * grip; r = Math.max(r, b.p.distanceTo(this.center) + b.r); });
    this.reach = r;
  }

  sleep() { this.state = 'gone'; this.actor.unit.object.visible = false; }
  dispose() { this.actor.dispose(); if (this.coat) this.g.view.strip(this.coat); }
}

/** Everything on the field that is not a player. */
export class Foes {
  live: Foe[] = [];
  private byId = new Map<number, Foe>();
  private spare = new Map<Species, Foe[]>();
  /** Killed here, though the shown moment still has them. */
  private dead = new Map<number, number>();
  private made = 0;
  /** The next kaiju or those that are here, by their place in the pack. Each is put together when there is time, or when it is needed. */
  private pack: { threat: Threat; kind: KaijuKind; foe: Foe | null }[] = [];
  private built = 0;

  constructor(private g: Game) {}

  get boss() { return this.live.find((f) => f.kind.boss); }
  get bosses() { return this.live.filter((f) => f.kind.boss); }
  get(id: number) { return this.byId.get(id); }

  /** Puts the next kaiju together ahead of time, so that nobody's picture stops when it arrives. */
  expect(nth: number, of: number, threat: Threat) {
    if (this.pack[nth]?.threat.seed === threat.seed) return;
    this.trim(nth);
    this.pack[nth] = { threat, kind: kaijuKind(threat.bp, threat.title, nth, of), foe: null };
  }
  /** Forgets all but the first few of the pack. */
  trim(n: number) { for (const { foe } of this.pack.splice(n)) if (foe) { this.live = this.live.filter((f) => f !== foe); this.byId.delete(foe.id); foe.dispose(); } }
  /** The kaiju that come next, or that are here. */
  get next(): readonly KaijuKind[] { return this.pack.map((p) => p.kind); }
  private build(nth: number) {
    const p = this.pack[nth];
    // A pack shares the paint that is left in the palette.
    return p ? (p.foe ??= new Foe(this.g, p.kind, 90 + nth, this.pack.length > 4 ? 2 : 4)) : null;
  }

  private take(p: FoePose): Foe | null {
    if (p.kind >= KAIJU) return this.build(p.kind - KAIJU);
    const kind = wildlife[p.kind];
    return kind ? this.spare.get(kind)?.pop() ?? new Foe(this.g, kind, 100 + (this.made++ % 130)) : null;
  }

  update(dt: number, m: Moment) {
    const seen = new Set<number>();
    if ((this.built += dt) > 0.4) { this.built = 0; const n = this.pack.findIndex((p) => !p.foe); if (n >= 0) this.build(n); }
    for (const [a, b] of m.foes) {
      if (a.state === 'gone' || this.dead.has(a.id)) continue;
      let f = this.byId.get(a.id);
      if (!f) {
        const made = this.take(a);
        if (!made) continue;
        f = made;
        f.wake(a);
        this.byId.set(a.id, f); this.live.push(f);
      }
      seen.add(a.id);
      f.update(dt, a, b, m.k);
    }
    for (const f of this.live) if (!seen.has(f.id)) this.free(f);
    this.live = this.live.filter((f) => !f.gone);
    for (const [id, t] of this.dead) if (this.g.link.time - t > 5) this.dead.delete(id);
  }

  private free(f: Foe) {
    f.sleep();
    this.byId.delete(f.id);
    if (f.kaiju) return;
    const list = this.spare.get(f.kind as Species);
    if (list) list.push(f); else this.spare.set(f.kind as Species, [f]);
  }

  /** Takes one off the field for good. */
  end(f: Foe) { this.dead.set(f.id, this.g.link.time); this.free(f); this.live = this.live.filter((x) => x !== f); }
  clear() { for (const f of this.live) this.free(f); this.live = []; this.dead.clear(); }
}

