import * as THREE from 'three';
import type { PartRegistry, ResolvedNode, Swing } from '#engine';
import type { Instance, Unit } from '../engine/assembly/unit.ts';
import { FxSystem, type FxFrame } from '../engine/render/fx.ts';
import { Body } from './body.ts';
import { ROW, type Coat, type Coated, type Light, type View } from './view.ts';

export interface Drive {
  deploy: number;
  /** Point in the world that heads and turrets turn to. */
  aim: THREE.Vector3 | null;
  throttle: number;
  power: number;
  idle: boolean;
}

/** A body with its paint and its lights: what the players see. */
export class Actor extends Body {
  readonly fx: FxSystem;
  private rows: number[] = [];
  private tint = 0;
  private frame!: FxFrame;
  /** Has the last word on where bones are, before the lights are put on them. A swarm sends its drones out with it. */
  after: ((dt: number) => void) | null = null;

  constructor(private view: View, registry: PartRegistry, swings: readonly Swing[] = []) {
    super(registry, swings);
    this.fx = new FxSystem(view.shared, view.palette);
    view.scene.add(this.unit.object);
  }

  /**
   * Without a `coat` it gets the plain look of the land and the small monsters. `prepare` can add to the finished unit
   * before its effects are made.
   */
  build(root: ResolvedNode, rowOf: (n: ResolvedNode) => number, o: { coat?: Coat; index?: number; prepare?: (unit: Unit) => void } = {}) {
    this.assemble(root, this.view.shared.hull, rowOf);
    for (const i of this.unit.instances) {
      if (o.index) i.index = o.index;
      if (o.coat) (i as Instance & Coated).coat = o.coat;
      for (const b of i.bones) if (b.mesh) b.mesh.frustumCulled = true; // a world has things behind the camera
    }
    o.prepare?.(this.unit);
    this.fx.attach(this.unit);
    this.rows = this.unit.instances.map((i) => i.row);
    this.tint = 0;
    this.unit.object.visible = true;
  }

  /** Blinks the whole unit in one colour for a moment. */
  flash(seconds: number, row: number = ROW.flash) {
    this.tint = seconds;
    for (const i of this.unit.instances) i.row = row;
  }

  update(dt: number, time: number, d: Drive) {
    if (this.tint > 0 && (this.tint -= dt) <= 0) this.unit.instances.forEach((i, n) => { i.row = this.rows[n]!; });
    this.stand(dt, time, d);
    this.after?.(dt);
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
    this.unit.instances = [];
    this.fx.attach(this.unit); // lets go of the effects
  }
}
