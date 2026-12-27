import * as THREE from 'three';
import { KAIJU_RIG, GROUND, PHASES, catalogue, type KaijuKind } from '../content/kaiju.ts';
import { modelOf, wildlife, type Species } from '../content/wildlife.ts';
import { Dummy } from '../game/body.ts';
import type { Ball } from '../game/hull.ts';
import { deployed, rigOf } from '../game/rig-of.ts';
import { KAIJU, type FoePose, type FoeState, type Move } from '../net/protocol.ts';
import type { Craft } from '../roster.ts';

/** Whoever a monster is after. */
export interface Prey {
  id: number;
  craft: Craft;
  alive: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  balls: Ball[];
  /** Lowest point of its hull, measured from `pos`. */
  keel: number;
  center(target?: THREE.Vector3): THREE.Vector3;
}

const glowOf = (hex: string) => { const n = parseInt(hex.slice(1), 16); return new THREE.Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); };

/** A monster as the server knows it: bones without skin. What it does with them is in `brains.ts`. */
export class Beast {
  readonly body: Dummy;
  readonly vel = new THREE.Vector3();
  readonly center = new THREE.Vector3();
  hp: number;
  max: number;
  state: FoeState = 'arrive';
  /** Seconds in this state. */
  t = 0;
  /** What it is doing while it winds up and acts, and what it did before that. */
  move: Move = '';
  last: Move = '';
  /** Seconds until it may attack again. */
  calm = 1 + Math.random() * 2;
  /** How far through its walk it is, in radians. */
  gait = Math.random() * 6;
  readonly seed = Math.random() * 100;
  /** Counts within one attack: shots fired, props broken. */
  n = 0;
  /** Counts the attacks themselves. */
  attacks = 0;
  /** Where the beam of a big one ends, or what it looks at. All players see this point. */
  readonly spot = new THREE.Vector3();
  /** Another point it has made up its mind about. */
  readonly mark = new THREE.Vector3();
  readonly dir = new THREE.Vector3(0, 0, 1);
  /** Goes around something for a while: which way, and how long. */
  skirt = 0;
  skirting = 0;
  /** Headings it has had, for a body that follows its head. */
  trail: { yaw: number; pitch: number; d: number }[] = [];
  /** Who it has run over in this charge. */
  readonly touched = new Set<number>();
  prey: Prey;
  /** Seconds until it looks around for somebody better. */
  settle = 0;
  /** Damage it has taken from each player. */
  readonly harm = new Map<number, number>();
  /** 0..1, how close it is to losing its balance, how often that has happened, and seconds since somebody last worked on it. */
  strain = 0;
  breaks = 0;
  eased = 0;
  /** How often it has changed its ways, and attacks in a row since it last caught its breath. */
  phase = 0;
  chain = 0;
  readonly glow: THREE.Vector3;
  /** Angles that its brain has set. Whatever is missing goes back to rest. */
  joints: Record<string, number> = {};
  private rig: readonly string[];

  constructor(readonly id: number, readonly kind: Species | KaijuKind, at: THREE.Vector3, hp: number, prey: Prey) {
    this.hp = this.max = hp;
    this.prey = prey;
    if (this.kaiju) {
      this.body = new Dummy(catalogue, this.kaiju.root);
      this.body.scale = this.kaiju.scale;
      this.body.groundKinds = GROUND;
      this.body.pose.grounded = true;
      // Kaiju legs come in many shapes, each with a stance of its own. So its brain adds to that instead of replacing it.
      this.body.pose.loop = () => ({ joints: this.joints });
      this.glow = glowOf(this.kaiju.bp.livery.colors.glow ?? '#ffffff');
      this.rig = KAIJU_RIG;
    } else {
      const { registry, root } = modelOf(kind as Species);
      this.body = new Dummy(registry, root);
      this.body.pose.joints = this.joints;
      this.glow = glowOf((kind as Species).livery.colors.glow!);
      this.rig = rigOf(this.body.unit);
    }
    this.pos.copy(at);
    this.yaw = Math.atan2(prey.pos.x - at.x, prey.pos.z - at.z);
    this.dir.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    this.spot.copy(prey.pos);
    this.stand(0.05, 0);
  }

  get kaiju(): KaijuKind | null { return this.kind.id === 'kaiju' ? (this.kind as KaijuKind) : null; }
  get pos() { return this.body.pos; }
  get yaw() { return this.body.yaw; }
  set yaw(v: number) { this.body.yaw = v; }
  get gone() { return this.state === 'gone'; }
  get alive() { return this.state !== 'gone' && this.state !== 'dying'; }

  /** The phase that its wounds would put it in. */
  get due() { return PHASES.filter((p) => this.hp < this.max * p).length; }
  /** Damage that throws it off balance. Each time it takes more. 0 for whoever is too small, or has no feet. */
  get footing() { return this.kaiju ? this.max * 0.23 * this.kaiju.temper.sturdy * (1 + this.breaks * 0.35) : this.kind.id === 'colossus' ? this.max * 0.3 * (1 + this.breaks * 0.4) : 0; }

  go(state: FoeState, move: Move = '') { if (state === 'wind') this.attacks++; if (move) this.last = move; this.state = state; this.t = 0; this.move = move; this.n = 0; }
  set(name: string, v: number) { this.joints[name] = v; }

  /** World position of a point on one of its joints. */
  point(name: string, x = 0, y = 0, z = 0) { return new THREE.Vector3(x, y, z).applyMatrix4(this.body.joint(name)!.bone.object.matrixWorld); }

  /** Turns toward a point on the map, at most `rate` radians per second. Returns how far it still has to go. */
  face(p: THREE.Vector3, rate: number, dt: number) {
    const want = Math.atan2(p.x - this.pos.x, p.z - this.pos.z), off = ((((want - this.yaw) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    this.yaw += Math.sign(off) * Math.min(Math.abs(off), rate * dt);
    return Math.abs(off);
  }

  stand(dt: number, time: number) {
    this.body.stand(dt, time + this.seed, { deploy: deployed(this.state, this.move), aim: this.kaiju ? this.spot : null, idle: true });
    this.center.copy(this.pos).setY(this.pos.y + this.kind.middle);
  }

  pose(): FoePose {
    const { pos, spot, joints } = this, attitude = this.body.pose.attitude!;
    return {
      id: this.id, kind: this.kaiju ? KAIJU + this.kaiju.nth : wildlife.indexOf(this.kind as Species), state: this.state, move: this.move, t: this.t, pos: pos.toArray(), yaw: this.yaw, pitch: attitude[0], roll: attitude[2], hp: this.hp / this.max, strain: this.strain, phase: this.phase,
      spot: spot.toArray(), joints: this.rig.map((name) => joints[name] ?? NaN),
    };
  }
}
