import * as THREE from 'three';
import { paintAt, parentPath, resolve, type ResolvedNode } from '../assembly/blueprint.ts';
import { PartRegistry } from '../assembly/registry.ts';
import type { Blueprint, Livery, PartDef, Pose, Swing } from '../assembly/types.ts';
import { LAYER, Unit, pullToward, type Bone, type FxMount, type Instance } from '../assembly/unit.ts';
import { FxSystem, type FxFrame } from '../render/fx.ts';
import { hasDeck } from '../render/shaders.ts';
import { PaletteTexture } from '../render/palette.ts';
import { DEFAULT_LOOK, PixelPipeline, RenderShared, type FrameInput, type Look } from '../render/pipeline.ts';
import { DecalAtlas, makePanelTexture } from '../render/textures.ts';
import { CameraRig, type Angle } from './camera.ts';
import { Scout } from './scout.ts';

export interface StageConfig {
  registry: PartRegistry;
  /** Rough radius of a unit. Sets the scale of outlines, occlusion and the deck. */
  scale: number;
  floorY: number;
  groundKinds: readonly string[];
  panelScale: number;
  /** Camera angle for catalogue pictures, by part kind: [yaw, pitch] in degrees. Drives look best from behind, keels from below. */
  thumbViews: Record<string, readonly [number, number]>;
  /** Cuts that FIRE plays for blades, taken in turn. */
  swings: readonly Swing[];
  /** Radius of the ring on the deck and size of its grid cells. */
  deck: { ring: number; cell: number };
  /** Which side the key light favours in the isometric view: the front, or the long flank of a ship. */
  isoLight: 'front' | 'flank';
  /**
   * Things standing on the deck to show how big the unit is. Built like a part, but cannot be selected.
   * A joint with the channel `reach` is given the distance from the middle to the outside of the feet, so that things can stand clear of them.
   */
  scenery?: PartDef;
}

/** Runtime switches that are not saved in a blueprint. */
export interface Controls {
  deploy: boolean;
  firing: boolean;
  throttle: number;
  power: number;
  /** Turrets and heads follow the cursor. */
  track: boolean;
  idle: boolean;
  /** Pose frames per second. 0 = every frame, 12 = "on twos" like cel animation. */
  fps: number;
  /** Dragging a limb bends it instead of orbiting. */
  puppet: boolean;
  /** Show the scenery. */
  scenery: boolean;
}

export interface StageEvents {
  /** A click, or with `focus` a double click. `at` is the point that was hit. */
  pick(path: string | null, focus: boolean, at?: THREE.Vector3): void;
  hover(path: string | null): void;
  puppet(changes: { path: string; channel: string; value: number }[], done: boolean): void;
  frame(): void;
}

/** The live 3D view: owns the renderer, the unit on display and pointer input. */
export class Stage {
  readonly renderer: THREE.WebGLRenderer;
  readonly palette = new PaletteTexture();
  readonly decals = new DecalAtlas();
  readonly cam = new CameraRig();
  readonly shared: RenderShared;
  readonly pipeline: PixelPipeline;
  readonly unit: Unit;
  readonly fx: FxSystem;
  look: Look = { ...DEFAULT_LOOK };
  controls: Controls = { deploy: false, firing: false, throttle: 0.55, power: 1, track: false, idle: true, fps: 0, puppet: false, scenery: true };
  resolved!: ResolvedNode;
  selected: string | null = null;
  hovered: string | null = null;
  pose!: Pose;
  time = 0;
  /** Smoothed frames per second, for the HUD. */
  rate = 60;

  /** Screen edges covered by panels, in CSS pixels. Framing avoids them. */
  insets = { left: 0, right: 0, top: 0, bottom: 0 };

