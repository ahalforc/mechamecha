import * as THREE from 'three';
import type { FxDef, PartTemplate } from '../model/builder.ts';
import { leaf, walk, type ResolvedNode } from './blueprint.ts';
import type { PartRegistry } from './registry.ts';
import type { BlueprintNode, JointDef, PartDef, Pose, SocketDef, Swing } from './types.ts';

/** Draw layers: opaque hull goes through the pixel shader, effects are added on top. */
export const LAYER = { hull: 0, fx: 1 } as const;

export interface Joint {
  def: JointDef;
  /** Displayed value, eased toward the target. */
  value: number;
  /** Accumulated spin and recoil, never part of the pose. */
  spin: number;
  kick: number;
  fireSpeed: number;
  bone: Bone;
  inst: Instance;
}

export interface Bone {
  object: THREE.Object3D;
  rest: THREE.Matrix4;
  joint?: Joint;
  mesh?: THREE.Mesh;
}

export interface FxMount { def: FxDef; object: THREE.Object3D; inst: Instance; bone: Bone }

/** A part mounted on the unit. */
export interface Instance {
  path: string;
  def: PartDef;
  node: BlueprintNode;
  socket?: SocketDef;
  parent?: Instance;
  children: Instance[];
  /** 1..255, written into the G-buffer for picking and outlines. */
  index: number;
  /** Row in the palette texture. 0 is the unit livery. */
  row: number;
  side: 'L' | 'R' | '';
  /** The arm, leg or sponson this belongs to: the outermost mirrored part above it, or the part itself. */
  limb?: Instance;
  /** The tail this belongs to, if any: the outermost part on a socket that `trails`. */
  trail?: Instance;
  /** Degrees a trailing part is swung up to stay off the deck. */
  raise: number;
  /** For a limb in the middle of a cut: 1 while the blade comes through, 0 while it winds up. Decides how bright its trail is. */
  edge?: number;
  object: THREE.Object3D;
  bones: Bone[];
  joints: Joint[];
  fx: FxMount[];
  template: PartTemplate;
  sockets: { def: SocketDef; path: string; object: THREE.Object3D; filled: boolean }[];
}

export interface UnitInput {
  pose: Pose;
  time: number;
  /** 0..1 combat mode blend target. */
  deploy: number;
  firing: boolean;
  aim: THREE.Vector3 | null;
  /** Parts of these kinds define where the ground is. */
  groundKinds: readonly string[];
  idle: boolean;
  floorY: number;
}

const RAD = Math.PI / 180;
const Z = new THREE.Vector3(0, 0, 1);
const tmpM = new THREE.Matrix4();
const tmpR = new THREE.Matrix4();
const tmpV = new THREE.Vector3();
const tmpA = new THREE.Vector3();
const tmpB = new THREE.Vector3();
const corner = new THREE.Vector3();

const LEVEL = [0, 0, 0] as const;

/** The part of the input that decides how a unit stands. */
type Stand = Pick<UnitInput, 'pose' | 'groundKinds'>;

/** Stops at the limits of a joint. One that goes all the way round has none. */
const within = (d: JointDef, v: number) => (d.max - d.min < 360 ? Math.min(d.max, Math.max(d.min, v)) : v);
const damp = (a: number, b: number, rate: number, dt: number) => b + (a - b) * Math.exp(-rate * dt);

/** Brings an angle into -180..180. */
const wrap = (v: number) => v - 360 * Math.round(v / 360);

/** Which two keys a moment lies between, and how far along. */
function between(at: readonly number[] | undefined, n: number, k: number): [i: number, t: number] {
  if (!at) { const x = k * (n - 1), i = Math.min(n - 2, Math.floor(x)); return [i, x - i]; }
  let i = 0;
  while (i < n - 2 && k >= at[i + 1]!) i++;
  return [i, Math.min(1, Math.max(0, (k - at[i]!) / Math.max(1e-4, at[i + 1]! - at[i]!)))];
}

/** Seconds a limb takes to join a cut, and to leave it again. */
const JOIN = 0.05, LEAVE = 0.13;

interface Cut { swing: Swing; age: number; limb: Instance | null; side: Instance['side']; flows: boolean; /** How the unit was still turned when it began. */ from: readonly number[] }

