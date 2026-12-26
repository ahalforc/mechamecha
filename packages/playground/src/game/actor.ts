import * as THREE from 'three';
import type { PartRegistry, Pose, ResolvedNode, Swing } from '#engine';
import { Unit, type Instance, type Joint } from '../engine/assembly/unit.ts';
import { FxSystem, type FxFrame } from '../engine/render/fx.ts';
import { ROW, type Light, type View } from './view.ts';

const inverse = new THREE.Matrix4(), aimed = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);

export interface Drive {
  deploy: number;
  /** Point in the world that heads and turrets turn to. */
  aim: THREE.Vector3 | null;
  throttle: number;
  power: number;
  idle: boolean;
}

/**
 * A unit that can be anywhere. The engine poses a unit around the origin, because an editor never needs it elsewhere. So
 * each step solves the joints there and then carries the finished matrices over to where the unit stands.
 */
export class Actor {
  readonly unit: Unit;
  readonly fx: FxSystem;
  readonly pos = new THREE.Vector3();
  yaw = 0;
  /** World matrix of the ground point under the unit. */
  readonly matrix = new THREE.Matrix4();
  /** Changed from outside every frame. The engine eases the joints toward it. */
  readonly pose: Pose = { id: 'live', name: '', joints: {}, grounded: false, attitude: [0, 0, 0] };
  groundKinds: readonly string[] = [];
  private rows: number[] = [];
  private tint = 0;
  private frame!: FxFrame;

  constructor(private view: View, registry: PartRegistry, swings: readonly Swing[] = []) {
    this.unit = new Unit(registry);
    this.unit.swings = swings;
    this.fx = new FxSystem(view.shared, view.palette);
    view.scene.add(this.unit.object);
  }

  /** `prepare` can add to the finished unit before its effects are made. */
  build(root: ResolvedNode, rowOf: (n: ResolvedNode) => number, o: { wild?: boolean; index?: number; prepare?: (unit: Unit) => void } = {}) {
    this.unit.instances = []; // or it would keep the joint angles of the previous build
    this.unit.rebuild(root, this.view.shared.hull, rowOf);
    for (const i of this.unit.instances) {
      if (o.index) i.index = o.index;
      if (o.wild) (i as Instance & { wild?: boolean }).wild = true;
      for (const b of i.bones) if (b.mesh) b.mesh.frustumCulled = true; // a world has things behind the camera
    }
    o.prepare?.(this.unit);
    this.fx.attach(this.unit);
    this.rows = this.unit.instances.map((i) => i.row);
    this.tint = 0;
    this.unit.snap();
    this.unit.object.visible = true;
  }

  joint(channel: string): Joint | undefined {
    for (const i of this.unit.instances) for (const j of i.joints) if (j.def.channel === channel) return j;
    return undefined;
  }

  /** Blinks the whole unit in one colour for a moment. */
  flash(seconds: number, row: number = ROW.flash) {
    this.tint = seconds;
    for (const i of this.unit.instances) i.row = row;
  }

  update(dt: number, time: number, d: Drive) {
    if (this.tint > 0 && (this.tint -= dt) <= 0) this.unit.instances.forEach((i, n) => { i.row = this.rows[n]!; });
    this.matrix.compose(this.pos, q.setFromAxisAngle(up, this.yaw), one);
    const aim = d.aim && aimed.copy(d.aim).applyMatrix4(inverse.copy(this.matrix).invert());
    this.unit.update(dt, { pose: this.pose, time, deploy: d.deploy, firing: false, aim, groundKinds: this.groundKinds, idle: d.idle, floorY: 0 });
    this.unit.object.traverse((o) => { o.matrixWorld.premultiply(this.matrix); });
    this.frame = { time, dt, throttle: d.throttle, power: d.power, deploy: this.unit.deploy, firing: false, camera: this.view.camera, aim: null };
    this.fx.update(this.frame, this.unit);
  }

  lights(): Light[] { return this.frame ? this.fx.lights(this.frame) : []; }

  /** Barrels turn while they fire. The engine does this by itself in the editor, where FIRE drives everything at once. */
  spinUp(instances: Iterable<Instance>, dt: number) {
    for (const i of instances) for (const j of i.joints) if (j.def.fireSpin) j.fireSpeed += (j.def.fireSpin - j.fireSpeed) * (1 - Math.exp(-10 * dt));
  }

  dispose() {
    this.view.scene.remove(this.unit.object);
  }
}