  private scene = new THREE.Scene();
  private bp!: Blueprint;
  private out = new THREE.Vector2(1, 1);
  private css = new THREE.Vector2(1, 1);
  private acc = 0;
  private last = 0;
  private throttle = 0;
  /** Seconds since the last shot. Weapons stay unfolded for a moment. */
  private cooled = 99;
  private boundsCache = new THREE.Sphere(new THREE.Vector3(), 5);
  private pointer = { x: 0, y: 0, inside: false, moved: false };
  private thumbs: Thumbnailer;
  /** Draws whole builds, each in its own colours. Made when first needed. */
  private portraits: Thumbnailer | null = null;
  private crowd: { unit: Unit; fx: FxSystem } | null = null;
  /** How far the feet have reached to the side since the last change. */
  private reach = 0;
  /** The part the camera went to last, or null for the whole unit. */
  subject: string | null = null;
  /** What the camera was last fitted to. Null once the user zooms or pans by hand. */
  framed: { path: string | null; at?: THREE.Vector3 | undefined } | null = null;
  /** Joints with a dot on them. PUPPET grabs these first, even through armour. */
  handles: { path: string; bone: number }[] = [];
  private scout: Scout;
  /** Stands in for an empty mount when looking for an angle. */
  private probe = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8));
  /** 1 or -1: which side of the camera the key light is on. Eased, so the light swings over. */
  private lightSide = 1;

  constructor(readonly canvas: HTMLCanvasElement, readonly config: StageConfig, private events: StageEvents) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
    this.renderer.info.autoReset = true;
    const missing = ['EXT_color_buffer_float'].filter((x) => !this.renderer.getContext().getExtension(x));
    if (missing.length) throw new Error(`This GPU is missing ${missing.join(', ')}, which the pixel renderer needs.`);
    this.shared = new RenderShared(this.renderer, makePanelTexture());
    this.pipeline = new PixelPipeline(this.shared);
    this.unit = new Unit(config.registry);
    this.fx = new FxSystem(this.shared, this.palette);
    this.fx.reach = config.scale;
    this.unit.swings = config.swings;
    this.scene.matrixWorldAutoUpdate = false;
    this.scene.add(this.unit.object, this.fx.world);
    if (config.scenery) {
      const props = new PartRegistry();
      props.add(config.scenery);
      this.crowd = { unit: new Unit(props), fx: new FxSystem(this.shared, this.palette) };
      this.scene.add(this.crowd.unit.object);
    }
    this.thumbs = new Thumbnailer(this);
    this.scout = new Scout(this.renderer);
    Object.assign(this.probe, { matrixAutoUpdate: false, matrixWorldAutoUpdate: false, frustumCulled: false, visible: false });
    this.probe.userData.inst = { index: 254 };
    this.scene.add(this.probe);
    this.cam.minHeight = config.scale * 0.12;
    this.cam.maxHeight = config.scale * 7;
    this.bindInput();
    // Resizing blanks the canvas after this frame was drawn, so draw it again at once.
    new ResizeObserver(() => { this.resize(); if (this.bp && this.pose) this.frame(0); }).observe(canvas);
    this.watchDensity();
    this.resize();
  }

  /** Moving the window to another monitor changes the pixel density without changing its size. */
  private watchDensity() {
    matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`).addEventListener('change', () => { this.resize(); this.watchDensity(); }, { once: true });
  }

  get livery() { return this.bp.livery; }

  /* ---- content ---- */

  setBlueprint(bp: Blueprint) {
    this.bp = bp;
    this.resolved = resolve(this.config.registry, bp.root);
    this.palette.begin(bp.livery);
    this.unit.rebuild(this.resolved, this.shared.hull, paletteRows(this.palette, bp.livery, this.resolved));
    this.fx.attach(this.unit);
    if (this.crowd) {
      const { unit, fx } = this.crowd;
      unit.rebuild({ path: '', node: { part: this.config.scenery!.id }, children: [], sockets: [] }, this.shared.hull, () => 0);
      for (const i of unit.instances) i.index = 0; // index 0 is the backdrop, which cannot be picked
      fx.attach(unit);
    }
    this.decals.draw(bp.number, bp.name, bp.emblem);
    this.acc = 1;
    this.reach = 0;
  }

  /** Light-weight update for joint, name and number edits, which leave geometry alone. */
  refresh(bp: Blueprint) {
    this.bp = bp;
    this.resolved = resolve(this.config.registry, bp.root);
    this.unit.adopt(this.resolved);
    this.decals.draw(bp.number, bp.name, bp.emblem);
  }

  setPose(pose: Pose, snap = false) {
    this.pose = pose;
    this.reach = 0;
    if (snap) this.unit.snap();
  }

  /** Low-res picture of a part by itself in the current livery. */
  thumbnail(partId: string, size = 72) { return this.thumbs.get(partId, size); }
  /** Low-res picture of a whole build in its own livery. */
  portrait(bp: Blueprint, shot: Shot, size = 120) {
    this.portraits ??= new Thumbnailer(this, new PaletteTexture(), new DecalAtlas());
    return this.portraits.get(bp, size, shot);
  }
  /** Forget thumbnails, e.g. after a livery change. */
  clearThumbnails() { this.thumbs.clear(); }

  /* ---- camera ---- */

  /** What there is to look at: the whole unit for null, one part, or the space around an empty mount. */
  private extent(path: string | null): THREE.Vector3[] {
    if (path === null || this.unit.byPath.has(path)) return this.unit.corners(path ?? '', path === null);
    const mount = this.unit.socketObject(path);
    if (!mount) return [];
    const c = new THREE.Vector3().setFromMatrixPosition(mount.matrixWorld), r = this.config.scale * 0.11;
    return [0, 1, 2, 3, 4, 5, 6, 7].map((i) => new THREE.Vector3(i & 1 ? r : -r, i & 2 ? r : -r, i & 4 ? r : -r).add(c));
  }

  /** Moves the camera to a part, or to the whole unit for null. A part too big to get closer to is centred on the point `at`. */
  focus(path: string | null, at?: THREE.Vector3) {
    this.framed = { path, at };
    this.subject = path;
    const { left, right, top, bottom } = this.insets;
    const h = this.css.y, w = Math.max(80, this.css.x - left - right), u = Math.max(80, h - top - bottom);
    this.cam.fit(this.unit.corners(), w, u, h);
    if (path === null) return;
    const most = this.cam.goal.height * 0.6;
    this.cam.fit(this.extent(path), w * 0.72, u * 0.72, h, most);
    if (at && this.cam.goal.height >= most * 0.999) this.cam.goal.target.copy(at);
  }

  /** Turns the camera to an angle that shows a part, if other parts hide it from here. Returns whether it turned. */
  seek(path: string) {
    const { cam, probe } = this, { goal } = cam, points = this.extent(path), inst = this.unit.byPath.get(path);
    if (path === '' || !points.length) return false;
    const pitches = cam.iso ? [goal.pitch] : [goal.pitch, 32, -22], turns = cam.iso ? [0, 90, -90, 180] : [0, 45, -45, 90, -90, 135, -135, 180];
    const angles: Angle[] = pitches.flatMap((pitch) => turns.map((turn) => ({ yaw: goal.yaw + turn, pitch })));
    if (!inst) {
      probe.matrixWorld.copy(this.unit.socketObject(path)!.matrixWorld).scale(new THREE.Vector3().setScalar(this.config.scale * 0.05));
      probe.visible = true;
    }
    const seen = this.scout.count(this.scene, points, inst?.index ?? 254, angles, { flat: goal.flat, fov: goal.fov });
    probe.visible = false;
    // Small turns and the pitch the user has are worth a little.
    const score = seen.map((n, i) => n * (1 - Math.abs(angles[i]!.yaw - goal.yaw) / 900) * (angles[i]!.pitch === goal.pitch ? 1 : 0.88));
    const best = score.indexOf(Math.max(...score));
    if (seen[0]! >= seen[best]! * 0.5) return false;
    cam.turn(angles[best]!);
    cam.floor = null;
    return true;
  }

  /** Screen edges covered by panels. Keeps the subject in the middle of what is left. */
  setInsets(insets: Stage['insets']) {
    this.insets = insets;
    const { left, right, top, bottom } = insets, h = this.canvas.clientHeight || 1;
    this.cam.shift = { x: (left - right) / 2 / h, y: (bottom - top) / 2 / h };
    this.reframe();
  }

  /** Fits the last framed thing again after its shape changed, unless the user has moved the camera since. */
  reframe() {
    if (this.framed && this.extent(this.framed.path).length) this.focus(this.framed.path, this.framed.at);
  }

  /* ---- loop ---- */

  start() {
    const tick = (ms: number) => {
      const dt = Math.min(0.1, (ms - this.last) / 1000 || 0.016);
      this.last = ms;
      this.rate += (1 / Math.max(dt, 0.001) - this.rate) * 0.05;
      requestAnimationFrame(tick); // first, so that an error in one frame does not end the show
      this.frame(dt);
      this.events.frame();
    };
    requestAnimationFrame(tick);
  }

  frame(dt: number) {
    const c = this.controls;
    const aim = c.track ? this.aimPoint() : null;
    this.time += dt;
    const corner = Math.sin((this.cam.goal.yaw * Math.PI) / 180) >= 0 ? 1 : -1;
    this.lightSide += ((this.cam.iso ? (this.config.isoLight === 'front' ? -corner : corner) : 1) - this.lightSide) * (1 - Math.exp(-6 * dt));
    this.cam.update(dt, this.css.x / this.css.y, this.pipeline.width, this.pipeline.height);
    this.throttle += (c.throttle - this.throttle) * (1 - Math.exp(-4 * dt));

    this.cooled = c.firing ? 0 : this.cooled + dt;
    this.acc += dt;
    const step = c.fps ? 1 / c.fps : 0;
    if (this.acc >= step) {
      const d = Math.min(this.acc, 0.12);
      this.acc = 0;
      this.unit.update(d, {
        pose: this.pose, time: this.time, deploy: c.deploy || this.cooled < 1.2 ? 1 : 0, firing: c.firing, idle: c.idle,
        aim, groundKinds: this.config.groundKinds, floorY: this.config.floorY,
      });
      this.boundsCache = this.unit.bounds();
    }
    const f: FxFrame = { time: this.time, dt, throttle: this.throttle, power: c.power, deploy: this.unit.deploy, firing: c.firing, camera: this.cam.active, aim };
    this.fx.update(f, this.unit);
    if (this.crowd) {
      const { unit, fx } = this.crowd;
      unit.object.visible = c.scenery && this.look.floor && hasDeck(this.look.background);
      if (unit.object.visible) {
        for (const i of this.unit.instances) if (this.config.groundKinds.includes(i.def.kind)) for (const p of this.unit.corners(i.path, false)) this.reach = Math.max(this.reach, Math.abs(p.x));
        unit.update(dt, { pose: { id: 'deck', name: '', joints: { reach: this.reach }, grounded: false, height: this.config.floorY }, time: this.time, deploy: 0, firing: false, idle: c.idle, aim: null, groundKinds: [], floorY: 0 });
        fx.update({ ...f, firing: false }, unit);
      }
    }
    this.updateHover();
    this.pipeline.render(this.scene, this.cam.active, this.frameInput(f), this.out);
    this.thumbs.work();
    this.portraits?.work();
  }

  private frameInput(f: FxFrame): FrameInput {
    const idx = (p: string | null) => (p === null ? 0 : this.unit.byPath.get(p)?.index ?? 0);
    return {
      look: { ...this.look, lightYaw: this.look.lightYaw * this.lightSide }, time: this.time, palette: this.palette, decals: this.decals,
      selected: idx(this.selected), hovered: idx(this.hovered), lights: this.fx.lights(f),
      bounds: this.boundsCache, scale: this.config.scale, floorY: this.config.floorY, floorOn: 1, deck: this.config.deck,
      livery: this.bp.livery, power: f.power, panelScale: this.config.panelScale, viewYaw: this.cam.yaw, sub: this.cam.sub,
    };
  }

  resize() {
    const w = this.canvas.clientWidth || 1, h = this.canvas.clientHeight || 1;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    this.css.set(w, h);
    this.renderer.setPixelRatio(1);
    this.out.set(Math.round(w * dpr), Math.round(h * dpr));
    this.renderer.setSize(this.out.x, this.out.y, false);
    // Whole device pixels per art pixel, or edges go uneven.
    const k = Math.max(1, Math.round(this.look.pixel * dpr));
    this.pipeline.zoom = k;
    this.pipeline.setSize(Math.ceil(this.out.x / k), Math.ceil(this.out.y / k));
  }

  /** PNG of what is on screen, film and tube effects included, minus the selection outline and with the unit centred. */
  snapshot(): Promise<Blob> {
    const { selected, hovered } = this, { shift } = this.cam;
    this.selected = this.hovered = null;
    this.cam.shift = { x: 0, y: 0 };
    this.frame(0);
    const png = new Promise<Blob>((ok, fail) => this.canvas.toBlob((b) => (b ? ok(b) : fail(new Error('PNG export failed'))), 'image/png'));
    this.selected = selected; this.hovered = hovered;
    this.cam.shift = shift;
    this.frame(0);
    return png;
  }

  /** Socket positions in CSS pixels, for overlay markers. */
  project(object: THREE.Object3D) {
    const p = this.cam.project(new THREE.Vector3().setFromMatrixPosition(object.matrixWorld));
    return { x: (p.x * 0.5 + 0.5) * this.css.x, y: (0.5 - p.y * 0.5) * this.css.y, z: p.z };
  }

  /* ---- input ---- */

  private ndc(x: number, y: number) { return new THREE.Vector2((x / this.css.x) * 2 - 1, 1 - (y / this.css.y) * 2); }

  private pathAt(x: number, y: number) {
    const i = this.pipeline.pick(Math.floor((x / this.css.x) * this.pipeline.width), Math.floor((1 - y / this.css.y) * this.pipeline.height));
    return this.unit.instances.find((n) => n.index === i)?.path ?? null;
  }

  /** The armour under a point of the canvas. */
  private hit(x: number, y: number) {
    const ray = this.cam.ray(this.ndc(x, y));
    ray.layers.set(LAYER.hull);
    const hit = ray.intersectObjects(this.unit.instances.flatMap((i) => i.bones.flatMap((b) => (b.mesh ? [b.mesh] : []))), false)[0];
    return hit && { point: hit.point.clone(), ...(hit.object.userData as { inst: Instance; bone: Bone }) };
  }

  /** The joint whose dot is under a point of the canvas, with the point of the limb that is easiest to pull on. */
  private handleAt(x: number, y: number) {
    let best: { inst: Instance; bone: Bone } | null = null, near = 13;
    for (const h of this.handles) {
      const inst = this.unit.byPath.get(h.path), bone = inst?.bones[h.bone];
      if (!inst || !bone) continue;
      const p = this.project(bone.object), d = Math.hypot(p.x - x, p.y - y);
      if (d < near) { near = d; best = { inst, bone }; }
    }
    return best && { ...best, point: leverOf(best.inst, best.bone, this.cam.ray(this.ndc(x, y)).ray.direction) };
  }

  private updateHover() {
    if (!this.pointer.moved) return;
    this.pointer.moved = false;
    const p = this.pointer.inside ? this.pathAt(this.pointer.x, this.pointer.y) : null;
    this.canvas.style.cursor = p === null ? '' : this.controls.puppet ? 'move' : 'pointer';
    if (p !== this.hovered) { this.hovered = p; this.events.hover(p); }
  }

  private aimPoint() {
    const ray = this.cam.ray(this.pointer.inside ? this.ndc(this.pointer.x, this.pointer.y) : new THREE.Vector2(0, 0)).ray;
    const toCenter = this.boundsCache.center.clone().sub(ray.origin).dot(ray.direction);
    return ray.at(Math.max(1, toCenter - this.config.scale * 1.6), new THREE.Vector3());
  }

  private bindInput() {
    const el = this.canvas;
    const down = new Map<number, { x: number; y: number }>();
    let travel = 0, pinch = 0;
    let mode: 'orbit' | 'pan' | 'puppet' | null = null;
    let grab: { bone: Bone; inst: Instance; local: THREE.Vector3; depth: number; offset: THREE.Vector3 } | null = null;
    const at = (e: PointerEvent) => { const r = el.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };

    el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('pointerdown', (e) => {
      el.setPointerCapture(e.pointerId);
      const p = at(e);
      down.set(e.pointerId, p);
      travel = 0;
      mode = e.button === 2 || e.button === 1 || e.shiftKey ? 'pan' : 'orbit';
      if (this.controls.puppet && mode === 'orbit') {
        const hit = this.handleAt(p.x, p.y) ?? this.hit(p.x, p.y);
        if (hit) {
          const { inst, bone, point } = hit, { ray } = this.cam.ray(this.ndc(p.x, p.y)), depth = point.clone().sub(ray.origin).dot(ray.direction);
          grab = { inst, bone, local: bone.object.worldToLocal(point.clone()), depth, offset: point.clone().sub(ray.at(depth, new THREE.Vector3())) };
          mode = 'puppet';
          this.unit.pinned = true;
        }
      }
    });
    el.addEventListener('pointermove', (e) => {
      const p = at(e);
      Object.assign(this.pointer, p, { inside: true, moved: !down.size });
      const old = down.get(e.pointerId);
      if (!old) return;
      const dx = p.x - old.x, dy = p.y - old.y;
      down.set(e.pointerId, p);
      travel += Math.abs(dx) + Math.abs(dy);
      if (down.size === 2) {
        const [a, b] = [...down.values()] as [{ x: number; y: number }, { x: number; y: number }];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch) { this.cam.zoom(pinch / d); this.framed = null; }
        pinch = d;
        return;
      }
      if (mode === 'orbit') this.cam.orbit(dx * 0.35, dy * 0.3);
      else if (mode === 'pan') { this.cam.pan(dx, dy, this.css.y); this.framed = null; }
      else if (mode === 'puppet' && grab && travel > 3) {
        // Rebuilds replace bones, so look the grabbed one up again by path and name.
        const inst = this.unit.byPath.get(grab.inst.path);
        const bone = inst?.bones[grab.inst.bones.indexOf(grab.bone)];
        if (!inst || !bone) return;
        const target = this.cam.ray(this.ndc(p.x, p.y)).ray.at(grab.depth, new THREE.Vector3()).add(grab.offset);
        const changes = pullToward(bone, inst, bone.object.localToWorld(grab.local.clone()), target);
        if (changes.length) this.events.puppet(changes, false);
      }
    });
    const up = (e: PointerEvent) => {
      if (!down.delete(e.pointerId)) return;
      pinch = 0;
      const click = travel <= (mode === 'puppet' ? 3 : 4) && e.type === 'pointerup' && e.button === 0;
      if (mode === 'puppet') {
        if (click) this.events.pick(grab!.inst.path, false);
        else this.events.puppet([], true);
      } else if (mode === 'orbit') {
        this.cam.settle();
        if (click) { const p = at(e); this.events.pick(this.pathAt(p.x, p.y), false); }
        else if (this.cam.iso) this.reframe(); // another corner, another outline
      }
      grab = null;
      mode = null;
      this.unit.pinned = false;
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('pointerleave', () => { this.pointer.inside = false; this.pointer.moved = true; });
    el.addEventListener('dblclick', (e) => { const p = at(e as unknown as PointerEvent); this.events.pick(this.pathAt(p.x, p.y), true, this.hit(p.x, p.y)?.point); });
    el.addEventListener('wheel', (e) => { e.preventDefault(); this.framed = null; this.cam.zoom(Math.exp(e.deltaY * (e.ctrlKey ? 0.01 : 0.0014))); }, { passive: false });
  }
}

/** The best place to pull on a joint: of the middles of the sides of what it carries, the one that moves most on screen when it turns. */
function leverOf(inst: Instance, bone: Bone, view: THREE.Vector3) {
  const pivot = new THREE.Vector3().setFromMatrixPosition(bone.object.matrixWorld);
  const axis = new THREE.Vector3(...(bone.joint?.def.axis ?? [1, 0, 0])).transformDirection(bone.object.matrixWorld);
  const point = new THREE.Vector3(), way = new THREE.Vector3(), best = pivot.clone();
  let most = 0;
  const carried = (o: THREE.Object3D | null): boolean => !!o && (o === bone.object || carried(o.parent));
  for (const { mesh } of inst.bones) {
    if (!mesh || !carried(mesh)) continue;
    const { min, max } = mesh.geometry.boundingBox!, mid = min.clone().add(max).multiplyScalar(0.5);
    for (const k of ['x', 'y', 'z'] as const) for (const side of [min, max]) {
      point.copy(mid)[k] = side[k];
      point.applyMatrix4(mesh.matrixWorld);
      way.copy(point).sub(pivot).cross(axis);
      const moves = way.addScaledVector(view, -way.dot(view)).length();
      if (moves > most) { most = moves; best.copy(point); }
    }
  }
  return best;
}

function toCanvas(bytes: Uint8Array, w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++) img.data.set(bytes.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
  ctx.putImageData(img, 0, 0);
  return c;
}

/** How a build is posed for its picture. */
export interface Shot { pose: Pose; yaw: number; pitch: number }

/** Renders pictures of parts and builds through the same pixel pipeline, one per frame. */
class Thumbnailer {
  private cache = new Map<string, Promise<HTMLCanvasElement>>();
  private queue: { what: string | Blueprint; size: number; shot: Shot | undefined; done: (c: HTMLCanvasElement) => void }[] = [];
  private pipeline: PixelPipeline;
  private scene = new THREE.Scene();
  private unit: Unit;
  private fx: FxSystem;
  private cam = new CameraRig();
  private readonly pose: Pose = { id: 'thumb', name: '', joints: {}, grounded: false };

  constructor(private stage: Stage, private palette = stage.palette, private decals = stage.decals) {
    this.pipeline = new PixelPipeline(stage.shared);
    this.unit = new Unit(stage.config.registry);
    this.fx = new FxSystem(stage.shared, palette);
    this.scene.matrixWorldAutoUpdate = false;
    this.scene.add(this.unit.object);
    this.cam.minHeight = 0.01;
    this.cam.maxHeight = 1e4;
  }

  get(what: string | Blueprint, size: number, shot?: Shot) {
    const key = `${typeof what === 'string' ? what : JSON.stringify(what)}@${size}`;
    let p = this.cache.get(key);
    if (!p) {
      p = new Promise((done) => this.queue.push({ what, size, shot, done }));
      this.cache.set(key, p);
    }
    return p;
  }

  clear() { this.cache.clear(); this.queue = []; }

  work() {
    const job = this.queue.shift();
    if (!job) return;
    let pic = document.createElement('canvas');
    try { pic = this.draw(job.what, job.size, job.shot); } catch (e) { console.error(`No picture for "${typeof job.what === 'string' ? job.what : job.what.name}":`, e); }
    job.done(pic);
  }

  /** Corners of the part plus room for its beams and rings, which are part of the silhouette. */
  private withEffects(solid: number) {
    const reach = ({ def, object }: FxMount): THREE.Vector3[] => {
      const at = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyMatrix4(object.matrixWorld);
      if (def.kind === 'beam') return [at(0, 0, 0), at(0, 0, Number(def.len) * 0.6)];
      if (typeof def.r !== 'number' || ['flame', 'flare', 'shield', 'motes'].includes(def.kind)) return [];
      const r = Math.min(def.r, solid * 1.5);
      return [at(r, 0, 0), at(-r, 0, 0), at(0, r, 0), at(0, -r, 0)];
    };
    return [...this.unit.corners(), ...this.unit.instances.flatMap((i) => i.fx.flatMap(reach))];
  }

  private draw(what: string | Blueprint, size: number, shot?: Shot) {
    const { stage } = this, { registry, groundKinds, floorY, thumbViews, scale, deck, panelScale } = stage.config;
    const whole = typeof what !== 'string', livery = whole ? what.livery : stage.livery;
    if (whole) {
      this.palette.begin(livery);
      this.decals.draw(what.number, what.name, what.emblem);
      const root = resolve(registry, what.root);
      this.unit.rebuild(root, stage.shared.hull, paletteRows(this.palette, livery, root));
    } else {
      this.unit.instances = []; // or it would keep the joint angles of the previous picture
      this.unit.rebuild({ path: '', node: { part: what }, children: [], sockets: [] }, stage.shared.hull, () => 0);
    }
    this.fx.attach(this.unit);
    this.unit.snap();
    // A part is shown half open: both what a folding weapon is and what it becomes.
    const deploy = whole ? 0 : 0.6;
    this.unit.deploy = deploy;
    // Planting a foot takes a few steps to settle.
    for (let i = whole ? 6 : 2; i > 0; i--) this.unit.update(0.1, { pose: shot?.pose ?? this.pose, time: 0.4, deploy, firing: false, aim: null, groundKinds: whole ? groundKinds : [], idle: false, floorY: whole ? floorY : 0 });
    const f: FxFrame = { time: 0.4, dt: 0, throttle: 0.5, power: 1, deploy, firing: false, camera: this.cam.active, aim: null };
    this.fx.update(f, this.unit);
    const b = this.unit.bounds();
    const [yaw, pitch] = shot ? [shot.yaw, shot.pitch] : (whole ? undefined : thumbViews[registry.get(what)!.kind]) ?? [32, 18];
    this.cam.goal.yaw = yaw; this.cam.goal.pitch = pitch;
    this.cam.fit(whole ? this.unit.corners() : this.withEffects(b.radius), size * 1.06, size * 1.06, size);
    this.cam.snap();
    this.pipeline.setSize(size, size);
    this.cam.update(0, 1, size, size);
    const look: Look = { ...stage.look, background: 'black', floor: false, bloom: stage.look.bloom * 0.6 };
    this.pipeline.render(this.scene, this.cam.active, {
      look, time: 0.4, palette: this.palette, decals: this.decals, selected: 0, hovered: 0, lights: this.fx.lights(f), bounds: b,
      scale: Math.max(b.radius, scale * 0.12), floorY: -1e3, floorOn: 0, deck, livery, power: 1, panelScale, viewYaw: yaw,
    }, null);
    return toCanvas(this.pipeline.readFrame(), size, size);
  }
}

/** Gives every part its row of colours. Paint flows down: a part wears its parent's colours, with its own on top. */
function paletteRows(palette: PaletteTexture, livery: Livery, root: ResolvedNode) {
  const rows = new Map<string, number>();
  return (n: ResolvedNode) => {
    const own = n.node.paint && Object.keys(n.node.paint).length;
    const row = own ? palette.addRow(livery, paintAt(root, n.path)) : n.path === '' ? 0 : rows.get(parentPath(n.path)) ?? 0;
    rows.set(n.path, row);
    return row;
  };
}
