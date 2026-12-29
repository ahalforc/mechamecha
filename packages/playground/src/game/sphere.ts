import * as THREE from 'three';

/**
 * A planet is a ball, but everybody walks, shoots and looks for their way on a flat map. Each place on a planet has a map
 * of its own, with the place in the middle: how far and in which direction to go from there, and how high up. On such a
 * map the ground is always at the bottom and "up" is always +Y, so none of the rules of the fight have to know about the
 * ball. Only the picture does. It is drawn with everything put back where it belongs, on the curve.
 *
 * As on the city maps, +Z is north and +X is west.
 */
type V = THREE.Vector3;
const { sin, cos, atan2, hypot, sqrt, PI } = Math;
const p = new THREE.Vector3(), n = new THREE.Vector3(), ex = new THREE.Vector3(), ez = new THREE.Vector3(), away = new THREE.Vector3(), aside = new THREE.Vector3();

/** A direction from the middle of the planet, by latitude and longitude in degrees. */
export function place(lat: number, lon: number, target = new THREE.Vector3()) {
  const a = (lat * PI) / 180, o = (lon * PI) / 180;
  return target.set(cos(a) * sin(o), sin(a), cos(a) * cos(o));
}

/** The map around one place. */
export class Chart {
  readonly up: V;
  /** West and north, as seen from the middle. */
  readonly x = new THREE.Vector3();
  readonly z = new THREE.Vector3();

  constructor(readonly radius: number, up: V) {
    this.up = up.clone().normalize();
    this.z.set(0, 1, 0).addScaledVector(this.up, -this.up.y);
    if (this.z.lengthSq() < 1e-6) this.z.set(0, 0, 1);
    this.z.normalize();
    this.x.crossVectors(this.up, this.z);
  }

  /** Which way a spot on the map lies from the middle of the planet. */
  dir(x: number, z: number, target = new THREE.Vector3()) {
    const r = hypot(x, z), a = r / this.radius, s = r > 1e-6 ? sin(a) / r : 1 / this.radius;
    return target.copy(this.up).multiplyScalar(cos(a)).addScaledVector(this.x, x * s).addScaledVector(this.z, z * s);
  }
  /** From the map to the planet, whose middle is at 0. */
  toPlanet(q: V, target = new THREE.Vector3()) { const h = this.radius + q.y; return this.dir(q.x, q.z, target).multiplyScalar(h); }
  /** And back. */
  toMap(q: V, target = new THREE.Vector3()) {
    const l = q.length() || 1, a = q.dot(this.x) / l, b = q.dot(this.z) / l, c = q.dot(this.up) / l, s = hypot(a, b), k = s > 1e-9 ? (atan2(s, c) * this.radius) / s : this.radius;
    return target.set(a * k, l - this.radius, b * k);
  }
  /** What the axes of the map are on the planet, at a spot far from its middle. */
  axes(x: number, z: number, west: V, up: V, north: V) {
    const r = hypot(x, z);
    this.dir(x, z, up);
    if (r < 1e-6) { west.copy(this.x); north.copy(this.z); return; }
    const a = r / this.radius, dx = x / r, dz = z / r;
    away.copy(this.x).multiplyScalar(dx).addScaledVector(this.z, dz);
    aside.copy(this.z).multiplyScalar(dx).addScaledVector(this.x, -dz);
    away.multiplyScalar(cos(a)).addScaledVector(this.up, -sin(a));
    west.copy(away).multiplyScalar(dx).addScaledVector(aside, -dz);
    north.copy(away).multiplyScalar(dz).addScaledVector(aside, dx);
  }
  /** Metres over the ground between two directions. */
  arc(a: V, b: V) { return atan2(p.crossVectors(a, b).length(), a.dot(b)) * this.radius; }
}

