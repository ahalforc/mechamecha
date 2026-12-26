import * as THREE from 'three';
import type { FxMount, Instance } from '../engine/assembly/unit.ts';
import type { ExoPilot } from './exo.ts';
import type { Game } from './game.ts';

/** One gun in the air. */
interface Pod {
  inst: Instance;
  /** The innermost joint. All that can be seen of the gun hangs from it. */
  bone: THREE.Object3D;
  all: THREE.Object3D[];
  home: THREE.Vector3;
  live: boolean;
  seed: number;
  p: THREE.Vector3;
  v: THREE.Vector3;
  q: THREE.Quaternion;
  /** Seconds since its last shot. */
  fired: number;
}

/** Stiffness and loss of what holds a gun in its place, and how much of the speed of the exo it knows about in advance. The rest is what makes it trail. */
const HOLD = 230, LOSS = 22, KNOWS = 0.94;
/** They float further out than they are mounted in the editor, and are drawn larger, or nobody would see what is shooting there. */
const WIDE = 1.3, LARGE = 1.4;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const damp = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);
const goal = new THREE.Vector3(), size = new THREE.Vector3(), was = new THREE.Vector3(), dir = new THREE.Vector3(), ORIGIN = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const look = new THREE.Matrix4(), m = new THREE.Matrix4(), back = new THREE.Matrix4(), q = new THREE.Quaternion(), old = new THREE.Quaternion();

/**
 * The guns around an exo. Nothing holds them but the field of its core, so they come along on a spring: they fall behind in a
 * dash, swing around in a turn and spread out for a fight. Each one looks for the target by itself, whatever the suit is doing.
 */
export class Halo {
  readonly pods: Pod[];
  /** Where they shoot, and how long ago somebody wanted that. */
  readonly aim = new THREE.Vector3();
  since = 9;
  /** Which way the whole ring faces. */
  private yaw: number;
  private fresh = true;
  private color: THREE.Vector3;

  constructor(private g: Game, private pilot: ExoPilot) {
    this.pods = pilot.mounts.map(({ inst, home, live }, i) => {
      const bone = (inst.bones.at(-1) ?? inst).object, all: THREE.Object3D[] = [];
      inst.object.traverse((o) => { all.push(o); });
      return { inst, bone: inst.bones.find((b) => b.joint?.def.channel === 'gunRoll')?.object ?? bone, all, home, live, seed: (i * 0.618034 + 0.2) % 1, p: new THREE.Vector3(), v: new THREE.Vector3(), q: new THREE.Quaternion(), fired: 9 };
    });
    this.yaw = pilot.heading;
    this.color = pilot.coat.color('energy');
    // A gun that gets nothing also shows nothing.
    for (const { inst, live } of this.pods) if (!live) for (const f of inst.fx) f.object.visible = false;
    pilot.actor.after = (dt) => this.fly(dt);
  }

  /** Feeds a gun, or not. */
  fed(inst: Instance) { return this.pods.find((p) => p.inst === inst)?.live ?? true; }

  /** The shot pushes it back, and for a moment the line to the core lights up. */
  kick({ inst }: FxMount, size: number) {
    const pod = this.pods.find((p) => p.inst === inst);
    if (!pod) return;
    pod.fired = 0;
    pod.v.addScaledVector(dir.set(0, 0, 1).applyQuaternion(pod.q), -(1.6 + size * 5));
  }

  /** Runs after the suit has taken its pose. Puts every gun where it is by now, and all that hangs from it too. */
  private fly(dt: number) {
    const { pilot, g, aim } = this, { pos, vel, actor } = pilot, { sprites } = g.view, h = pilot.size.y, time = g.view.time, heart = pilot.center(new THREE.Vector3()).setY(pos.y + actor.raise * 0.6 + h * 0.66);
    this.since += dt;
    const hot = this.since < 1.1, fight = pilot.rooted > 0 || pilot.lunge > 0, { rush } = pilot;
    const want = hot ? Math.atan2(aim.x - pos.x, aim.z - pos.z) : pilot.heading, off = want - this.yaw;
    this.yaw += (off - Math.PI * 2 * Math.round(off / (Math.PI * 2))) * damp(hot ? 16 : 9, dt);
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw);
    for (const pod of this.pods) {
      const { home, live, p, v, seed } = pod, now = pod.bone.matrixWorld;
      now.decompose(was, old, size);
      pod.fired += dt;
      // In a hurry they close up behind it. With a blade out they make room. Aiming, they come forward.
      const x = home.x * (WIDE - 0.3 * rush * (hot ? 0.4 : 1) + (fight ? 0.3 : 0)), y = home.y + Math.sin(time * 1.7 + seed * 6.3) * 0.035 + (fight ? h * 0.12 : 0) - (live ? 0 : h * 0.16), z = home.z - h * (0.36 * rush + (fight ? 0.34 : 0)) + (hot && !fight ? h * 0.12 : 0);
      goal.set(pos.x + x * c + z * s, pos.y + actor.raise * 0.5 + y, pos.z - x * s + z * c);
      if (this.fresh || p.distanceTo(goal) > 9) { p.copy(goal); v.copy(vel); pod.q.setFromAxisAngle(UP, this.yaw); }
      const hold = live ? HOLD : HOLD * 0.3, loss = live ? LOSS : LOSS * 0.55, knows = live ? KNOWS : 0.9;
      for (let left = dt; left > 1e-6; left -= 1 / 120) {
        const k = Math.min(left, 1 / 120);
        v.x += ((goal.x - p.x) * hold - (v.x - vel.x * knows) * loss) * k; v.y += ((goal.y - p.y) * hold - (v.y - vel.y * knows) * loss) * k; v.z += ((goal.z - p.z) * hold - (v.z - vel.z * knows) * loss) * k;
        p.addScaledVector(v, k);
      }
      if (hot && live) dir.copy(aim).sub(p).normalize(); else dir.set(s + vel.x * 0.012, live ? clamp(vel.y * 0.012, -0.5, 0.5) : -1.1, c + vel.z * 0.012).normalize();
      q.setFromRotationMatrix(look.lookAt(dir, ORIGIN, UP));
      pod.q.slerp(q, damp(hot ? 24 : live ? 9 : 4, dt));
      m.compose(p, pod.q, size.multiplyScalar(LARGE)).multiply(back.copy(now).invert());
      for (const o of pod.all) o.matrixWorld.premultiply(m);

      // The line it lives on.
      if (live && pilot.actor.unit.object.visible) {
        const glow = Math.max(0, 1 - pod.fired * 5), beat = 0.5 + 0.5 * Math.sin(time * 5 + seed * 6.3), from = goal.copy(p).addScaledVector(dir.set(0, 0, -1).applyQuaternion(pod.q), 0.5 * Math.abs(size.x));
        sprites.draw('beam', heart, 0.016 + glow * 0.03, this.color, 0.8 - glow * 0.6 - beat * 0.12, from.sub(heart), undefined, seed);
      }
    }
    this.fresh = false;
  }
}
