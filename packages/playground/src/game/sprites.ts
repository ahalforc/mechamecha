import * as THREE from 'three';
import { FX_QUAD } from '#engine';
import { COMMON } from '../engine/render/shaders.ts';
import { LAYER } from '../engine/assembly/unit.ts';
import type { RenderShared } from '../engine/render/pipeline.ts';
import { WRAP, wrapUniforms, type Hop } from './sphere.ts';

/**
 * Everything that flies, burns or bursts. The engine gives each effect of a unit its own mesh, which is fine for the
 * dozens on a mech but not for the thousands of sparks in a fight. Here all of them share two draw calls.
 *
 * How the quad stands depends on the kind:
 *   flat to the camera     glow, burst, fire, ring, orb, smoke
 *   along `axis`           spark, bolt, beam, crescent (`axis` is the whole length, `side` is the way a crescent travels)
 *   in a plane             wave, mark, reticle, pulse, sweep (`axis` and `side` are unit vectors in that plane. A sweep goes from `side` past `axis`)
 */
export const KIND = { glow: 0, burst: 1, fire: 2, ring: 3, orb: 4, smoke: 5, spark: 6, bolt: 7, beam: 8, crescent: 9, wave: 10, mark: 11, reticle: 12, pulse: 13, sweep: 14 } as const;
export type SpriteKind = keyof typeof KIND;
/** These cover what is behind them instead of adding light, and are drawn first. */
const COVERS = new Set<SpriteKind>(['smoke', 'mark']);

const VERT = /* glsl */ `
precision highp float;
in vec3 position; in vec3 iPos, iAxis, iSide, iCol; in vec4 iDat;
uniform mat4 viewMatrix, projectionMatrix; uniform float uClose;
out vec2 vUv; out float vZ; flat out vec3 vCol; flat out vec4 vDat; flat out float vDim;
${WRAP}
void main(){
  float size = iDat.x; int kind = int(iDat.y + .5);
  vUv = vec2(position.x, position.y * 2. - 1.); vCol = iCol; vDat = iDat;
  vec3 p, at = wrapped(iPos);
  if (kind >= 10) p = (viewMatrix * vec4(at + (turned(iPos, iAxis) * vUv.x + turned(iPos, iSide) * vUv.y) * size, 1.)).xyz;
  else if (kind >= 6) {
    vec3 a = (viewMatrix * vec4(at, 1.)).xyz, dir = (viewMatrix * vec4(wrapped(iPos + iAxis) - at, 0.)).xyz;
    p = a + dir * position.y;
    vec3 side = cross(dir, normalize(p)); side /= max(length(side), 1e-4);
    if (kind == 9 && dot(side, (viewMatrix * vec4(turned(iPos, iSide), 0.)).xyz) < 0.) side = -side;
    p += side * position.x * size;
    if (kind != 9) vUv.y = position.y;
  } else {
    float s = kind == 5 || kind == 2 ? iDat.w * 6.2832 : 0.;
    p = (viewMatrix * vec4(at, 1.)).xyz + vec3(mat2(cos(s), -sin(s), sin(s), cos(s)) * vUv * size, 0.);
  }
  // A camera that hangs close behind something small would be blinded by every blast, and walk through all of the dust.
  float gap = max(0., -(viewMatrix * vec4(at, 1.)).z) / (size * uClose + 1e-4);
  vDim = uClose <= 0. || kind > 5 ? 1. : kind == 5 ? smoothstep(.15, 1., gap / 3.) : mix(.2, 1., smoothstep(.2, 1., gap));
  vZ = -p.z; gl_Position = projectionMatrix * vec4(p, 1.);
}`;

