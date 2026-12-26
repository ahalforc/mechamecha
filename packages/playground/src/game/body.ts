import * as THREE from 'three';
import type { PartRegistry, Pose, ResolvedNode } from '#engine';
import { Unit, attach, type Joint } from '../engine/assembly/unit.ts';

const inverse = new THREE.Matrix4(), aimed = new THREE.Vector3(), size = new THREE.Vector3(), place = new THREE.Vector3(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);

/**
 * A unit that can be anywhere. The engine poses a unit around the origin, because an editor never needs it elsewhere. So
 * each step solves the joints there and then carries the finished matrices over to where the unit stands.
 *
 * This much works without a screen, so the server uses it to know where the mouth of a monster is.
 */
export class Body {
  readonly unit: Unit;
  readonly pos = new THREE.Vector3();
  yaw = 0;
  scale = 1;
  /** Metres that it is shown above its ground point. A body that lies in the air has its feet where they are of no use for measuring. */
  raise = 0;
  /** World matrix of the ground point under the unit. */
  readonly matrix = new THREE.Matrix4();
  /** Changed from outside every frame. The engine eases the joints toward it. */
  readonly pose: Pose = { id: 'live', name: '', joints: {}, grounded: false, attitude: [0, 0, 0] };
  groundKinds: readonly string[] = [];

  constructor(registry: PartRegistry) { this.unit = new Unit(registry); }

  protected assemble(root: ResolvedNode, material: THREE.Material, rowOf: (n: ResolvedNode) => number) {
    this.unit.instances = []; // or it would keep the joint angles of the previous build
    this.unit.rebuild(root, material, rowOf);
    this.unit.snap();
    this.gather();
  }

  /** Everything in the unit that has a place in the world, in one list. Call it again after adding something. */
  protected gather() {
    const lamps = new Set(this.unit.instances.flatMap((i) => i.fx.flatMap((f) => f.object.children))); // these get their place later, from `FxSystem`
    const visit = (o: THREE.Object3D) => { if (lamps.has(o)) return; this.nodes.push(o); o.children.forEach(visit); };
    this.nodes = [];
    visit(this.unit.object);
  }
  private nodes: THREE.Object3D[] = [];

  joint(channel: string): Joint | undefined {
    for (const i of this.unit.instances) for (const j of i.joints) if (j.def.channel === channel) return j;
    return undefined;
  }

  /** `aim` is a point in the world that heads and turrets turn to. */
  stand(dt: number, time: number, o: { deploy: number; aim: THREE.Vector3 | null; idle: boolean }) {
    this.matrix.compose(place.copy(this.pos).setY(this.pos.y + this.raise), q.setFromAxisAngle(up, this.yaw), size.setScalar(this.scale));
    const aim = o.aim && aimed.copy(o.aim).applyMatrix4(inverse.copy(this.matrix).invert());
    this.unit.update(dt, { pose: this.pose, time, deploy: o.deploy, firing: false, aim, groundKinds: this.groundKinds, idle: o.idle, floorY: 0 });
    for (const o of this.nodes) attach(o.matrixWorld, this.matrix, o.matrixWorld);
  }
}

const NOTHING = new THREE.MeshBasicMaterial();

/** A body that nobody will ever see. */
export class Dummy extends Body {
  constructor(registry: PartRegistry, root: ResolvedNode) { super(registry); this.assemble(root, NOTHING, () => 0); }
}