/** Takes somebody from one map to another. Places, speeds and headings change their numbers, but not what they mean. */
export class Hop {
  private readonly m = new THREE.Matrix3();
  private readonly at = new THREE.Vector3();
  constructor(private from: Chart, private to: Chart) {}

  point(q: V, target = q) { this.from.toPlanet(q, p); return this.to.toMap(p, target); }
  /** Call before `along` and `turn`: directions depend on where one is. */
  here(q: V) {
    this.from.axes(q.x, q.z, ex, n, ez);
    const a = [ex.clone(), n.clone(), ez.clone()] as const;
    this.to.toMap(this.from.toPlanet(q, p), this.at);
    this.to.axes(this.at.x, this.at.z, ex, n, ez);
    this.m.set(ex.dot(a[0]), ex.dot(a[1]), ex.dot(a[2]), n.dot(a[0]), n.dot(a[1]), n.dot(a[2]), ez.dot(a[0]), ez.dot(a[1]), ez.dot(a[2]));
    return this;
  }
  along(v: V, target = v) { return target.copy(v).applyMatrix3(this.m); }
  /** What has to be added to a heading. */
  get turn() { const e = this.m.elements; return atan2(e[6]!, e[8]!); }
}

/**
 * Puts a map back onto the ball, for the picture. The place under the camera stays where it is on the map, and upright.
 * Everything else bends away from it, so that near the camera the picture and the map are the same.
 */
export class Wrap {
  /** What the camera hangs over, on this map. Only matters for things that are high up, see `loft`. */
  readonly foot = { x: 0, z: 0 };
  /** From the frame of the map's middle, with the ground there at 0, to the picture. The shaders do the rest, see `WRAP`. */
  readonly matrix = new THREE.Matrix4();
  constructor(readonly chart: Chart) {}
  get ball() { return this.chart.radius; }

  /** `globe` is what `Lens.aim` has worked out. */
  aim(globe: THREE.Matrix4) {
    const { x, up, z, radius: R } = this.chart;
    this.matrix.set(x.x, up.x, z.x, up.x * R, x.y, up.y, z.y, up.y * R, x.z, up.z, z.z, up.z * R, 0, 0, 0, 1).premultiply(globe);
  }
  point(q: V, target = new THREE.Vector3()) {
    const { radius: R } = this.chart, k = loft(R, q.y), x = this.foot.x + (q.x - this.foot.x) * k, z = this.foot.z + (q.z - this.foot.z) * k, r = hypot(x, z), a = r / R, s = r > 1e-6 ? sin(a) / r : 1 / R, h = sin(a / 2);
    return target.set((R + q.y) * s * x, q.y * cos(a) - 2 * R * h * h, (R + q.y) * s * z).applyMatrix4(this.matrix);
  }
  /** Where something as big as a machine is in the picture, as a whole. Multiply its own matrix by this from the left. */
  rigid(q: V, target = new THREE.Matrix4()) {
    const r = hypot(q.x, q.z), { elements: e } = this.matrix, R = this.chart.radius;
    if (r < 1e-6) target.identity();
    else {
      const a = r / R, c = cos(a), s = sin(a), x = q.x / r, z = q.z / r, k = c - 1;
      target.set(1 + x * x * k, x * s, x * z * k, 0, -x * s, c, -z * s, 0, x * z * k, z * s, 1 + z * z * k, 0, 0, 0, 0, 1);
    }
    turn.set(e[0]!, e[4]!, e[8]!, 0, e[1]!, e[5]!, e[9]!, 0, e[2]!, e[6]!, e[10]!, 0, 0, 0, 0, 1);
    target.premultiply(turn);
    this.point(q, p);
    spin(n.copy(q), target);
    const t = target.elements;
    t[12] = p.x - n.x; t[13] = p.y - n.y; t[14] = p.z - n.z;
    return target;
  }
}
const turn = new THREE.Matrix4();
/**
 * A map is true to the ground. High up a step on the map covers more air than that, and a ship in orbit would be drawn too
 * wide. So up there distances from what the camera hangs over are taken as they are.
 */