const FRAG = /* glsl */ `
${COMMON}
uniform sampler2D uG0; uniform float uTime;
in vec2 vUv; in float vZ; flat in vec3 vCol; flat in vec4 vDat; flat in float vDim; out vec4 o;
vec3 heat(float i){ float by = bayer4(gl_FragCoord.xy); i = floor(i * 6. + by * .95) / 6.; return vCol * min(i, 1.) * 1.1 + mix(vCol, vec3(1.), .7) * smoothstep(.8, 1.35, i) * .72; }
void main(){
  int kind = int(vDat.y + .5); float t = vDat.z, seed = vDat.w * 50., size = vDat.x, d = length(vUv), x = abs(vUv.x), y = vUv.y, i = 0.;
  float far = texelFetch(uG0, ivec2(gl_FragCoord.xy), 0).w, slack = kind == 11 ? .9 : kind == 10 || kind == 12 ? .7 : kind < 6 ? size * .6 : .05;
  if (far > 0. && vZ - slack > far) discard;
  if (kind == 11 && (far <= 0. || far - vZ > 1.4)) discard; // scorch marks lie on something
  if (kind == 0) i = pow(max(0., 1. - d), 2.2) * 1.5 * (1. - t);
  else if (kind == 1) { float a = atan(vUv.y, vUv.x), sp = .4 + .6 * noise2(vec2(a * 3. + seed, seed)); i = (smoothstep(sp, sp * .15, d) * 1.6 + pow(max(0., 1. - d), 3.)) * (1. - t); }
  else if (kind == 2) {
    float n = noise2(vUv * 2.6 + seed + vec2(0., t * 2.)) * .65 + noise2(vUv * 6. - seed) * .35;
    float edge = 1. - d - (n - .3) * (.5 + t * 1.1) - t * .35;
    if (edge < 0.) discard;
    i = (.3 + edge * 2.2) * (1.35 - t * 1.25);
  }
  else if (kind == 3) i = smoothstep(.13 * (1. - t) + .03, 0., abs(d - .9)) * (1. - t) * 1.2 + smoothstep(.5, .95, d) * step(d, .92) * .22 * (1. - t);
  else if (kind == 4) { float w = noise2(vUv * 4. + vec2(seed, uTime * 5.)); i = smoothstep(.62, .3, d + (w - .5) * .25) * 1.5 + smoothstep(1., .45, d) * .4; }
  else if (kind == 5) {
    float n = noise2(vUv * 2.2 + seed) * .6 + noise2(vUv * 5.5 + seed * 2.) * .4, a = smoothstep(1., .25, d + (n - .4) * .8) * (1. - t) * 1.25 * vDim;
    if (a < bayer4(gl_FragCoord.xy)) discard;
    o = vec4(vCol * (.55 + floor((n + vUv.y * .25) * 4.) / 4. * .9), 1.); return;
  }
  else if (kind == 6) i = smoothstep(1., .1, x) * smoothstep(0., .8, y) * (1. - t) * 1.5;
  else if (kind == 7) { float n = noise2(vec2(vUv.x * 2., y * 6. - uTime * 34. + seed)); i = (smoothstep(.42, .1, x) * 1.6 + smoothstep(1., .2, x) * (.35 + .3 * n)) * smoothstep(0., .5, y) * smoothstep(1., .93, y); }
  else if (kind == 8) { float n = noise2(vec2(vUv.x * 2., y * 90. - uTime * 34. + seed)), k = 1. - t; i = (smoothstep(.45 * k, .1 * k, x) * 1.6 + smoothstep(1., .2, x) * (.3 + .35 * n)) * k; }
  else if (kind == 9) {
    float bow = (1. - y * y) * .95 - .35, w = .34 * pow(max(0., 1. - y * y), 1.2), e = bow - vUv.x;
    i = step(0., e) * smoothstep(w, 0., e) * 1.35 + smoothstep(.05, 0., abs(e)) * smoothstep(1., .7, abs(y)) * .6 + step(0., e) * smoothstep(w * 2.6, 0., e) * noise2(vec2(y * 14. + seed, e * 5. + uTime * 12.)) * .45;
    i *= (1. - t * t) * smoothstep(1., .85, abs(y));
  }
  else if (kind == 10) { float a = atan(vUv.y, vUv.x), n = noise2(vec2(a * 9. + seed, t * 4.)); i = smoothstep(.12, .0, abs(d - .88 - (n - .5) * .08)) * (1. - t) * 1.3 + smoothstep(.4, .9, d) * step(d, .9) * .3 * (1. - t); }
  else if (kind == 11) {
    float n = noise2(vUv * 3. + seed) * .6 + noise2(vUv * 9. + seed) * .4, a = smoothstep(1., .2, d + (n - .4) * .7) * (1. - smoothstep(.7, 1., t));
    if (a < bayer4(gl_FragCoord.xy) * .9 + .05) discard;
    o = vec4(vCol * step(.62, n) * (1. - smoothstep(0., .25, t)), .72); return;
  }
  else if (kind == 12) { float a = atan(vUv.y, vUv.x) / 6.2832; i = smoothstep(.035, .01, abs(d - .96)) * step(.3, fract(a * 20. + uTime * .4)) + step(d, t * .96) * (.16 + .1 * step(.5, fract(d * 9. - uTime * 2.))) + smoothstep(.03, 0., abs(d - t * .96)) * .8; }
  else if (kind == 14) {
    // The blade runs ahead, and the light it leaves behind goes out from the back.
    float a = atan(vUv.y, vUv.x), run = 1. - pow(1. - min(1., t * 1.9), 2.), head = mix(1.9, -1.9, run), behind = a - head, len = mix(2.9, .9, t);
    if (behind < 0. || d > 1.) discard;
    float tail = smoothstep(len, 0., behind), line = noise2(vec2(d * 26. + seed, a * 1.4)), inner = .42 + .3 * smoothstep(0., len, behind);
    i = tail * tail * smoothstep(inner, 1., d) * (.35 + 1.1 * line) + tail * smoothstep(.9, .97, d) * smoothstep(1., .98, d) * 1.1 + smoothstep(.16, 0., behind) * smoothstep(.3, .9, d) * .9 * step(t, .55);
    i *= 1. - smoothstep(.55, 1., t);
  }
  else { float a = atan(vUv.y, vUv.x), n = noise2(vec2(a * 4. + seed, uTime * 9.)); i = smoothstep(.12, .02, abs(d - .86 - (n - .5) * .08)) * (.5 + n) + smoothstep(.07, .01, abs(d - .58)) * step(.45, fract(a * 2.55 + seed)) * .6; i *= 1. - t * t; }
  i *= vDim;
  if (i < .07) discard;
  o = vec4(heat(i), 0.);
}`;

