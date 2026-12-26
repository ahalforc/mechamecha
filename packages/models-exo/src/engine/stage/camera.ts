import * as THREE from 'three';

/** Where the camera looks from, in degrees. */
export interface Angle { yaw: number; pitch: number }

/** `fov` is the lens in degrees. A wide one (50) makes a unit tower over the viewer. `deck` keeps the camera just above the floor. */
export interface View extends Angle { id: string; label: string; fov?: number; deck?: boolean }

const RAD = Math.PI / 180;
const FOV = 26;
/** The nearest of the four corner views. */
const isoYaw = (yaw: number) => Math.round((yaw - 45) / 90) * 90 + 45;

/**
 * One rig for every shot. Zoom is stored as the world height visible at the target,
 * so perspective, close-ups and isometric share a framing and can blend: going
 * isometric is a dolly-zoom that ends in a true orthographic camera.
 */
export class CameraRig {
  readonly persp = new THREE.PerspectiveCamera(FOV, 1, 0.1, 5000);
  readonly ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 5000);
  active: THREE.PerspectiveCamera | THREE.OrthographicCamera = this.persp;

  /** Where the camera is heading. Current values ease toward these. */
  goal = { target: new THREE.Vector3(), yaw: 0, pitch: 8, height: 12, flat: 0, fov: FOV };
  private now = { target: new THREE.Vector3(), yaw: 0, pitch: 8, height: 12, flat: 0, fov: FOV };
  /** Height the camera may not sink below, or null. */
  floor: number | null = null;
  /** Angle the isometric view was entered from, and the corner it went to. */
  before: { from: Angle; corner: number } | null = null;
  /** Pitch asked for, before the floor pushed the camera up. */
  private asked = 8;
  /** True once the user has turned the camera away from the angle it was given. */
  turned = false;
  readonly sub = new THREE.Vector2();
  turntable = 0;
  /** Moves the subject off centre, as a fraction of the view height. Keeps it clear of panels. */
  shift = { x: 0, y: 0 };
  minHeight = 1;
  maxHeight = 60;
  /** Isometric elevation. 30 degrees gives the classic 2:1 pixel staircase. */
  isoPitch = 30;

  constructor() {
    for (const c of [this.persp, this.ortho]) { c.matrixAutoUpdate = false; c.matrixWorldAutoUpdate = false; }
  }

  get iso() { return this.goal.flat > 0.5; }
  get yaw() { return this.now.yaw; }

  /**
   * Isometric view on or off. `facing` is how far the unit itself is turned: between two corners, the one it looks
   * towards wins. Switching it off goes back to the angle it was entered from, unless it has been turned to another corner.
   * Returns whether it went back.
   */
  setIso(on: boolean, facing = 0) {
    if (on === this.iso) return false;
    const { goal, before } = this;
    goal.flat = on ? 1 : 0;
    if (on) {
      const from = { yaw: goal.yaw, pitch: goal.pitch };
      goal.yaw = isoYaw(goal.yaw + Math.min(18, Math.max(-18, facing * 1.5)));
      goal.pitch = this.isoPitch;
      this.turntable = 0;
      this.before = { from, corner: goal.yaw };
      return false;
    }
    this.before = null;
    const back = !!before && (goal.yaw - before.corner) % 360 === 0;
    if (back) this.turn(before.from);
    else goal.pitch = Math.min(goal.pitch, 14);
    return back;
  }

  /** Turntable on or off. The isometric view is locked, so it never spins. */
  spin() { this.turntable = this.turntable || this.iso ? 0 : 18; }

  orbit(dx: number, dy: number) {
    this.turned = true;
    this.floor = null;
    this.goal.yaw -= dx;
    if (!this.iso) this.goal.pitch = Math.min(88, Math.max(-60, this.goal.pitch + dy));
  }

  /** Turns by 45 degrees, or by 90 in the isometric view, which only knows its four corners. */
  step(dir: 1 | -1) {
    this.turned = true;
    this.goal.yaw = this.iso ? isoYaw(this.goal.yaw + dir * 90) : Math.round((this.goal.yaw + dir * 45) / 45) * 45;
  }

  /** Turns to an angle, the short way round from what is on screen. The isometric view takes its nearest corner instead. */
  turn({ yaw, pitch }: Angle) {
    const to = this.iso ? isoYaw(yaw) : yaw;
    this.goal.yaw = to + 360 * Math.round((this.now.yaw - to) / 360);
    this.goal.pitch = this.iso ? this.isoPitch : pitch;
  }

  /** Locks yaw back onto the isometric grid after a drag. */
  settle() { if (this.iso) this.goal.yaw = isoYaw(this.goal.yaw); }

  zoom(factor: number) { this.goal.height = Math.min(this.maxHeight, Math.max(this.minHeight, this.goal.height * factor)); }

  pan(dx: number, dy: number, viewportH: number) {
    const k = this.now.height / viewportH;
    const e = this.active.matrixWorld.elements;
    this.goal.target.x += (-dx * e[0]! + dy * e[4]!) * k;
    this.goal.target.y += (-dx * e[1]! + dy * e[5]!) * k;
    this.goal.target.z += (-dx * e[2]! + dy * e[6]!) * k;
  }

  frame(center: THREE.Vector3, height: number) {
    if (!Number.isFinite(center.x + center.y + center.z + height)) return; // never let one broken part take the camera with it
    this.goal.target.copy(center);
    this.goal.height = Math.min(this.maxHeight, Math.max(this.minHeight, height));
  }

  /** Fits a set of points into the usable part of the view, seen from the goal angle. `most` limits the view height, for things too big to zoom in on. */
  fit(points: readonly THREE.Vector3[], usableW: number, usableH: number, viewportH: number, most = Infinity) {
    const cy = Math.cos(this.goal.yaw * RAD), sy = Math.sin(this.goal.yaw * RAD), cp = Math.cos(this.goal.pitch * RAD), sp = Math.sin(this.goal.pitch * RAD);
    const back = new THREE.Vector3(sy * cp, sp, cy * cp), right = new THREE.Vector3(cy, 0, -sy);
    const up = new THREE.Vector3().crossVectors(back, right);
    const lo = new THREE.Vector3(Infinity, Infinity, Infinity), hi = lo.clone().negate(), v = new THREE.Vector3();
    for (const p of points) { v.set(p.dot(right), p.dot(up), p.dot(back)); lo.min(v); hi.max(v); }
    const c = lo.clone().add(hi).multiplyScalar(0.5);
    const fw = usableW / viewportH, fh = usableH / viewportH, tan = Math.tan((this.goal.fov * RAD) / 2);
    let height: number;
    if (this.iso) height = Math.max((hi.y - lo.y) / fh, (hi.x - lo.x) / fw);
    else {
      // Step back until every point is inside the usable part of the frustum.
      let dist = 0;
      for (const p of points) {
        v.set(p.dot(right), p.dot(up), p.dot(back)).sub(c);
        dist = Math.max(dist, v.z + Math.abs(v.x) / (tan * fw), v.z + Math.abs(v.y) / (tan * fh));
      }
      height = 2 * dist * tan;
    }
    height = Math.min(most, height * 1.06);
    if (this.floor !== null && !this.iso) {
      const mid = right.y * c.x + up.y * c.y + back.y * c.z - up.y * this.shift.y * height, dist = height / 2 / tan;
      this.goal.pitch = Math.max(this.asked, Math.asin(Math.max(-1, Math.min(1, (this.floor - mid) / dist))) / RAD);
    }
    this.frame(new THREE.Vector3().addScaledVector(right, c.x).addScaledVector(up, c.y).addScaledVector(back, c.z), height);
  }

  look(yaw: number, pitch: number, fov = FOV, floor: number | null = null) {
    this.floor = floor;
    this.turned = false;
    this.goal.fov = fov;
    this.asked = pitch;
    this.turn({ yaw, pitch });
  }

  snap() {
    const { target, ...rest } = this.goal;
    this.now.target.copy(target);
    Object.assign(this.now, rest);
  }

  update(dt: number, aspect: number, lowW: number, lowH: number) {
    const { now, goal } = this;
    goal.yaw += this.turntable * dt;
    const k = 1 - Math.exp(-7 * dt), slow = 1 - Math.exp(-5 * dt);
    now.yaw += (goal.yaw - now.yaw) * k;
    now.pitch += (goal.pitch - now.pitch) * k;
    now.height *= (goal.height / now.height) ** k;
    now.target.lerp(goal.target, slow);
    now.fov += (goal.fov - now.fov) * slow;
    now.flat += (goal.flat - now.flat) * slow;
    if (Math.abs(goal.flat - now.flat) < 0.004) now.flat = goal.flat;

    const h = now.height;
    const cy = Math.cos(now.yaw * RAD), sy = Math.sin(now.yaw * RAD), cp = Math.cos(now.pitch * RAD), sp = Math.sin(now.pitch * RAD);
    const back = new THREE.Vector3(sy * cp, sp, cy * cp);
    const right = new THREE.Vector3(cy, 0, -sy);
    const up = new THREE.Vector3().crossVectors(back, right);
    const pos = now.target.clone().addScaledVector(right, -this.shift.x * h).addScaledVector(up, -this.shift.y * h);
    const flat = now.flat >= 1;
    let dist: number;
    this.sub.set(0, 0);
    if (flat) {
      dist = 200;
      const px = h / lowH;
      // Snap to the art-pixel grid so nothing shimmers while panning.
      const r = pos.dot(right) / px, u = pos.dot(up) / px;
      const dr = Math.round(r) - r, du = Math.round(u) - u;
      pos.addScaledVector(right, dr * px).addScaledVector(up, du * px);
      this.sub.set(-dr, -du);
      const c = this.ortho;
      c.top = h / 2; c.bottom = -h / 2; c.right = (h / 2) * (lowW / lowH); c.left = -c.right;
      c.near = 1; c.far = 600;
      c.updateProjectionMatrix();
      this.active = c;
    } else {
      const fov = now.fov * (1 - now.flat) ** 1.5 + 1.2 * now.flat;
      dist = h / 2 / Math.tan((fov * RAD) / 2);
      const c = this.persp;
      c.fov = fov; c.aspect = aspect;
      c.near = Math.max(0.05, dist - 160); c.far = dist + 400;
      c.updateProjectionMatrix();
      this.active = c;
    }
    pos.addScaledVector(back, dist);
    const m = this.active.matrixWorld;
    m.makeBasis(right, up, back).setPosition(pos);
    this.active.matrix.copy(m);
    this.active.matrixWorldInverse.copy(m).invert();
  }

  /** World ray through a normalised device coordinate. */
  ray(ndc: THREE.Vector2) {
    const r = new THREE.Raycaster();
    r.setFromCamera(ndc, this.active);
    return r;
  }

  project(p: THREE.Vector3, target = new THREE.Vector3()) { return target.copy(p).project(this.active); }
}
