import * as THREE from 'three';
import type { Cue, Vec } from '../net/protocol.ts';
import type { Game } from './game.ts';
import { onFoot } from './hull.ts';
import type { Hop } from './sphere.ts';
import type { SoundName } from './sound.ts';

/** A warning on the ground until something comes down there. */
interface Zone { at: THREE.Vector3; r: number; age: number; life: number; color: THREE.Vector3 }
/** A wave that runs outward along the ground. Whoever is in the air when it passes is safe. */
interface Quake { at: THREE.Vector3; r: number; max: number; speed: number; damage: number; color: THREE.Vector3; hit: boolean }

const v = (a: Vec) => new THREE.Vector3(a[0], a[1], a[2]);

/**
 * Plays what the server says has happened. Hits on an area are judged here, by where the own machine is on this screen:
 * whoever sees the claw miss is not hit.
 */
export class Cues {
  private zones: Zone[] = [];
  private quakes: Quake[] = [];
  /** Attacks of many blows that have already hit the own machine once, the latest ones. */
  private felt: string[] = [];
  constructor(private g: Game) {}

  play(c: Cue) {
    const { g } = this, { effects, sound } = g;
    switch (c[0]) {
      case 'puff': effects.puff(v(c[1]), c[2], c[3]); break;
      case 'shockwave': effects.shockwave(v(c[1]), c[2]); break;
      case 'scorch': effects.scorch(v(c[1]), c[2], v(c[3])); break;
      case 'explode': effects.explode(v(c[1]), c[2], v(c[3]), { smoke: c[4] }); break;
      case 'muzzle': effects.muzzle(v(c[1]), v(c[2]), c[3], v(c[4])); break;
      case 'impact': effects.impact(v(c[1]), v(c[2]), c[3], v(c[4])); break;
      case 'rake': this.rake(v(c[1]), v(c[2]), v(c[3]), c[4], v(c[5])); break;
      case 'sound': sound.play(c[1] as SoundName, v(c[2]), c[3]); break;
      case 'bolt': g.climate.strike(v(c[1]), v(c[2])); break;
      case 'boom': sound.boom(v(c[1]), c[2]); break;
      case 'shake': g.rig.shake(c[2] * Math.max(0, 1 - v(c[1]).distanceTo(g.pilot.pos) / c[3])); break;
      case 'warn': { const at = v(c[1]); this.zones.push({ at: at.setY(g.world.height(at.x, at.z) + 0.35), r: c[2], age: 0, life: c[3], color: v(c[4]) }); break; }
      case 'quake': this.quakes.push({ at: v(c[1]), r: 3, max: c[2], speed: c[3], damage: c[4], color: v(c[5]), hit: false }); break;
      case 'shot': { const { p, v: vel, color, ...rest } = c[1]; g.shots.fire({ ...rest, foe: true, mine: false, p: v(p), v: v(vel), color: v(color) }); break; }
      case 'smite': {
        const s = c[1], { pilot, world } = g, dx = pilot.pos.x - s.at[0], dz = pilot.pos.z - s.at[2], d = Math.hypot(dx, dz) || 1;
        g.arsenal.caught?.(v(s.at), s.r, s.up);
        // A ship is long, so its own size counts too.
        const wide = pilot.craft === 'exo' ? 0.4 : pilot.craft === 'animech' ? 2.6 : pilot.craft === 'dreadmech' ? 4.4 : onFoot(pilot.craft) ? 1.2 : pilot.size.z * 0.3, low = pilot.pos.y + (onFoot(pilot.craft) ? 0 : pilot.box.min.y) - world.height(pilot.pos.x, pilot.pos.z);
        if (!pilot.alive || d > s.r + wide || low > s.up || (s.one && this.felt.includes(s.one))) break;
        if (s.one) this.felt = [s.one, ...this.felt].slice(0, 12);
        const soft = onFoot(pilot.craft) && pilot.craft !== 'dreadmech' ? 1 : 0.35;
        g.wound(s.damage, v(s.from), s.shake);
        pilot.shove((dx / d) * s.push[0] * soft, s.push[1] * soft, (dz / d) * s.push[0] * soft);
      }
    }
  }

  /** Four claws through the air. */
  private rake(at: THREE.Vector3, along: THREE.Vector3, ahead: THREE.Vector3, size: number, color: THREE.Vector3) {
    const { sprites } = this.g.view;
    for (let i = 0; i < 4; i++) {
      const p = at.clone().addScaledVector(ahead, i * 0.6 * size).setY(at.y + (i - 1.5) * 2.2 * size);
      sprites.emit('crescent', p.addScaledVector(along, i * 0.05), { size: size * 2.6, color, life: 0.26 + i * 0.03, delay: i * 0.02, axis: along, side: ahead });
    }
    this.g.view.spark(at, 34, color, 0.25);
  }

  update(dt: number) {
    const { g } = this, { sprites } = g.view;
    this.zones = this.zones.filter((z) => { sprites.draw('reticle', z.at, z.r, z.color, Math.min(1, z.age / z.life)); return (z.age += dt) < z.life; });
    this.quakes = this.quakes.filter((q) => {
      const { pilot } = g, before = q.r, d = Math.hypot(pilot.pos.x - q.at.x, pilot.pos.z - q.at.z);
      q.r += q.speed * dt;
      sprites.draw('wave', { x: q.at.x, y: g.world.height(q.at.x, q.at.z) + 0.8, z: q.at.z }, q.r / 0.9, q.color, (q.r / q.max) * 0.7);
      if (Math.random() < dt * 60) { const a = Math.random() * 6.28, x = q.at.x + Math.cos(a) * q.r, z = q.at.z + Math.sin(a) * q.r; sprites.emit('smoke', { x, y: g.world.height(x, z) + 0.4, z }, { size: 1.1, grow: 2, color: g.effects.dust, life: 0.6, vel: { x: 0, y: 3, z: 0 } }); }
      if (!q.hit && d >= before - 1 && d <= q.r + 1 && pilot.alive && onFoot(pilot.craft) && pilot.pos.y - g.world.height(pilot.pos.x, pilot.pos.z) < 1.6) { q.hit = true; g.wound(q.damage, q.at, 0.5); pilot.shove(0, 9, 0); }
      return q.r < q.max;
    });
  }

  hop(h: Hop) { for (const { at } of [...this.zones, ...this.quakes]) h.point(at); }
  clear() { this.zones = []; this.quakes = []; this.felt = []; }
}