/** The live scene-graph of a blueprint: bones, joints, sockets and effect mounts. */
export class Unit {
  readonly object = new THREE.Group();
  instances: Instance[] = [];
  byPath = new Map<string, Instance>();
  deploy = 0;
  private lift = 0;
  /** Keeps the body at its height while a limb is being pulled. Let go and it finds its feet again. */
  pinned = false;
  /** Degrees added by `pose.plant`. */
  private bend = 0;
  private attitude: [number, number, number] = [0, 0, 0];
  /** 0..1: how far the lower body is kept level, for units that stand on more than two legs. */
  private poise = 0;
  /** Height of the body in the hovering pose it was worked out for, with weapons folded and unfolded. */
  private hover: { pose: Pose; y: readonly [number, number] } | null = null;
  private settled = false;
  /** What FIRE does with blades, taken in turn. */
  swings: readonly Swing[] = [];
  private strokes = 0;
  /** Cuts in progress, by limb, the newest one last. */
  private cuts = new Map<Instance | null, Cut>();
  /** Degrees that a cut has turned the whole unit by. */
  private whirl: [number, number, number] = [0, 0, 0];
  /** Kinds of limb that there are more than two of. Nothing written for two legs suits them. */
  private crowd = new Set<string>();

  constructor(private registry: PartRegistry) {
    this.object.matrixAutoUpdate = false;
    this.object.matrixWorldAutoUpdate = false;
  }

  /** Rebuilds the tree, carrying joint state over so edits do not make the unit twitch. */
  rebuild(root: ResolvedNode, material: THREE.Material, rowOf: (n: ResolvedNode) => number) {
    const before = new Map<string, Joint>();
    for (const i of this.instances) for (const j of i.joints) before.set(`${i.path}:${j.def.channel}`, j);
    const raised = new Map(this.instances.map((i) => [i.path, i.raise]));
    this.object.clear();
    this.instances = [];
    this.byPath.clear();
    this.cuts.clear();
    this.hover = null;
    let index = 1;
    for (const n of walk(root)) {
      const parent = n.path === '' ? undefined : this.byPath.get(n.path.slice(0, Math.max(0, n.path.length - leaf(n.path).length - 1)));
      const mount = parent?.sockets.find((s) => s.path === n.path);
      if (n.path !== '' && !mount) continue;
      const inst = this.instantiate(n, Math.min(index++, 255), rowOf(n), material, before, parent);
      inst.raise = raised.get(n.path) ?? 0;
      (mount?.object ?? this.object).add(inst.object);
      parent?.children.push(inst);
      this.instances.push(inst);
      this.byPath.set(n.path, inst);
    }
    const limbs = this.instances.filter((i) => i.limb === i).map((i) => i.def.kind);
    this.crowd = new Set(limbs.filter((k) => limbs.filter((x) => x === k).length > 2));
  }

