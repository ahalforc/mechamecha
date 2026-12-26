import * as THREE from 'three';
import type { Actor } from './actor.ts';
import type { Effects } from './effects.ts';
import type { Coated, View } from './view.ts';
import type { World } from './world.ts';

interface Piece { mesh: THREE.Mesh; base: THREE.Matrix4; p: THREE.Vector3; v: THREE.Vector3; q: THREE.Quaternion; axis: THREE.Vector3; spin: number; r: number; age: number; life: number; trail: THREE.Vector3 | null }

const MOST = 320;
const turn = new THREE.Quaternion(), m = new THREE.Matrix4(), size = new THREE.Vector3();

/** What is left when something breaks: its own parts, each flying its own way. */
export class Debris {
  private live: Piece[] = [];
  constructor(private view: View, private world: World, private effects: Effects) {}

  /** `glow` leaves burning trails behind some of the pieces. */
  shatter(actor: Actor, vel: THREE.Vector3, force: number, glow: THREE.Vector3) {
    const all = actor.unit.instances.flatMap((i) => i.bones.flatMap((b) => (b.mesh ? [{ mesh: b.mesh, row: i.row, coat: (i as Coated).coat }] : [])));
    const mid = new THREE.Vector3(), centers = all.map(({ mesh }) => mesh.geometry.boundingBox!.getCenter(new THREE.Vector3()).applyMatrix4(mesh.matrixWorld));
    for (const c of centers) mid.addScaledVector(c, 1 / centers.length);
    all.forEach(({ mesh, row, coat }, i) => {
      if (this.live.length >= MOST) this.drop(this.live.shift()!);
      const p = centers[i]!, copy = new THREE.Mesh(mesh.geometry, this.view.shared.hull);
      copy.userData.inst = { index: 200 + (i % 48), row, coat };
      Object.assign(copy, { matrixAutoUpdate: false, matrixWorldAutoUpdate: false, frustumCulled: false });
      const v = p.clone().sub(mid).normalize().add(new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.9, Math.random() - 0.5)).multiplyScalar(force * (0.5 + Math.random())).addScaledVector(vel, 0.6);
      const piece: Piece = {
        mesh: copy, p, v, q: new THREE.Quaternion(), axis: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(), spin: 2 + Math.random() * 9,
        base: new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z).multiply(mesh.matrixWorld), r: mesh.geometry.boundingBox!.getSize(size).length() * 0.16, age: 0, life: 1.6 + Math.random() * 1.8, trail: i % 5 === 0 ? glow : null,
      };
      copy.matrixWorld.copy(mesh.matrixWorld);
      this.view.scene.add(copy);
      this.live.push(piece);
    });
  }

  private drop(p: Piece) { this.view.scene.remove(p.mesh); }

  update(dt: number) {
    this.live = this.live.filter((o) => {
      o.age += dt;
      if (o.age > o.life) { this.drop(o); return false; }
      o.v.y -= 30 * dt;
      o.p.addScaledVector(o.v, dt);
      const floor = this.world.height(o.p.x, o.p.z) + o.r;
      if (o.p.y < floor) {
        if (o.v.y < -9) this.view.sprites.emit('smoke', o.p, { size: 0.5 + o.r, grow: 2, color: this.effects.dust, life: 0.6, vel: { x: 0, y: 1.5, z: 0 } });
        o.p.y = floor; o.v.y *= -0.32; o.v.x *= 0.6; o.v.z *= 0.6; o.spin *= 0.5;
      }
      if (o.trail && Math.random() < dt * 26 && o.age < 1.4) this.view.sprites.emit('fire', o.p, { size: 0.35 + o.r * 0.6, grow: 0.4, color: o.trail, life: 0.4 });
      o.q.premultiply(turn.setFromAxisAngle(o.axis, o.spin * dt));
      const s = Math.min(1, (o.life - o.age) * 3);
      o.mesh.matrixWorld.compose(o.p, o.q, size.setScalar(s)).multiply(m.copy(o.base));
      return true;
    });
  }

  clear() { this.live.forEach((p) => this.drop(p)); this.live = []; }
}