const MAX = 3600, STRIDE = 16;

/** One draw call: quads whose numbers are written afresh every frame. */
class Batch {
  readonly mesh: THREE.Mesh;
  private data = new Float32Array(MAX * STRIDE);
  private buffer = new THREE.InstancedInterleavedBuffer(this.data, STRIDE);
  private geometry = new THREE.InstancedBufferGeometry();
  private n = 0;

  constructor(material: THREE.Material, order: number) {
    this.buffer.setUsage(THREE.DynamicDrawUsage);
    this.geometry.setAttribute('position', FX_QUAD.getAttribute('position'));
    ([['iPos', 3, 0], ['iAxis', 3, 3], ['iSide', 3, 6], ['iCol', 3, 9], ['iDat', 4, 12]] as const).forEach(([name, size, at]) => this.geometry.setAttribute(name, new THREE.InterleavedBufferAttribute(this.buffer, size, at)));
    this.mesh = new THREE.Mesh(this.geometry, material);
    Object.assign(this.mesh, { frustumCulled: false, matrixAutoUpdate: false, matrixWorldAutoUpdate: false, renderOrder: order });
    this.mesh.layers.set(LAYER.fx);
  }

  add(kind: number, p: Vec, axis: Vec, side: Vec, c: Vec, size: number, t: number, seed: number) {
    if (this.n >= MAX) return;
    const { data } = this, o = this.n++ * STRIDE;
    data[o] = p.x; data[o + 1] = p.y; data[o + 2] = p.z; data[o + 3] = axis.x; data[o + 4] = axis.y; data[o + 5] = axis.z;
    data[o + 6] = side.x; data[o + 7] = side.y; data[o + 8] = side.z; data[o + 9] = c.x; data[o + 10] = c.y; data[o + 11] = c.z;
    data[o + 12] = size; data[o + 13] = kind; data[o + 14] = t; data[o + 15] = seed;
  }

  flush() {
    this.geometry.instanceCount = this.n;
    this.mesh.visible = this.n > 0;
    this.buffer.clearUpdateRanges();
    this.buffer.addUpdateRange(0, this.n * STRIDE);
    this.buffer.needsUpdate = true;
    this.n = 0;
  }
}

interface Vec { x: number; y: number; z: number }