  private instantiate(n: ResolvedNode, index: number, row: number, material: THREE.Material, before: Map<string, Joint>, parent?: Instance): Instance {
    const def = this.registry.get(n.node.part)!;
    const template = this.registry.template(n.node.part, n.node.params);
    // The outermost marker decides: a left-named socket on a right arm is still on the right.
    const side = (/\.([LR])\b/.exec(n.path)?.[1] ?? '') as Instance['side'];
    const inst: Instance = {
      path: n.path, def, node: n.node, children: [], index, row, side, template, raise: 0,
      object: fixed(new THREE.Group()), bones: [], joints: [], fx: [], sockets: [],
      ...(n.socket ? { socket: n.socket } : {}), ...(parent ? { parent } : {}),
    };
    const limb = parent?.limb ?? (n.socket?.pair ? inst : undefined);
    if (limb) inst.limb = limb;
    const trail = parent?.trail ?? (n.socket?.trails ? inst : undefined);
    if (trail) inst.trail = trail;
    for (const t of template.bones) {
      const object = fixed(new THREE.Object3D());
      object.matrix.copy(t.matrix);
      const bone: Bone = { object, rest: t.matrix };
      if (t.joint) {
        const old = before.get(`${n.path}:${t.joint.channel}`);
        const joint: Joint = {
          def: t.joint, bone, inst,
          value: old?.value ?? t.joint.rest, spin: old?.spin ?? 0, kick: 0, fireSpeed: old?.fireSpeed ?? 0,
        };
        bone.joint = joint;
        inst.joints.push(joint);
      }
      if (t.geometry) {
        const mesh = new THREE.Mesh(t.geometry, material);
        mesh.matrixAutoUpdate = false;
        mesh.matrixWorldAutoUpdate = false;
        mesh.frustumCulled = false;
        mesh.userData.inst = inst;
        mesh.userData.bone = bone;
        object.add(mesh);
        bone.mesh = mesh;
      }
      (t.parent < 0 ? inst.object : inst.bones[t.parent]!.object).add(object);
      inst.bones.push(bone);
    }
    for (const s of template.sockets) {
      const object = fixed(new THREE.Object3D());
      object.matrix.copy(s.matrix);
      inst.bones[s.bone]!.object.add(object);
      const path = n.path ? `${n.path}/${s.def.id}` : s.def.id;
      inst.sockets.push({ def: s.def, path, object, filled: !!n.sockets.find((x) => x.def.id === s.def.id)?.child });
    }
    for (const f of template.fx) {
      const object = fixed(new THREE.Object3D());
      object.matrix.copy(f.matrix);
      inst.bones[f.bone]!.object.add(object);
      inst.fx.push({ def: f.def, object, inst, bone: inst.bones[f.bone]! });
    }
    return inst;
  }

  /** Advances joints, aiming, recoil and grounding, then refreshes all world matrices. */
  update(dt: number, s: UnitInput) {
    const { pose, groundKinds, floorY } = s, { plant } = pose;
    if (!pose.grounded && !this.pinned && this.hover?.pose !== pose) this.hover = { pose, y: [this.hoverHeight(s, 0), this.hoverHeight(s, 1)] }; // borrows the bones, so it comes first
    this.deploy = damp(this.deploy, s.deploy, 5, dt);
    const loop = s.idle ? pose.loop?.(s.time) : undefined;
    const ease = this.settled ? pose.ease ?? 9 : 1e6;
    for (const i of this.instances) if (i.limb === i) delete i.edge;
    for (const [limb, cut] of this.cuts) if ((cut.age += dt) > cut.swing.time) this.cuts.delete(limb); else this.whet(cut);

    const extra = loop?.attitude ?? LEVEL;
    for (let i = 0; i < 3; i++) this.attitude[i] = damp(this.attitude[i]!, (pose.attitude ?? LEVEL)[i]! + extra[i]!, ease, dt);
    this.turn(dt);
    this.place(this.lift, this.attitude, this.whirl);
    this.lay((j) => this.solveJoint(j, dt, ease, s, loop?.joints));

    const leg = this.instances.find((i) => i.limb === i && groundKinds.includes(i.def.kind)), crawler = !!leg && this.crawls(leg, s);
    this.poise = damp(this.poise, crawler ? 1 : 0, ease, dt);
    if (leg && this.poise > 0.001) this.level(leg, this.poise);

    // Standing, height is measured from the lowest foot. Without feet it is measured from the origin.
    const low = pose.grounded ? this.lowest((i) => groundKinds.includes(i.def.kind)) : Infinity;
    const hover = this.hover && this.hover.y[0] + (this.hover.y[1] - this.hover.y[0]) * this.deploy;
    const flips = Math.max(Math.abs(wrap(this.whirl[0])), Math.abs(wrap(this.whirl[2]))) > 30; // the feet say nothing about where the ground is
    const want = this.pinned || flips ? this.lift : (hover !== null && !pose.grounded ? hover : Number.isFinite(low) ? this.lift + floorY - low : floorY) + (loop?.height ?? 0);
    if (plant && !crawler && !this.pinned) {
      const side = (l: 'L' | 'R') => this.lowest((i) => groundKinds.includes(i.def.kind) && i.side === l), gap = side(plant.side) - side(plant.side === 'L' ? 'R' : 'L');
      // About 28 degrees of thigh per unit of height, approached over a few frames.
      if (Number.isFinite(gap)) this.bend = Math.min(50, Math.max(-50, this.bend + gap * 28 * Math.min(0.6, dt * 8)));
    } else if (!this.pinned) this.bend = damp(this.bend, 0, ease, dt);
    const next = damp(this.lift, want, pose.grounded && this.settled ? 16 : ease, dt);
    const dy = next - this.lift;
    this.lift = next;
    if (dy !== 0) this.object.traverse((o) => { o.matrixWorld.elements[13]! += dy; });
    // Tails swing up from the root until they clear the deck, and sink back when there is room.
    for (const t of this.instances) if (t.trail === t) {
      const gap = floorY + 0.05 - this.lowest((i) => i.trail === t);
      if (Number.isFinite(gap)) t.raise = Math.min(100, Math.max(0, t.raise + gap * 14 * Math.min(0.6, dt * 8)));
    }
    this.settled = true;
  }

