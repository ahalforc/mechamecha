import * as THREE from 'three';
import type { Blueprint } from '#engine';
import { mix, mixTurn } from '../net/link.ts';
import { FLAG, type Member, type PlayerState } from '../net/protocol.ts';
import { catalogues } from '../roster.ts';
import { addVulcans, type Shooter, type Weapons } from './arsenal.ts';
import type { Foe } from './foes.ts';
import type { Game } from './game.ts';
import { board } from './board.ts';
import type { MechPilot, ShipPilot } from './pilot.ts';
import { Shield } from './shield.ts';
import { arm } from './swarm.ts';

const v = new THREE.Vector3();

/**
 * The machine of another player. It walks, flies and fires like the own one, with the same code, but it is told where to
 * be instead of being steered, and its shots are only for show.
 */
export class Ghost implements Shooter {
  readonly mine = false;
  readonly pilot: MechPilot | ShipPilot;
  readonly arsenal: Weapons;
  readonly shield: Shield;
  readonly aim = new THREE.Vector3();
  lock: Foe | null = null;
  /** Has been heard of since it launched. */
  here = false;
  /** Shot down. The shown moment lags behind and may still have it. */
  fallen = false;
  private salvo = -1;
  private special = -1;

  constructor(private g: Game, readonly member: Member) {
    const m = member.machine!, make = (bp: Blueprint) => board(g.view, m.craft, bp, m.craft === 'mecha' ? addVulcans : () => {}, 4);
    let pilot: MechPilot | ShipPilot;
    // Their catalogue may be newer than ours. Then we see something else, but we see it where they are.
    try { pilot = make(m.bp); } catch { pilot = make(catalogues[m.craft].presets[0]!); }
    this.pilot = pilot;
    this.arsenal = arm(g, pilot, this);
    this.shield = new Shield(pilot);
    this.hide();
  }

  get id() { return this.member.id; }
  hide() { this.here = this.pilot.alive = false; this.pilot.actor.unit.object.visible = false; }

  update(dt: number, a: PlayerState, b: PlayerState, k: number) {
    const { pilot, g, aim } = this, at = (i: 0 | 1 | 2) => mix(a.pos[i], b.pos[i], k);
    if (!this.here) { this.here = pilot.alive = true; pilot.actor.unit.object.visible = true; this.salvo = a.salvo; this.special = a.special; pilot.actor.yaw = a.yaw; pilot.actor.unit.snap(); }
    pilot.pos.set(at(0), at(1), at(2));
    aim.set(mix(a.aim[0], b.aim[0], k), mix(a.aim[1], b.aim[1], k), mix(a.aim[2], b.aim[2], k));
    pilot.follow(dt, b, mixTurn(a.yaw, b.yaw, k), aim);
    g.react(pilot, false);
    pilot.actor.update(dt, g.view.time + this.id, { deploy: 1, aim, throttle: pilot.throttle, power: pilot.overdrive > 0 ? 1.6 : 1, idle: true });
    pilot.placeBalls();

    this.lock = this.marks(1)[0] ?? null;
    const salvo = b.salvo !== this.salvo, melee = b.special !== this.special;
    this.salvo = b.salvo; this.special = b.special;
    if (salvo) this.arsenal.salvo = 1;
    if (melee) this.arsenal.special = 1;
    this.arsenal.update(dt, { main: !!(b.flags & FLAG.fire), salvo, melee, ...(melee ? { move: b.move } : {}) }, aim);
    this.arsenal.match?.(b.swarm, dt);
    // Its page keeps count of the charge. Here it only has to be seen.
    this.shield.charge = 1; this.shield.broken = false;
    if (this.shield.update(dt, !!(b.flags & FLAG.guard)) === 'up') g.sound.play('guard', pilot.pos, 0.8);
    this.shield.draw(g, aim, false);
    g.wash(pilot, dt);
  }

  /** Whatever is close to where they aim. */
  marks(n: number): Foe[] {
    return this.g.foes.live.filter((f) => f.solid).map((f) => ({ f, d: f.center.distanceTo(this.aim) - f.reach })).filter((x) => x.d < 45).sort((x, y) => x.d - y.d).slice(0, n).map((x) => x.f);
  }

  /** Blows up. */
  fall() {
    const { pilot, g } = this;
    this.fallen = true;
    if (!this.here) return;
    g.wreck(pilot);
    g.rig.shake(Math.max(0, 0.4 - pilot.pos.distanceTo(g.pilot.pos) / 150));
    this.hide();
  }

  /** Launches again in the same machine. */
  revive() { this.fallen = false; this.hide(); }

  /** Where the tag with the name goes. */
  top(target = v) { return target.copy(this.pilot.pos).setY(this.pilot.pos.y + this.pilot.box.max.y + ({ mecha: 2, exo: 0.7, dreadnought: 4, swarm: 4 }[this.pilot.craft])); }

  dispose() { this.pilot.dispose(); }
}