export interface SpriteOpts {
  size: number;
  color: Vec;
  life: number;
  vel?: Vec | undefined;
  axis?: Vec | undefined;
  side?: Vec | undefined;
  /** Size at the end of its life, as a multiple of `size`. */
  grow?: number;
  /** Speed lost per second, as a rate. */
  drag?: number;
  /** Pull toward the ground. Negative rises. */
  gravity?: number;
  /** Seconds before it appears. */
  delay?: number;
}

interface Particle {
  kind: SpriteKind; age: number; life: number; size: number; grow: number; drag: number; gravity: number; seed: number;
  p: THREE.Vector3; v: THREE.Vector3; axis: THREE.Vector3; side: THREE.Vector3; c: THREE.Vector3;
}

const X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1), tmp = new THREE.Vector3();

export class Sprites {
  readonly object = new THREE.Group();
  /** Blasts and dust fade when the camera is closer to them than this many times their size. 0 for never. */
  readonly close = { value: 0 };
  /** The map that all of this happens on. */
  readonly map = wrapUniforms();
  private covers: Batch;
  private lights: Batch;
  private live: Particle[] = [];
  private spare: Particle[] = [];

  constructor(shared: RenderShared) {
    const material = new THREE.RawShaderMaterial({
      name: 'sprites', glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
      // A sprite that adds light writes no alpha. One that covers writes it.
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation,
      uniforms: { uG0: shared.fx.uG0, uTime: shared.fx.uTime, uClose: this.close, ...this.map },
    });
    this.covers = new Batch(material, -50);
    this.lights = new Batch(material, 50);
    this.object.add(this.covers.mesh, this.lights.mesh);
    this.object.matrixAutoUpdate = false;
  }

  get count() { return this.live.length; }

  /** Leaves a sprite behind that lives by itself. */
  emit(kind: SpriteKind, at: Vec, o: SpriteOpts) {
    if (this.live.length >= MAX - 400) return;
    const s = this.spare.pop() ?? { kind, age: 0, life: 1, size: 1, grow: 1, drag: 0, gravity: 0, seed: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), axis: new THREE.Vector3(), side: new THREE.Vector3(), c: new THREE.Vector3() };
    s.kind = kind; s.age = -(o.delay ?? 0); s.life = o.life; s.size = o.size; s.grow = o.grow ?? 1; s.drag = o.drag ?? 0; s.gravity = o.gravity ?? 0; s.seed = Math.random();
    s.p.copy(at as THREE.Vector3); s.c.copy(o.color as THREE.Vector3);
    if (o.vel) s.v.copy(o.vel as THREE.Vector3); else s.v.set(0, 0, 0);
    s.axis.copy((o.axis ?? X) as THREE.Vector3); s.side.copy((o.side ?? Z) as THREE.Vector3);
    this.live.push(s);
  }

  /** Draws a sprite for this frame only. */
  draw(kind: SpriteKind, at: Vec, size: number, color: Vec, t = 0, axis: Vec = X, side: Vec = Z, seed = 0) {
    (COVERS.has(kind) ? this.covers : this.lights).add(KIND[kind], at, axis, side, color, size, t, seed);
  }

  update(dt: number) {
    let n = 0;
    for (const s of this.live) {
      s.age += dt;
      if (s.age >= s.life) { this.spare.push(s); continue; }
      this.live[n++] = s;
      if (s.age < 0) continue;
      if (s.drag) s.v.multiplyScalar(Math.exp(-s.drag * dt));
      s.v.y -= s.gravity * dt;
      s.p.addScaledVector(s.v, dt);
      const t = s.age / s.life, axis = s.kind === 'spark' ? tmp.copy(s.v).multiplyScalar(0.05).clampLength(s.size * 2, 8) : s.axis;
      this.draw(s.kind, s.p, s.size * (1 + (s.grow - 1) * (1 - (1 - t) ** 2)), s.c, t, axis, s.side, s.seed);
    }
    this.live.length = n;
  }

  /** Sends what was drawn since the last call to the graphics card. */
  flush() { this.covers.flush(); this.lights.flush(); }

  /** Takes everything along to another map. */
  hop(h: Hop) { for (const s of this.live) { h.here(s.p); h.point(s.p); h.along(s.v); h.along(s.axis); h.along(s.side); } }

  clear() { this.spare.push(...this.live); this.live.length = 0; }
}