  /** Lights up the blades of a cut around the moments at which it comes through. */
  private whet({ swing, age, limb }: Cut) {
    if (!limb) { for (const i of this.instances) if (i.limb === i) i.edge ??= 0.25; return; }
    const near = Math.min(...[swing.hit].flat().map((h) => { const d = age - h * swing.time; return d < 0 ? -d / 0.07 : d / 0.13; })), edge = Math.min(1, Math.max(0, 2 - near));
    limb.edge = Math.max(limb.edge ?? 0, edge);
    if (swing.rest) for (const i of this.instances) if (i.limb === i && i !== limb && i.def.kind === limb.def.kind && !this.cuts.has(i)) i.edge = edge;
  }

  /** Follows the newest cut that turns the whole unit, or finds the short way back once it is over. */
  private turn(dt: number) {
    const { whirl } = this;
    let cut: Cut | undefined;
    for (const c of this.cuts.values()) if (c.swing.turn) cut = c;
    if (!cut) { for (let i = 0; i < 3; i++) whirl[i] = damp(wrap(whirl[i]!), 0, 11, dt); return; }
    const { swing: { turn, at, time }, age, side, from } = cut, [i, t] = between(at, turn!.length, age / time), left = Math.max(0, 1 - age / 0.12);
    for (let n = 0; n < 3; n++) { const a = turn![i]![n]!, b = turn![i + 1]![n]!; whirl[n] = (a + (b - a) * t) * (side === 'L' && n ? -1 : 1) + from[n]! * left; }
  }

