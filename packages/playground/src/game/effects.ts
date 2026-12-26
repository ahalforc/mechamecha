import * as THREE from 'three';
import type { Unit } from '../engine/assembly/unit.ts';
import type { Sprites } from './sprites.ts';
import type { View } from './view.ts';

const rnd = (a: number, b: number) => a + (b - a) * Math.random();
/** A random direction. `up` above 0 keeps it off the ground. */
export const scatter = (up = -1) => {
  const y = rnd(up, 1), a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.max(0, 1 - y * y));
  return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
};
const X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1);

export const FIRE = new THREE.Vector3(1, 0.42, 0.1), SOOT = new THREE.Vector3(0.07, 0.055, 0.06), WHITE = new THREE.Vector3(1, 0.95, 0.85);

/** Recipes made of sprites and short-lived lights. */
export class Effects {
  /** Colour of dust, taken from the ground. */
  readonly dust = new THREE.Vector3(0.3, 0.2, 0.15);
  private s: Sprites;

  constructor(private view: View) { this.s = view.sprites; }

  setGround(hex: string) { const c = new THREE.Color(hex); this.dust.set(c.r, c.g, c.b).multiplyScalar(0.9).addScalar(0.02); }

  /** What the eye still sees of a machine that has moved on: its limbs, drawn as light. */
  echo(unit: Unit, color: THREE.Vector3, life = 0.24, k = 1) {
    const { s } = this, a = new THREE.Vector3(), b = new THREE.Vector3();
    for (const i of unit.instances) {
      if (i.limb !== i) continue;
      const chain = i.joints.filter((j) => /^(shoulderPitch|elbow|wrist|hipPitch|knee|ankle)$/.test(j.def.channel));
      chain.forEach((j, n) => {
        const next = chain[n + 1];
        if (!next) return;
        a.setFromMatrixPosition(j.bone.object.matrixWorld); b.setFromMatrixPosition(next.bone.object.matrixWorld);
        s.emit('beam', a, { size: 0.62 * k, color, life, axis: b.sub(a) });
      });
    }
    const [torso] = unit.instances, head = unit.instances.find((i) => i.def.kind === 'head' || i.def.kind === 'helm');
    if (torso && head) { a.setFromMatrixPosition(torso.object.matrixWorld); b.setFromMatrixPosition(head.object.matrixWorld); s.emit('beam', a, { size: 1.5 * k, color, life, axis: b.sub(a) }); }
  }

  /** Something hits armour or stone. */
  impact(at: THREE.Vector3, back: THREE.Vector3, size: number, color: THREE.Vector3) {
    const { s } = this, n = Math.min(9, 3 + Math.round(size * 3));
    s.emit('burst', at, { size: size * 1.5, color, life: 0.13 });
    for (let i = 0; i < n; i++) s.emit('spark', at, { size: 0.05 + size * 0.05, color, life: rnd(0.15, 0.4), vel: scatter().addScaledVector(back, 0.9).multiplyScalar(rnd(9, 26) * (0.7 + size * 0.3)), gravity: 40, drag: 1.5 });
    this.view.spark(at, 5 + size * 5, color, 0.12);
  }

  /** `fine` is for guns that hang so close to their machine that they would drown it in light. */
  muzzle(at: THREE.Vector3, dir: THREE.Vector3, size: number, color: THREE.Vector3, fine = false) {
    const { s } = this;
    s.emit('burst', at, { size: size * 1.1, color, life: 0.08 });
    s.emit('spark', at, { size: size * 0.24, color, life: 0.09, vel: dir.clone().multiplyScalar(26 + size * 14) });
    if (fine) this.view.spark(at, 1.6 + size * 3, color.clone().multiplyScalar(0.5), 0.09); else this.view.spark(at, 5 + size * 7, color, 0.09);
  }

  explode(at: THREE.Vector3, size: number, color: THREE.Vector3 = FIRE, o: { smoke?: boolean } = {}) {
    const { s } = this, n = Math.min(16, Math.round(5 + size * 1.3));
    s.emit('glow', at, { size: size * 2.6, color, life: 0.22 });
    s.emit('burst', at, { size: size * 1.7, color: WHITE, life: 0.12 });
    s.emit('ring', at, { size: size * 0.7, grow: 3, color, life: 0.32 });
    for (let i = 0; i < n * 0.7; i++) {
      const d = scatter(-0.4);
      s.emit('fire', at.clone().addScaledVector(d, size * 0.3), { size: size * rnd(0.35, 0.75), grow: 1.5, color, life: rnd(0.3, 0.6), vel: d.multiplyScalar(size * rnd(1.5, 4)), drag: 4, gravity: -3 });
    }
    for (let i = 0; i < n; i++) s.emit('spark', at, { size: 0.05 + size * 0.025, color, life: rnd(0.35, 0.9), vel: scatter(-0.2).multiplyScalar(rnd(8, 15) * Math.sqrt(size)), gravity: 28, drag: 1.2 });
    if (o.smoke !== false) for (let i = 0; i < n * 0.6; i++) s.emit('smoke', at.clone().addScaledVector(scatter(-0.2), size * 0.4), { size: size * rnd(0.4, 0.8), grow: 2.1, color: SOOT, life: rnd(0.8, 1.7), delay: rnd(0.05, 0.25), vel: { x: rnd(-1, 1) * size * 0.5, y: rnd(1, 3), z: rnd(-1, 1) * size * 0.5 }, drag: 1.2, gravity: -1.5 });
    this.view.spark(at, 10 + size * 7, color.clone().multiplyScalar(1.6), 0.4);
  }

  /** A ring that runs along the ground, and dust that is thrown up by it. */
  shockwave(at: THREE.Vector3, radius: number, color: THREE.Vector3 = this.dust, life = 0.5) {
    const p = at.clone().setY(at.y + 0.4);
    this.s.emit('wave', p, { size: radius * 0.25, grow: 4, color, life, axis: X, side: Z });
    this.puff(p, radius * 0.35, Math.min(18, 6 + Math.round(radius)));
  }

  /** Dust pushed outward from a point on the ground. */
  puff(at: THREE.Vector3, size: number, n: number) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rnd(-0.3, 0.3), v = rnd(4, 9) * Math.sqrt(size);
      this.s.emit('smoke', { x: at.x + Math.cos(a) * size * 0.4, y: at.y + 0.2, z: at.z + Math.sin(a) * size * 0.4 }, { size: rnd(0.5, 1) * Math.sqrt(size), grow: 2.3, color: this.dust, life: rnd(0.5, 1.1), vel: { x: Math.cos(a) * v, y: rnd(0.6, 2.4), z: Math.sin(a) * v }, drag: 3 });
    }
  }

  scorch(at: THREE.Vector3, size: number, glow: THREE.Vector3 = FIRE) {
    this.s.emit('mark', at.clone().setY(at.y + 0.12), { size, color: glow, life: 9, axis: X, side: Z });
  }

  /** Light that gathers toward a point before something big. Call it every frame. */
  gather(at: THREE.Vector3, size: number, color: THREE.Vector3, t: number, dt: number) {
    if (Math.random() < dt * 46) { const d = scatter(); this.s.emit('spark', at.clone().addScaledVector(d, size * 3), { size: 0.09 + size * 0.03, color, life: 0.26, vel: d.multiplyScalar(-size * 11) }); }
    this.s.draw('orb', at, size * (0.3 + t * 0.9), color);
    this.s.draw('glow', at, size * (1 + t * 2.4), color, 0.35);
  }
}
