import * as THREE from 'three';
import type { PartRegistry, ResolvedNode } from '#engine';
import type { Instance, Unit } from '../engine/assembly/unit.ts';
import { FxSystem, type FxFrame } from '../engine/render/fx.ts';
import { Body } from './body.ts';
import type { Bony, Skin } from './skin.ts';
import { ROW, type Coat, type Coated, type Light, type View } from './view.ts';

/** Effects that share a shader are drawn one after the other. They only add light, so the order makes no difference to the picture. */
const turns = new Map<string, number>();
const turnOf = (kind: string) => { let n = turns.get(kind); if (n === undefined) turns.set(kind, (n = 1 + turns.size)); return n; };

const reach = new THREE.Sphere();
/** Parts on one side are the mirror image of those on the other. That follows from how they are mounted, a pose does not change it. */
const mirrored = (o: THREE.Object3D | null): boolean => !!o && o.matrix.determinant() < 0 !== mirrored(o.parent);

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
  /** What is drawn. The unit itself is not part of the scene, or every frame would walk through all of its bones and sockets, several times. */
  private skin: Skin | null = null;
  private readonly lamps = new THREE.Group();
  /** The lamps have not heard of this frame yet. Nobody tells them while they are out of sight. */
  private dim = false;
  private readonly last = new THREE.Vector3();
  /** Has the last word on where bones are, before the lights are put on them. A swarm sends its drones out with it. */
  after: ((dt: number) => void) | null = null;
  /** Comes after that: a weapon that has been thrown. */
  thrown: (() => void) | null = null;

  constructor(private view: View, registry: PartRegistry) {
    super(registry);
    this.fx = new FxSystem(view.shared, view.palette);
    this.lamps.matrixAutoUpdate = false;
    view.enter(this);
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
    }
    o.prepare?.(this.unit);
    this.fx.attach(this.unit);
    this.gather();
    this.dress(o.coat);
    this.rows = this.unit.instances.map((i) => i.row);
    this.tint = 0;
    this.unit.object.visible = true;
  }

  private dress(coat?: Coat) {
    const { instances } = this.unit, { skins } = this.view, old = this.skin;
    this.skin = skins.wrap(instances.flatMap((i) => i.bones.flatMap((b): Bony[] => (b.mesh ? [{ geometry: b.mesh.geometry, at: b.mesh.matrixWorld, who: i }] : []))), instances.flatMap((i) => i.bones.flatMap((b) => (b.mesh ? [mirrored(b.object)] : []))), coat);
    if (old) skins.drop(old);
    // They keep their place under the bone they shine from. This is only a list of them for drawing.
    this.lamps.children = instances.flatMap((i) => i.fx.filter((f) => f.object.children.length).map((f) => { f.object.traverse((x) => { x.renderOrder = turnOf(f.def.kind); }); return f.object; }));
  }

  get drawn() { return this.skin; }

  /** Decides what of it is drawn, once per frame and after everything has moved. `frustum` is null before anybody knows how big it is. */
  show(frustum: THREE.Frustum | null) {
    const { skin, lamps, unit: { object: { visible } } } = this;
    if (!skin) return;
    if (!frustum) { skin.mesh.visible = visible; return; }
    // Flames reach further than the hull.
    lamps.visible = visible && frustum.intersectsSphere(reach.set(skin.bounds.center, skin.bounds.radius * 1.5 + 6));
    if (lamps.visible && this.dim && this.frame) { this.dim = false; this.fx.update(this.frame, this.unit); }
  }

  /** It has not moved, only its map is another one. */
  settle() { this.last.copy(this.pos); }

  /** Blinks the whole unit in one colour for a moment. */
  flash(seconds: number, row: number = ROW.flash) {
    this.tint = seconds;
    for (const i of this.unit.instances) i.row = row;
  }

  update(dt: number, time: number, d: Drive) {
    if (this.tint > 0 && (this.tint -= dt) <= 0) this.unit.instances.forEach((i, n) => { i.row = this.rows[n]!; });
    this.fx.size.value = this.scale;
    this.stand(dt, time, d);
    this.after?.(dt);
    this.thrown?.();
    this.frame = { time, dt, throttle: d.throttle, power: d.power, deploy: this.unit.deploy, firing: false, camera: this.view.camera, aim: null };
    if (this.scale < 1 && dt > 0) this.frame.drift = this.pos.clone().sub(this.last).divideScalar(dt);
    this.last.copy(this.pos);
    this.dim = true;
  }

  /** The lamps, for the view to put into its scene. */
  get glow() { return this.lamps; }

  /** Lights do not know how big the body is that they sit on. */
  lights(): Light[] {
    if (!this.frame) return [];
    const list = this.fx.lights(this.frame);
    return this.scale < 1 ? list.map((l) => ({ ...l, radius: l.radius * this.scale * 1.7 })) : list;
  }

  /** Barrels turn while they fire. The engine does this by itself in the editor, where FIRE drives everything at once. */
  spinUp(instances: Iterable<Instance>, dt: number) {
    for (const i of instances) for (const j of i.joints) if (j.def.fireSpin) j.fireSpeed += (j.def.fireSpin - j.fireSpeed) * (1 - Math.exp(-10 * dt));
  }

  dispose() {
    this.view.leave(this);
    if (this.skin) this.view.skins.drop(this.skin);
    this.skin = null; this.lamps.children = [];
    this.unit.instances = [];
    this.fx.attach(this.unit); // lets go of the effects
  }
}