  /** Puts the body at a height and an attitude, and turns it on from there. It spins around its own length, however far it is tipped over. */
  private place(y: number, attitude: readonly [number, number, number], whirl: readonly [number, number, number] = LEVEL) {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(attitude[0] * RAD, attitude[1] * RAD, attitude[2] * RAD, 'YXZ'));
    if (whirl[0] || whirl[1] || whirl[2]) q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(whirl[0] * RAD, whirl[1] * RAD, whirl[2] * RAD, 'XZY')));
    this.object.matrix.compose(tmpV.set(0, y, 0), q, tmpA.set(1, 1, 1));
    this.object.matrixWorld.copy(this.object.matrix);
  }

  /** Lays out every bone from the body outward, with the value given for each joint. */
  private lay(value: (j: Joint) => number) {
    for (const inst of this.instances) {
      if (inst.object.parent && inst.object.parent !== this.object) world(inst.object.parent);
      if (inst.trail === inst) inst.object.matrix.makeRotationX(inst.raise * RAD);
      world(inst.object);
      for (const bone of inst.bones) {
        if (bone.joint) {
          const { slide, axis } = bone.joint.def, v = value(bone.joint);
          if (slide) tmpR.makeTranslation(axis[0] * v, axis[1] * v, axis[2] * v);
          else tmpR.makeRotationAxis(tmpA.set(...axis).normalize(), v * RAD);
          bone.object.matrix.multiplyMatrices(bone.rest, tmpR);
        } else bone.object.matrix.copy(bone.rest);
        world(bone.object);
        if (bone.mesh) bone.mesh.matrixWorld.copy(bone.object.matrixWorld);
      }
      for (const f of inst.fx) world(f.object);
      for (const k of inst.sockets) world(k.object);
    }
  }

  /** Moves everything at once, without solving joints again. */
  private move(m: THREE.Matrix4) { this.object.traverse((o) => { o.matrixWorld.premultiply(m); }); }

  /** Turns the whole unit until the body that a leg hangs from is level, or part of the way. The upper body leans instead. */
  private level(leg: Instance, amount: number) {
    const up = tmpA.setFromMatrixColumn(leg.object.parent!.parent!.matrixWorld, 1).normalize();
    const full = new THREE.Quaternion().setFromUnitVectors(up, tmpB.set(0, 1, 0)), turn = tmpM.makeRotationFromQuaternion(new THREE.Quaternion().slerp(full, amount));
    const c = tmpV.setFromMatrixPosition(this.object.matrixWorld);
    this.move(turn.setPosition(c.clone().sub(c.clone().applyMatrix4(turn))));
  }

  /** Takes over joint angles set by hand, without rebuilding anything. */
  adopt(root: ResolvedNode) {
    for (const n of walk(root)) { const i = this.byPath.get(n.path); if (i) i.node = n.node; }
    this.hover = null;
  }

  /**
   * Height of the body in a hovering pose. The feet are measured as the pose holds them, or bending a leg by hand would
   * move the whole unit. What is set by hand only counts when it would go through the deck.
   */
  private hoverHeight(s: UnitInput, deploy: number) {
    const { pose, groundKinds, floorY } = s, height = pose.height ?? 0, foot = (i: Instance) => groundKinds.includes(i.def.kind);
    if (!this.instances.some(foot)) return height; // around its own middle
    const measure = (hands: boolean, which: (i: Instance) => boolean) => {
      const values = new Map<Joint, number>();
      const angle = (j: Joint): number => {
        const known = values.get(j);
        if (known !== undefined) return known;
        values.set(j, j.def.rest); // in case two joints follow each other
        const v = within(j.def, this.settle(j, s, hands ? j.inst.node.joints?.[j.def.channel] : undefined, deploy, angle));
        values.set(j, v);
        return v;
      };
      this.place(0, pose.attitude ?? LEVEL);
      this.lay(angle);
      return this.lowest(which);
    };
    const low = Math.min(measure(false, foot) - height, measure(true, (i) => !i.trail) - 0.15);
    return Number.isFinite(low) ? floorY - low : height;
  }

  /** Jump straight to the target pose on the next update. */
  snap() { this.settled = false; }

  /** Lunges and kneeling are written for two legs. With more, the legs keep their own stance. */
  private crawls(i: Instance, { pose, groundKinds }: Stand) {
    return !!pose.plant && !!i.limb && groundKinds.includes(i.def.kind) && this.instances.filter((o) => o.limb === o && groundKinds.includes(o.def.kind)).length > 2;
  }

  /** Where a pose puts a joint, before hands, combat mode or a sword cut have their say. */
  stance(j: Joint, s: Stand) {
    const { channel, rest } = j.def, { side } = j.inst, { joints, plant } = s.pose;
    if (this.crawls(j.inst, s)) return rest;
    return (joints[`${side}.${channel}`] ?? joints[channel] ?? rest) + (plant?.side === side ? this.bend * (plant.channels[channel] ?? 0) : 0);
  }

  /** Where a joint comes to rest: set by hand or by the pose, led by another joint, and unfolded for combat. */
  private settle(j: Joint, s: Stand, byHand: number | undefined, deploy: number, value: (src: Joint) => number) {
    const d = j.def, src = d.follow && j.inst.joints.find((o) => o.def.channel === d.follow![0]);
    const at = src ? d.rest + value(src) * d.follow![1] : byHand ?? this.stance(j, s);
    return d.deploy !== undefined && byHand === undefined && !s.pose.holds?.includes(d.channel) ? at + (d.deploy - at) * deploy : at;
  }

  /** Moves a joint on by one step. Returns its value with spin and recoil. */
  private solveJoint(j: Joint, dt: number, ease: number, s: UnitInput, loop?: Record<string, number>) {
    const d = j.def, byHand = j.inst.node.joints?.[d.channel];
    let target = this.settle(j, s, byHand, this.deploy, (src) => src.value);
    let rate = ease;
    const { bearing } = s.pose;
    if (d.aim && s.aim) {
      target = this.turnToward(j, tmpB.copy(s.aim).applyMatrix4(this.socketFrame(j)));
      rate = Math.min(ease, 5);
    } else if (d.aim === 'yaw' && bearing !== undefined && byHand === undefined) {
      // By position, not by name: a row of turrets on the centre line all fires the same way.
      const e = this.object.matrixWorld.elements, at = tmpV.setFromMatrixPosition(j.bone.object.parent!.matrixWorld);
      const a = bearing * RAD * ((at.x - e[12]!) * e[0]! + (at.y - e[13]!) * e[1]! + (at.z - e[14]!) * e[2]! < -0.4 ? -1 : 1);
      target = this.turnToward(j, tmpB.set(Math.sin(a), 0, Math.cos(a)).transformDirection(this.object.matrixWorld).transformDirection(this.socketFrame(j)));
      rate = Math.min(ease, 5);
    }
    const led = this.cuts.size ? this.cutOf(j) : undefined;
    if (led) {
      const { cut: { swing: { time, at, relative }, age, flows }, keys, flip } = led, [i, t] = between(at, keys.length, age / time);
      const want = (keys[i]! + (keys[i + 1]! - keys[i]!) * t) * flip + (relative ? target : 0);
      // A cut that follows another one starts from wherever that one left the arm.
      target += (want - target) * Math.min(1, flows ? 1 : age / JOIN, (time - age) / Math.min(LEAVE, time * 0.3));
      rate = Math.max(ease, 70);
    }
    target += loop?.[`${j.inst.side}.${d.channel}`] ?? loop?.[d.channel] ?? 0;
    if (s.idle && d.sway) target += Math.sin((s.time * d.sway[1] + (d.sway[2] ?? 0)) * Math.PI * 2) * d.sway[0];
    j.value = damp(j.value, within(d, target), rate, dt);

    j.fireSpeed = damp(j.fireSpeed, s.firing ? (d.fireSpin ?? 0) : 0, 4, dt);
    if (d.spin || j.fireSpeed) j.spin = (j.spin + ((d.spin ?? 0) + j.fireSpeed) * dt) % 360;
    j.kick = damp(j.kick, 0, 9, dt);

    return j.value + j.spin + j.kick;
  }

  /** World space to the frame a joint turns in. */
  private socketFrame(j: Joint) { return tmpM.multiplyMatrices(j.bone.object.parent!.matrixWorld, j.bone.rest).invert(); }

  /** Angle that turns +Z toward a point or direction given in the joint's own frame. */
  private turnToward(j: Joint, p: THREE.Vector3) {
    const d = j.def, a = tmpA.set(...d.axis);
    const pz = Z.clone().addScaledVector(a, -a.z).normalize();
    const pp = p.addScaledVector(a, -p.dot(a)).normalize();
    const angle = Math.atan2(tmpV.crossVectors(pz, pp).dot(a), pz.dot(pp)) / RAD;
    return d.max - d.min >= 360 ? j.value + ((((angle - j.value) % 360) + 540) % 360) - 180 : angle;
  }

  /** The cut that moves this joint, and how: that of its own limb, or the newest one that has something to say about it. */
  private cutOf(j: Joint) {
    const { def: { channel, axis }, inst: { limb, side } } = j;
    let led: { cut: Cut; keys: readonly number[]; flip: number } | undefined;
    for (const cut of this.cuts.values()) {
      const { swing: { limb: own, body, rest } } = cut, mine = !!limb && limb === cut.limb;
      const keys = !limb ? body?.[channel] : mine ? own[channel] : rest && !this.crowd.has(limb.def.kind) ? rest[`${cut.side === 'L' ? (side === 'L' ? 'R' : 'L') : side}.${channel}`] ?? rest[channel] : undefined;
      if (keys) led = { cut, keys, flip: !limb && cut.side === 'L' && !axis[0] ? -1 : 1 };
      if (keys && mine) break;
    }
    return led;
  }

  /** Lets a limb follow a swing. Without a limb, everything but `limb` of it is played. */
  act(swing: Swing, limb: Instance | null, side: Instance['side'] = limb?.side ?? '') {
    const flows = this.cuts.delete(limb); // so that the newest cut is last
    this.cuts.set(limb, { swing, age: 0, limb, side, flows, from: this.whirl.map(wrap) });
  }

  /** Drops what is left of a swing, or of all of them. Joints and body find their way back by themselves. */
  still(limb?: Instance | null) { if (limb === undefined) this.cuts.clear(); else this.cuts.delete(limb); }

  /** Is the limb that holds this blade still in the middle of a cut, its own or one that the other hand leads? */
  busy({ inst: { limb } }: FxMount) {
    for (const { swing, age, limb: by } of this.cuts.values()) {
      if (by === limb || whole(swing) ? age < swing.time * 0.8 : by && by.def.kind === limb?.def.kind && Object.keys(swing.rest ?? {}).some((k) => k.replace(/^[LR]\./, '') in swing.limb)) return true;
    }
    return false;
  }

  /** Swings the limb that holds a blade: `swing`, or the next one that suits it. Returns the seconds until the blade comes through, for each time it does. */
  strike(blade: FxMount, swing?: Swing): number[] {
    const { def: { style }, inst: { limb, side } } = blade, suits = swing ? [swing] : this.swings.filter((s) => !s.style || s.style === style), next = suits[this.strokes++ % suits.length];
    if (!next || (!limb && !whole(next))) return [0];
    this.act(next, (!whole(next) && limb) || null, side);
    return (typeof next.hit === 'number' ? [next.hit] : next.hit).map((k) => k * next.time);
  }

  /** Kicks every recoil joint between a muzzle and the root of its part, so twin barrels can alternate. */
  recoil(muzzle: FxMount) {
    let bone: Bone | undefined = muzzle.bone;
    while (bone) {
      const j: Joint | undefined = bone.joint;
      if (j?.def.recoil) j.kick = j.def.recoil;
      const up: THREE.Object3D | null = bone.object.parent;
      bone = muzzle.inst.bones.find((b) => b.object === up);
    }
  }

  /** Height of the lowest real vertex. Bounding boxes only decide which few bones are worth scanning. */
  private lowest(which: (i: Instance) => boolean) {
    const bones = this.instances.filter(which)
      .flatMap((i) => i.bones.flatMap((b) => (b.mesh ? [{ mesh: b.mesh, low: boxCorners(b.mesh, (p) => p.y) }] : [])))
      .sort((a, b) => a.low - b.low);
    let best = Infinity;
    for (const { mesh, low } of bones) {
      if (low >= best) break;
      const p = mesh.geometry.getAttribute('position').array, m = mesh.matrixWorld.elements;
      for (let i = 0; i < p.length; i += 3) best = Math.min(best, m[1]! * p[i]! + m[5]! * p[i + 1]! + m[9]! * p[i + 2]! + m[13]!);
    }
    return best;
  }

  /** World-space bounds of a part, optionally with everything mounted on it. */
  bounds(path = '', deep = true): THREE.Sphere {
    const box = new THREE.Box3().setFromPoints(this.corners(path, deep));
    if (box.isEmpty()) return new THREE.Sphere(new THREE.Vector3(), 1);
    return box.getBoundingSphere(new THREE.Sphere());
  }

  /** World-space corners of every bone's bounding box. */
  corners(path = '', deep = true): THREE.Vector3[] {
    const out: THREE.Vector3[] = [];
    const visit = (i: Instance) => {
      for (const b of i.bones) if (b.mesh) boxCorners(b.mesh, (p) => { out.push(p.clone()); return 0; });
      if (deep) i.children.forEach(visit);
    };
    const start = this.byPath.get(path);
    if (start) visit(start);
    return out;
  }

  socketObject(path: string) {
    for (const i of this.instances) for (const s of i.sockets) if (s.path === path) return s.object;
    return undefined;
  }
}

