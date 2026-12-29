import * as THREE from 'three';
import { HAZARDS, type Hazard } from '../content/hazards.ts';
import type { Weather } from '../net/protocol.ts';
import type { Battle } from './battle.ts';

/** Seconds between two storms, seconds of warning, and how long a storm lasts. */
const CALM = [70, 150] as const, WARN = 8, STORM = [32, 55] as const;
/** At home the sky is friendlier. */
const HOME = 2.2;
const between = ([a, b]: readonly [number, number]) => a + Math.random() * (b - a);
const BOLT = new THREE.Vector3(0.65, 0.8, 1), FIRE = new THREE.Vector3(1, 0.5, 0.2);

/**
 * The weather over a front. What it does to the machines (wind, rain that burns, how far one can see) every page works out
 * for itself. What comes down in one place, comes down in the same place for everybody, so that is decided here.
 */
export class Sky {
  now: Weather;
  private nth = 0;
  private strikes = 1;
  private falling: { at: THREE.Vector3; left: number; hazard: Hazard }[] = [];

  constructor(private battle: Battle, private hazards: readonly Hazard[]) {
    this.nth = Math.floor(Math.random() * hazards.length);
    this.now = { hazard: hazards[this.nth % hazards.length] ?? 'bolts', stage: 'calm', left: between(CALM) * this.ease * 0.6 };
  }
  private get ease() { return this.battle.planet?.threat ? 1 : HOME; }

  /** For tests, and for the impatient. */
  brew(hazard: Hazard, seconds: number = STORM[1]) { this.turn({ hazard, stage: 'storm', left: seconds }); }
  private turn(w: Weather) { this.now = w; this.battle.forecast(); }

  step(dt: number) {
    const { now, battle } = this;
    now.left -= dt;
    if (now.left <= 0 && this.hazards.length) {
      if (now.stage === 'calm') this.turn({ hazard: now.hazard, stage: 'warn', left: WARN });
      else if (now.stage === 'warn') this.turn({ hazard: now.hazard, stage: 'storm', left: between(STORM) });
      else this.turn({ hazard: this.hazards[++this.nth % this.hazards.length]!, stage: 'calm', left: between(CALM) * this.ease });
    }
    const { strike } = HAZARDS[now.hazard];
    if (now.stage === 'storm' && strike && (this.strikes -= dt) <= 0) {
      this.strikes = strike.every * (0.6 + Math.random() * 0.8) / (1 + battle.targets.length * 0.25);
      // Some of it comes down right where somebody is heading, the rest anywhere around them.
      const { targets, world } = battle, t = targets[Math.floor(Math.random() * targets.length)], a = Math.random() * Math.PI * 2, d = Math.random() < 0.4 ? Math.random() * 7 : 10 + Math.random() * 50, near = t ? t.pos : new THREE.Vector3(), lead = strike.warn * 0.7;
      const at = new THREE.Vector3(near.x + (t?.vel.x ?? 0) * lead + Math.sin(a) * d, 0, near.z + (t?.vel.z ?? 0) * lead + Math.cos(a) * d);
      at.y = world.surface(at.x, at.z);
      battle.warn(at, strike.r, strike.warn, now.hazard === 'bolts' ? BOLT : FIRE);
      this.falling.push({ at, left: strike.warn, hazard: now.hazard });
      if (strike.kind !== 'bolt') {
        // It can be seen coming down, for as long as the ring on the ground grows.
        const v = new THREE.Vector3(Math.sin(a) * 34, -120, Math.cos(a) * 34), r = Math.random() * 1.2 + 1.4;
        battle.drop({ look: strike.kind === 'bomb' ? 'rock' : 'meteor', p: at.clone().addScaledVector(v, -strike.warn), v, damage: 0, size: r, color: FIRE, life: strike.warn, r: 0.01 });
      }
    }
    for (const f of this.falling) if ((f.left -= dt) <= 0) this.land(f.at, f.hazard);
    this.falling = this.falling.filter((f) => f.left > 0);
  }

  private land(at: THREE.Vector3, hazard: Hazard) {
    const { battle } = this, spec = HAZARDS[hazard], { r, damage, kind } = spec.strike!, bolt = kind === 'bolt', from = { pos: at.clone().setY(at.y + 60), kind: { name: spec.name } };
    if (bolt) { battle.bolt(at.clone().setY(at.y + 170), at); battle.sound('thunder', at, 1.4); battle.impact(at, new THREE.Vector3(0, 1, 0), 3, BOLT); }
    else { battle.explode(at, r * 0.75, FIRE); battle.boom(at, r * 0.8); battle.shockwave(at, r * 1.3); }
    battle.scorch(at, r * 0.6, bolt ? BOLT : FIRE); battle.shake(at, bolt ? 0.3 : 0.55, 90);
    battle.smite(from, { at, r, up: bolt ? 160 : r * 1.4, damage, shake: 0.5, push: [bolt ? 6 : 20, bolt ? 4 : 13] });
    battle.world.blast(at, r * 0.7, bolt ? 260 : 700);
    // It does not take sides.
    battle.scathe(at, r, damage * 1.6);
  }
}