export const loft = (radius: number, y: number) => { const t = Math.min(1, Math.max(0, (y - 100) / 140)); return 1 + (radius / (radius + y) - 1) * t * t * (3 - 2 * t); };
/** Turns by the upper part of a matrix and keeps the length. */
export const spin = (v: V, { elements: e }: THREE.Matrix4) => { const { x, y, z } = v; return v.set(e[0]! * x + e[4]! * y + e[8]! * z, e[1]! * x + e[5]! * y + e[9]! * z, e[2]! * x + e[6]! * y + e[10]! * z); };

/** Where the planet is in the picture, for whatever the camera hangs over. */
export class Lens {
  /** From the planet, with its middle at 0, to the picture. */
  readonly globe = new THREE.Matrix4();
  readonly back = new THREE.Matrix4();
  /** Middle of the planet in the picture. */
  readonly center = new THREE.Vector3();

  /** `x` and `z` are where the camera is on the map. */
  aim(chart: Chart, x: number, z: number) {
    chart.axes(x, z, ex, n, ez);
    this.globe.set(ex.x, ex.y, ex.z, x, n.x, n.y, n.z, -chart.radius, ez.x, ez.y, ez.z, z, 0, 0, 0, 1);
    this.back.copy(this.globe).invert();
    this.center.set(x, -chart.radius, z);
    this.foot.x = x; this.foot.z = z;
  }
  /** From the picture to a map: for a ray that goes straight in the picture. */
  toMap(q: V, chart: Chart, target = new THREE.Vector3()) {
    chart.toMap(p.copy(q).applyMatrix4(this.back), target);
    const k = loft(chart.radius, target.y), { x, z } = this.foot;
    return target.set(x + (target.x - x) / k, target.y, z + (target.z - z) / k);
  }
  private foot = { x: 0, z: 0 };
}

/** The numbers that the shader wants. Things without a map are where their matrix says. */
export const wrapUniforms = () => ({ uWrap: { value: new THREE.Matrix4() }, uBall: { value: 0 }, uFoot: { value: new THREE.Vector2() } });
export function setWrap(u: ReturnType<typeof wrapUniforms>, w: Wrap | null | undefined) { u.uBall.value = w?.ball ?? 0; if (w) { u.uWrap.value = w.matrix; u.uFoot.value.set(w.foot.x, w.foot.z); } }

/** For vertex shaders: from the map to the picture. A `uBall` of 0 leaves things where they are. */
export const WRAP = /* glsl */ `
uniform mat4 uWrap; uniform float uBall; uniform vec2 uFoot;
vec3 wrapped(vec3 q){
  if (uBall <= 0.) return q;
  q.xz = uFoot + (q.xz - uFoot) * mix(1., uBall / (uBall + q.y), smoothstep(100., 240., q.y));
  float r = length(q.xz), a = r / uBall, s = r < 1e-3 ? 1. / uBall : sin(a) / r, h = sin(a * .5);
  return (uWrap * vec4((uBall + q.y) * s * q.x, q.y * cos(a) - 2. * uBall * h * h, (uBall + q.y) * s * q.z, 1.)).xyz;
}
vec3 turned(vec3 q, vec3 n){
  if (uBall <= 0.) return n;
  float r = length(q.xz); if (r < 1e-3) return mat3(uWrap) * n;
  vec2 d = q.xz / r; float a = r / uBall, s = sin(a), c = cos(a), k = dot(n.xz, d), out_ = k * c + n.y * s;
  vec2 side = n.xz - d * k + d * out_;
  return mat3(uWrap) * vec3(side.x, n.y * c - k * s, side.y);
}`;

/** How far one can see over a ball from this high up, to the point where the ground drops out of sight. */
export const horizon = (radius: number, height: number) => sqrt(Math.max(0, height * (2 * radius + height)));