/** A bite or a sweep of the tail moves all of a unit, and leaves nothing to the limb that carries the blade. */
const whole = (s: Swing) => !Object.keys(s.limb).length;

function fixed<T extends THREE.Object3D>(o: T): T {
  o.matrixAutoUpdate = false;
  o.matrixWorldAutoUpdate = false;
  return o;
}

function world(o: THREE.Object3D) {
  if (o.parent) attach(o.matrixWorld, o.parent.matrixWorld, o.matrix);
  else o.matrixWorld.copy(o.matrix);
}

/**
 * `out = a * b` for matrices that turn, scale and move, as all of them do here. Their last row is always 0 0 0 1, and leaving
 * it out saves almost half of the work. A unit has hundreds of these in every frame.
 */
export function attach(out: THREE.Matrix4, a: THREE.Matrix4, b: THREE.Matrix4) {
  const p = a.elements, q = b.elements, o = out.elements;
  // Read before anything is written, so `out` may be one of the two.
  const a0 = p[0]!, a1 = p[1]!, a2 = p[2]!, a4 = p[4]!, a5 = p[5]!, a6 = p[6]!, a8 = p[8]!, a9 = p[9]!, a10 = p[10]!, tx = p[12]!, ty = p[13]!, tz = p[14]!;
  for (let i = 0; i < 16; i += 4) {
    const x = q[i]!, y = q[i + 1]!, z = q[i + 2]!;
    o[i] = a0 * x + a4 * y + a8 * z; o[i + 1] = a1 * x + a5 * y + a9 * z; o[i + 2] = a2 * x + a6 * y + a10 * z; o[i + 3] = 0;
  }
  o[12]! += tx; o[13]! += ty; o[14]! += tz; o[15] = 1;
}

function boxCorners(mesh: THREE.Mesh, fn: (p: THREE.Vector3) => number) {
  const { min, max } = mesh.geometry.boundingBox!;
  let low = Infinity;
  for (let i = 0; i < 8; i++) {
    corner.set(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z).applyMatrix4(mesh.matrixWorld);
    low = Math.min(low, fn(corner));
  }
  return low;
}

/* -------------------------------------- puppet ----------------------------------- */

/** Joints a drag can turn. The others move by themselves or in a straight line, and have sliders in RIG. */
export const pullable = (d: Joint['def']) => !d.hidden && !d.slide && !d.spin && !d.follow && d.max > d.min;

/**
 * Drags a point on the unit toward a target by turning the joints above it (cyclic
 * coordinate descent, honouring joint limits). Returns the new joint values, keyed
 * by part path and channel, for the caller to store in the blueprint.
 *
 * A drag moves the whole limb it grabs (up to the socket that has a mirrored twin), so
 * pulling a hand swings the shoulder but never drags the torso along.
 */
export function pullToward(grabbed: Bone, inst: Instance, grabWorld: THREE.Vector3, target: THREE.Vector3) {
  const chain: Joint[] = [];
  const { limb } = inst;
  let i: Instance | undefined = inst;
  let bone: Bone | undefined = grabbed;
  let inside = !!limb;
  const more = () => chain.length < (inside ? 8 : 4);
  while (i && more()) {
    while (bone && more()) {
      if (bone.joint && pullable(bone.joint.def)) chain.push(bone.joint);
      const up: THREE.Object3D | null = bone.object.parent;
      bone = i.bones.find((b) => b.object === up);
    }
    const socket: THREE.Object3D | null = i.object.parent;
    if (i === limb) inside = false;
    i = i.parent;
    bone = i?.bones.find((b) => b.object === socket?.parent);
  }
  const end = grabWorld.clone();
  const out: { path: string; channel: string; value: number }[] = [];
  const values = new Map(chain.map((j) => [j, j.value]));
  for (let pass = 0; pass < 3; pass++) {
    for (const j of chain) {
      const m = j.bone.object.matrixWorld;
      const origin = tmpV.setFromMatrixPosition(m).clone();
      const axis = tmpA.set(...j.def.axis).transformDirection(m).clone();
      const flip = m.determinant() < 0 ? -1 : 1;
      const a = end.clone().sub(origin), b = target.clone().sub(origin);
      a.addScaledVector(axis, -a.dot(axis));
      b.addScaledVector(axis, -b.dot(axis));
      if (a.length() < 0.05 || b.length() < 0.05) continue;
      let angle = Math.atan2(tmpB.crossVectors(a, b).dot(axis), a.dot(b)) / RAD * flip;
      const was = values.get(j)!;
      const now = Math.min(j.def.max, Math.max(j.def.min, was + angle * 0.7));
      angle = now - was;
      values.set(j, now);
      end.sub(origin).applyAxisAngle(axis, angle * RAD * flip).add(origin);
    }
  }
  for (const [j, value] of values) {
    if (Math.abs(value - j.value) > 0.05) out.push({ path: j.inst.path, channel: j.def.channel, value });
  }
  return out;
}
