import * as THREE from 'three';
import { LAYER, type FxMount, type Instance, type Unit } from '../assembly/unit.ts';
import type { FxDef, ShotKind } from '../model/builder.ts';
import { report } from './problems.ts';
import type { Slot } from '../model/slots.ts';
import type { PaletteTexture } from './palette.ts';
import type { RenderShared } from './pipeline.ts';
import { COMMON } from './shaders.ts';

/**
 * Effects are additive, drawn at art resolution after the hull and depth-tested by
 * hand against the G-buffer. Each kind is a factory registered by name; parts refer
 * to them through `b.fx(kind, params)`.
 */

export interface FxFrame {
  time: number;
  dt: number;
  /** 0..1 engine output. */
  throttle: number;
  /** 0..1.6 reactor output: brightens and enlarges energy effects. */
  power: number;
  deploy: number;
  firing: boolean;
  camera: THREE.Camera;
  /** What the unit is aiming at. Null means straight ahead. */
  aim: THREE.Vector3 | null;
  /** Metres per second that the whole unit moves. A blade that is only carried along leaves no trail then. */
  drift?: THREE.Vector3;
}

export interface FxInstance {
  object: THREE.Object3D;
  update?(f: FxFrame): void;
  /** Light cast on nearby armour, in unit space. */
  light?(f: FxFrame): { radius: number; color: THREE.Vector3; at?: THREE.Vector3 } | null;
}

export interface FxHost {
  mount: FxMount;
  def: FxDef;
  color: THREE.Vector3;
  seed: number;
  material(frag: string, uniforms?: Record<string, THREE.IUniform>, vert?: string, extra?: THREE.ShaderMaterialParameters): THREE.RawShaderMaterial;
}

export type FxFactory = (host: FxHost) => FxInstance;
const kinds = new Map<string, FxFactory>();
/**
 * Adds an effect that parts can place with `b.fx('name', { ...params })`.
 *
 *     registerFx('ping', (h) => {
 *       const mesh = new THREE.Mesh(FX_QUAD, h.material(`void main(){ depthTest(0.); float i = 1. - length(vUv); if (i < .07) discard; o = vec4(heat(i), 1.); }`,
 *         { uR: { value: Number(h.def.r) } }, BILLBOARD_VERT));
 *       return { object: mesh };
 *     });
 *
 * Fragment shaders get `vUv`, `uTime`, `uPower`, `uSeed`, `uColor`, `depthTest(slack)` and `heat(i)`.
 */
export function registerFx(kind: string, factory: FxFactory) {
  if (kinds.has(kind)) report(`Two effects are called "${kind}". Kept the first.`);
  else kinds.set(kind, factory);
}
export const fxKinds = () => [...kinds.keys()];

/* ------------------------------------- shaders ----------------------------------- */

const FX_HEAD = /* glsl */ `
${COMMON}
uniform sampler2D uG0; uniform vec2 uRes; uniform float uTime, uPower, uSeed, uUnit; uniform vec3 uColor;
in vec2 vUv; in float vZ; out vec4 o;
void depthTest(float slack){ float d = texelFetch(uG0, ivec2(gl_FragCoord.xy), 0).w; if (d > 0. && vZ - slack * uUnit > d) discard; }
/* Banded light: dim fringe, body colour, white core. */
vec3 heat(float i){ float by = bayer4(gl_FragCoord.xy); i = floor(i * 6. + by * .95) / 6.; return uColor * min(i, 1.) * 1.1 + mix(uColor, vec3(1.), .7) * smoothstep(.8, 1.35, i) * .72; }
`;

/** Quad stretched along local Z that always turns its flat side to the camera. */
export const AXIAL_VERT = /* glsl */ `
precision highp float;
in vec3 position; uniform mat4 modelViewMatrix, projectionMatrix; uniform float uR, uLen, uBack, uUnit;
out vec2 vUv; out float vZ;
void main(){
  vec3 a = (modelViewMatrix * vec4(0., 0., -uBack, 1.)).xyz, b = (modelViewMatrix * vec4(0., 0., uLen + uBack, 1.)).xyz;
  vec3 p = mix(a, b, position.y);
  vec3 dir = b - a;
  vec3 view = projectionMatrix[3][3] > .5 ? vec3(0., 0., -1.) : normalize(p);
  vec3 side = cross(dir, view); float l = length(side);
  side = l > 1e-4 ? side / l : vec3(1., 0., 0.);
  p += side * position.x * uR * uUnit;
  vUv = vec2(position.x, position.y); vZ = -p.z;
  gl_Position = projectionMatrix * vec4(p, 1.);
}`;

/** Camera-facing square of half-size uR. */
export const BILLBOARD_VERT = /* glsl */ `
precision highp float;
in vec3 position; uniform mat4 modelViewMatrix, projectionMatrix; uniform float uR, uUnit; out vec2 vUv; out float vZ;
void main(){ vec4 p = modelViewMatrix * vec4(0., 0., 0., 1.); vec2 q = vec2(position.x, position.y * 2. - 1.); p.xy += q * uR * uUnit; vUv = q; vZ = -p.z; gl_Position = projectionMatrix * p; }`;

/** Flat square of half-size uR across the local Z axis. */
const DISC_VERT = /* glsl */ `
precision highp float;
in vec3 position; uniform mat4 modelViewMatrix, projectionMatrix; uniform float uR; out vec2 vUv; out float vZ;
void main(){ vUv = vec2(position.x, position.y * 2. - 1.); vec4 p = modelViewMatrix * vec4(vUv * uR, 0., 1.); vZ = -p.z; gl_Position = projectionMatrix * p; }`;

/** Stretched along local Z like AXIAL_VERT, with x = 1 always on the side that uAhead points to. */
const CRESCENT_VERT = /* glsl */ `
precision highp float;
in vec3 position; uniform mat4 modelViewMatrix, viewMatrix, projectionMatrix; uniform float uR, uUnit; uniform vec3 uAhead; out vec2 vUv; out float vZ;
void main(){
  vUv = vec2(position.x, position.y * 2. - 1.);
  vec3 c = modelViewMatrix[3].xyz, dir = normalize(modelViewMatrix[2].xyz);
  vec3 side = normalize(cross(dir, projectionMatrix[3][3] > .5 ? vec3(0., 0., -1.) : normalize(c)) + 1e-5);
  if (dot(side, (viewMatrix * vec4(uAhead, 0.)).xyz) < 0.) side = -side;
  vec3 p = c + (dir * vUv.y + side * vUv.x) * uR * uUnit; vZ = -p.z; gl_Position = projectionMatrix * vec4(p, 1.);
}`;

/** World-space Bezier ribbon, drawn between uTail and uHead. */
const RIBBON_VERT = /* glsl */ `
precision highp float;
in vec3 position; uniform mat4 viewMatrix, projectionMatrix; uniform float uR, uHead, uTail, uUnit; uniform vec3 uP[4]; out vec2 vUv; out float vZ;
void main(){
  float s = mix(uTail, uHead, position.y), q = 1. - s;
  vec3 w = q * q * q * uP[0] + 3. * q * q * s * uP[1] + 3. * q * s * s * uP[2] + s * s * s * uP[3];
  vec3 d = q * q * (uP[1] - uP[0]) + 2. * q * s * (uP[2] - uP[1]) + s * s * (uP[3] - uP[2]);
  vec3 p = (viewMatrix * vec4(w, 1.)).xyz, side = cross((viewMatrix * vec4(d, 0.)).xyz, projectionMatrix[3][3] > .5 ? vec3(0., 0., -1.) : normalize(p));
  p += side / max(length(side), 1e-4) * position.x * uR * uUnit * (.35 + .65 * position.y);
  vUv = position.xy; vZ = -p.z; gl_Position = projectionMatrix * vec4(p, 1.);
}`;

/** Vertices already in world space, `fade` from 1 (new) to 0 (old). */
const TRAIL_VERT = /* glsl */ `
precision highp float;
in vec3 position; in vec2 uv; uniform mat4 viewMatrix, projectionMatrix; out vec2 vUv; out float vZ;
void main(){ vec4 p = viewMatrix * vec4(position, 1.); vUv = uv; vZ = -p.z; gl_Position = projectionMatrix * p; }`;

const MESH_VERT = /* glsl */ `
precision highp float;
in vec3 position; in vec2 uv; uniform mat4 modelViewMatrix, projectionMatrix; out vec2 vUv; out float vZ; out vec3 vL; out vec3 vV;
void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); vUv = uv; vL = position; vV = p.xyz; vZ = -p.z; gl_Position = projectionMatrix * p; }`;

/** The square every sprite effect is drawn on. x in -1..1, y in 0..1, which both vertex shaders above expect. */
export const FX_QUAD = new THREE.BufferGeometry();
FX_QUAD.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 0, 0, 1, 1, 0, -1, 1, 0], 3));

/** Strip of cells with x in -1..1 and y in 0..1. */
function strip(cells: number) {
  const g = new THREE.BufferGeometry(), at: number[] = [];
  for (let i = 0; i < cells; i++) {
    const a = i / cells, b = (i + 1) / cells;
    at.push(-1, a, 0, 1, a, 0, 1, b, 0, -1, a, 0, 1, b, 0, -1, b, 0);
  }
  return g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
}
const RIBBON = strip(28);

function quad(mat: THREE.Material, geometry = FX_QUAD) {
  const m = new THREE.Mesh(geometry, mat);
  m.frustumCulled = false;
  return m;
}

const num = (d: FxDef, k: string, fallback = 1) => (typeof d[k] === 'number' ? (d[k] as number) : fallback);

/* -------------------------------------- kinds ------------------------------------ */

registerFx('flame', (h) => {
  const r = num(h.def, 'r'), len = num(h.def, 'len');
  const u = { uR: { value: r }, uLen: { value: len }, uBack: { value: r * 0.2 }, uT: { value: 0 } };
  const plume = quad(h.material(/* glsl */ `uniform float uT;
    void main(){ depthTest(0.);
      float y = vUv.y, x = abs(vUv.x);
      float n = noise2(vec2(vUv.x * 3. + uSeed, y * 7. - uTime * 16.)) * .6 + noise2(vec2(vUv.x * 7., y * 16. - uTime * 30. + uSeed)) * .4;
      float w = mix(.72, .08, pow(y, .75)) * (1. + .1 * sin(uTime * 50. + uSeed));
      float body = smoothstep(w, w * .25, x + (n - .5) * .32 * y);
      float dia = .5 + .5 * cos(y * 26. - 1.); // shock diamonds
      float i = body * (1.15 - y * 1.05) * (.8 + .5 * dia * smoothstep(.6, .1, y) * smoothstep(.35, .0, x)) + smoothstep(w * .4, 0., x) * smoothstep(.55, 0., y) * .7;
      i *= uT; if (i < .07) discard; o = vec4(heat(i), 1.); }`, u, AXIAL_VERT));
  // The quad runs along +Z; flames blow along -Z.
  const g = new THREE.Group();
  plume.scale.z = -1;
  plume.updateMatrix();
  const disc = quad(h.material(/* glsl */ `uniform float uT; void main(){ depthTest(uSlack); float d = length(vUv); float i = smoothstep(1., .0, d); i *= i * uT * 1.1; if (i < .06) discard; o = vec4(heat(i), 1.); }`.replace('uniform float uT;', 'uniform float uT, uSlack;'), { uR: { value: r * 1.9 }, uT: u.uT, uSlack: { value: r * 0.8 } }, BILLBOARD_VERT));
  g.add(plume, disc);
  return {
    object: g,
    update(f) {
      const t = h.def.always ? Math.max(0.55, f.throttle) : f.throttle;
      u.uT.value = t < 0.02 ? 0 : 0.45 + t * 0.85;
      u.uLen.value = len * (0.18 + t * 0.95) * (0.94 + 0.06 * Math.sin(f.time * 43 + h.seed));
      g.visible = u.uT.value > 0;
    },
    light: (f) => (u.uT.value > 0 ? { radius: r * 6.5, color: h.color.clone().multiplyScalar(0.35 + f.throttle * 0.9), at: new THREE.Vector3(0, 0, -r * 0.8) } : null),
  };
});

registerFx('orb', (h) => {
  const r = num(h.def, 'r');
  const u = { uR: { value: r * 1.7 }, uSwirl: { value: num(h.def, 'swirl') }, uSlack: { value: r } };
  const m = quad(h.material(/* glsl */ `uniform float uSwirl, uSlack;
    void main(){ depthTest(uSlack);
      float d = length(vUv) * 1.7; float i = 0.;
      if (d < 1.) { vec3 n = vec3(vUv * 1.7, sqrt(1. - d * d)); float a = uTime * .9 * uSwirl; n.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * n.xz;
        float s = noise3(n * 3. + vec3(0., uTime * .7, uSeed)); s = abs(s - .5) * 2.;
        i = .16 + (1. - smoothstep(.0, .28, s)) * .6 + pow(1. - d, 2.) * .3; }
      i += exp(-max(0., d - .92) * 5.) * .34 * step(.92, d);
      i *= .45 + .55 * uPower + .07 * sin(uTime * 9. + uSeed); i *= smoothstep(1.7, 1.2, d);
      if (i < .06) discard; o = vec4(heat(i), 1.); }`, u, BILLBOARD_VERT));
  return { object: m, light: (f) => ({ radius: r * 7.5, color: h.color.clone().multiplyScalar(0.9 * f.power) }) };
});

registerFx('beam', (h) => {
  const r = num(h.def, 'r'), len = num(h.def, 'len');
  const u = { uR: { value: r * 3.4 }, uLen: { value: len }, uBack: { value: r * 1.6 }, uOn: { value: 1 }, uAsp: { value: len / r } };
  const m = quad(h.material(/* glsl */ `uniform float uOn, uAsp;
    void main(){ depthTest(0.);
      float L = uAsp + 3.2; float y = vUv.y * L - 1.6; float x = vUv.x * 3.4;
      float cy = clamp(y, 0., uAsp); float taper = mix(1., .55, smoothstep(.75, 1., y / uAsp));
      float d = length(vec2(x / taper, y - cy));
      float n = noise2(vec2(y * .5 - uTime * 14., x + uSeed));
      float i = smoothstep(1.15, .5, d) * 1.4 + smoothstep(3.2, .9, d) * (.3 + .16 * n);
      i *= uOn; if (i < .07) discard; o = vec4(heat(i), 1.); }`, u, AXIAL_VERT));
  return {
    object: m,
    update(f) {
      const on = h.def.deployed ? f.deploy : 1;
      u.uOn.value = on > 0.02 ? (0.8 + 0.25 * f.power) * (0.96 + 0.04 * Math.sin(f.time * 60)) : 0;
      u.uLen.value = Math.max(0.001, len * on);
      u.uAsp.value = u.uLen.value / r;
      m.visible = on > 0.02;
    },
    light: (f) => (m.visible ? { radius: Math.max(len * 0.55, r * 9), color: h.color.clone().multiplyScalar(0.75 * f.power), at: new THREE.Vector3(0, 0, u.uLen.value * 0.4) } : null),
  };
});

registerFx('halo', (h) => {
  const r = num(h.def, 'r'), w = num(h.def, 'w', 0.05);
  const geo = new THREE.RingGeometry(r - w / 2, r + w / 2, 72, 1);
  const uv = geo.getAttribute('uv'), pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) uv.setXY(i, Math.atan2(pos.getY(i), pos.getX(i)) / (Math.PI * 2) + 0.5, 0);
  const m = new THREE.Mesh(geo, h.material(/* glsl */ `in vec3 vL; uniform float uDash, uSpeed;
    void main(){ depthTest(0.); float a = atan(vL.y, vL.x) / 6.2832; float on = uDash > 0. ? step(.32, fract((a + uTime * uSpeed * .15) * uDash)) : 1.;
      float run = pow(fract(a - uTime * uSpeed), 6.); float i = on * (.55 + run * .8) * (.5 + .5 * uPower); if (i < .05) discard; o = vec4(heat(i), 1.); }`,
    { uDash: { value: num(h.def, 'dashes', 0) }, uSpeed: { value: num(h.def, 'speed', 0.2) } }, MESH_VERT, { side: THREE.DoubleSide }));
  m.frustumCulled = false;
  return { object: m };
});

registerFx('flare', (h) => {
  const r = num(h.def, 'r'), blink = num(h.def, 'blink', 0);
  const m = quad(h.material(/* glsl */ `uniform float uBlink, uSlack;
    void main(){ depthTest(uSlack); vec2 p = abs(vUv); float d = length(p);
      float i = pow(max(0., 1. - d), 3.) * .85 + smoothstep(.06, .0, p.y) * pow(max(0., 1. - p.x), 2.) * .55 + smoothstep(.05, 0., p.x) * pow(max(0., 1. - p.y * 1.6), 2.) * .3;
      if (uBlink > 0.) i *= step(.78, fract(uTime * uBlink + uSeed)); i *= .6 + .4 * uPower;
      if (i < .08) discard; o = vec4(heat(i), 1.); }`, { uR: { value: r * 1.6 }, uBlink: { value: blink }, uSlack: { value: r * 0.7 } }, BILLBOARD_VERT));
  return { object: m };
});

registerFx('arc', (h) => {
  const a = new THREE.Vector3(...(h.def.a as [number, number, number])), b = new THREE.Vector3(...(h.def.b as [number, number, number]));
  const len = a.distanceTo(b), amp = num(h.def, 'amp', 0.15);
  const m = quad(h.material(/* glsl */ `
    float path(float y, float k){ float t = floor(uTime * 14. + k * 7.); return (noise2(vec2(y * 7., t * 3.1 + uSeed + k * 31.)) - .5) * 1.5 + (noise2(vec2(y * 21., t * 5.7 + k * 11.)) - .5) * .5; }
    void main(){ depthTest(.1); float env = sin(vUv.y * 3.1416); float i = 0.;
      for (int k = 0; k < 2; k++) { float d = abs(vUv.x - path(vUv.y, float(k)) * env); float w = fwidth(vUv.x) * .9; float on = step(.35, hash1(floor(uTime * 9. + float(k) * 3.) + uSeed)); i += (smoothstep(w * 1.6, w * .4, d) * 1.2 + smoothstep(.3, 0., d) * .2) * on; }
      i *= uPower; if (i < .06) discard; o = vec4(heat(i), 1.); }`, { uR: { value: amp }, uLen: { value: len }, uBack: { value: 0 } }, AXIAL_VERT));
  m.position.copy(a);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), b.clone().sub(a).normalize());
  m.updateMatrix();
  const g = new THREE.Group();
  g.add(m);
  return { object: g };
});

registerFx('shield', (h) => {
  const r = num(h.def, 'r'), arc = (num(h.def, 'arc', 70) * Math.PI) / 180;
  const geo = new THREE.SphereGeometry(r, 40, 20, 0, Math.PI * 2, 0, arc);
  geo.rotateX(Math.PI / 2);
  const u = { uOn: { value: 1 }, uRad: { value: r } };
  const m = new THREE.Mesh(geo, h.material(/* glsl */ `in vec3 vL; in vec3 vV; uniform float uOn, uRad;
    void main(){ depthTest(0.);
      vec2 uv = vL.xy / uRad * 7.; vec2 s = vec2(1., 1.7320508); vec4 hc = floor(vec4(uv, uv - vec2(.5, 1.)) / s.xyxy) + .5; vec4 q = vec4(uv - hc.xy * s, uv - (hc.zw + .5) * s);
      vec2 g = dot(q.xy, q.xy) < dot(q.zw, q.zw) ? q.xy : q.zw; float e = max(dot(abs(g), s * .5), abs(g.x));
      float rim = smoothstep(.55, 1., length(vL.xy) / uRad); vec3 nn = normalize(cross(dFdx(vV), dFdy(vV))); float fr = pow(1. - abs(nn.z), 2.);
      float wave = smoothstep(.12, 0., abs(fract(length(vL.xy) / uRad - uTime * .35) - .5));
      float i = step(.43, e) * (.24 + wave * .4) + fr * .35 + rim * .18 + .03; i *= uOn; if (i < .08) discard; o = vec4(heat(i * .85) * .8, 1.); }`, u, MESH_VERT, { side: THREE.DoubleSide }));
  m.frustumCulled = false;
  return { object: m, update(f) { u.uOn.value = (h.def.deployed ? f.deploy : 1) * (0.6 + 0.4 * f.power); m.visible = u.uOn.value > 0.03; } };
});

registerFx('motes', (h) => {
  const n = Math.round(num(h.def, 'n', 24)), r = num(h.def, 'r');
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n * 3; i++) pos[i] = Math.abs(Math.sin(i * 91.7 + h.seed * 13.3) * 43758.5) % 1;
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.Points(geo, h.material(/* glsl */ `in float vA; void main(){ depthTest(0.); if (vA < .08) discard; o = vec4(heat(vA), 1.); }`,
    { uR: { value: r }, uRise: { value: num(h.def, 'rise', 0.4) }, uSize: { value: num(h.def, 'size', 1) } }, /* glsl */ `
    precision highp float; in vec3 position; uniform mat4 modelViewMatrix, projectionMatrix, modelMatrix; uniform float uR, uRise, uTime, uSize, uPower; out vec2 vUv; out float vZ; out float vA;
    void main(){ float t = fract(position.x * 7. + uTime * (.16 + position.y * .3)); float a = position.x * 6.2832 + uTime * (position.z - .5) * 1.5; float rr = uR * sqrt(position.y) * (.4 + .6 * t);
      vec4 w = modelMatrix * vec4(cos(a) * rr, (position.z - .5) * uR, sin(a) * rr, 1.); vec4 p = modelViewMatrix * vec4(cos(a) * rr, (position.z - .5) * uR + t * uRise * uR, sin(a) * rr, 1.);
      vA = sin(t * 3.1416) * (.5 + .5 * uPower); vUv = vec2(0.); vZ = -p.z; gl_Position = projectionMatrix * p; gl_PointSize = uSize * (position.x > .7 ? 2. : 1.); }`));
  m.frustumCulled = false;
  return { object: m };
});

/* ------------------------------------- weapons fire ------------------------------- */

interface Shot {
  kind: ShotKind;
  age: number;
  life: number;
  size: number;
  color: THREE.Vector3;
  mesh: THREE.Mesh;
  flash: THREE.Mesh;
  from: THREE.Matrix4;
  mount: FxMount;
  swerve: number;
  /** Direction of travel, for a crescent. */
  ahead: THREE.Vector3;
}

/** Half-width of each shot at size 1. */
const SHOT_R: Record<ShotKind, number> = { beam: 0.34, bolt: 0.2, shell: 0.12, missile: 0.16, homing: 0.15, pulse: 0.25, slash: 1 };
const SHOT_LIFE: Record<ShotKind, number> = { beam: 0.6, bolt: 0.9, shell: 0.7, missile: 1.7, homing: 1.4, pulse: 0.8, slash: 0.6 };
const SHOT_SPEED: Record<ShotKind, number> = { beam: 0, bolt: 5, shell: 8, missile: 2.4, homing: 0, pulse: 3, slash: 3.2 };

/** Everything but the head and vertex shader. `uA` is brightness. */
const SHOT_FRAG = {
  streak: (noise: number, cap: string) => /* glsl */ `uniform float uA; void main(){ depthTest(0.); float x = abs(vUv.x), y = vUv.y; float n = noise2(vec2(vUv.x * 2., y * ${noise}. - uTime * 34. + uSeed)); float i = (smoothstep(.42, .1, x) * 1.5 + smoothstep(1., .2, x) * (.35 + .3 * n)) * ${cap} * uA; if (i < .07) discard; o = vec4(heat(i), 1.); }`,
  missile: /* glsl */ `uniform float uA; void main(){ depthTest(0.); float x = abs(vUv.x), y = vUv.y; float puff = noise2(vec2(vUv.x * 2., y * 9. - uTime * 9. + uSeed)); float w = mix(.95, .2, y); float i = smoothstep(w, w * .3, x) * y * y * .5 * (.4 + puff) + smoothstep(.35, 0., x) * smoothstep(.8, .97, y) * 1.5; i *= uA; if (i < .07) discard; o = vec4(heat(i), 1.); }`,
  homing: /* glsl */ `uniform float uA; void main(){ depthTest(0.); float x = abs(vUv.x), y = vUv.y; float i = (smoothstep(.5, .1, x) * (.25 + 1.2 * y * y) + smoothstep(1., .3, x) * .3 * y) * smoothstep(0., .2, y) * uA; if (i < .07) discard; o = vec4(heat(i), 1.); }`,
  /** A thin broken ring with a fainter one inside it. */
  pulse: /* glsl */ `uniform float uA; void main(){ depthTest(0.); float d = length(vUv), a = atan(vUv.y, vUv.x); float n = noise2(vec2(a * 4. + uSeed, uTime * 9.)); float i = smoothstep(.09, .02, abs(d - .88 - (n - .5) * .08)) * (.35 + n) + smoothstep(.05, .01, abs(d - .62)) * step(.45, fract(a * 2.55 + uSeed)) * .5; i *= uA; if (i < .07) discard; o = vec4(heat(i), 1.); }`,
  slash: /* glsl */ `uniform float uA; void main(){ depthTest(0.); float y = vUv.y, bow = (1. - y * y) * .95 - .35; float w = .34 * pow(max(0., 1. - y * y), 1.2); float d = bow - vUv.x; float i = step(0., d) * smoothstep(w, 0., d) * 1.35 + smoothstep(.05, 0., abs(d)) * smoothstep(1., .7, abs(y)) * .6 + step(0., d) * smoothstep(w * 2.6, 0., d) * noise2(vec2(y * 14. + uSeed, d * 5. + uTime * 12.)) * .45; i *= uA * smoothstep(1., .85, abs(y)); if (i < .07) discard; o = vec4(heat(i), 1.); }`,
} as const;

const TRAIL = 44;
/** Places filled in between two frames, seconds until a trail is gone. A fast blade covers a quarter turn in one frame, which has to look round. */
const FILL = 4, LINGER = 0.2;
/** Muzzles are only places, except on a blade, which draws a trail whenever its tip moves fast. */
registerFx('muzzle', (h) => {
  if (h.def.shot !== 'slash') return { object: new THREE.Object3D() };
  const pos = new THREE.BufferAttribute(new Float32Array(TRAIL * 6), 3), uv = new THREE.BufferAttribute(new Float32Array(TRAIL * 4), 2);
  const geo = new THREE.BufferGeometry().setAttribute('position', pos).setAttribute('uv', uv);
  geo.setIndex(Array.from({ length: TRAIL - 1 }, (_, i) => [0, 1, 3, 0, 3, 2].map((k) => i * 2 + k)).flat());
  const mesh = new THREE.Mesh(geo, h.material(/* glsl */ `void main(){ depthTest(0.); float y = vUv.y, line = noise2(vec2(y * 26. + uSeed, 3.)); float x = vUv.x, i = x * x * smoothstep(.1, 1., y) * (.25 + .9 * line) + smoothstep(.93, 1., y) * x * .8 + smoothstep(.72, 1., x) * smoothstep(.2, .9, y) * .7; if (i < .07) discard; o = vec4(heat(i) * min(1., .55 / max(.01, dot(uColor, vec3(.3, .59, .11)))), 1.); }`, {}, TRAIL_VERT));
  const past: { base: THREE.Vector3; tip: THREE.Vector3; time: number; heat: number }[] = [];
  const len = num(h.def, 'len');
  return {
    object: mesh,
    update(f) {
      const m = h.mount.object.matrixWorld;
      const base = new THREE.Vector3(0, 0, len * 0.15).applyMatrix4(m), tip = new THREE.Vector3(0, 0, len).applyMatrix4(m);
      // A blade that was thrown, or caught again, starts a new trail.
      if (past[0] && past[0].base.distanceTo(base) > len * 0.8 + 45 * f.dt) past.length = 0;
      const last = past[0];
      if (f.dt > 0) {
        const way = last ? tip.clone().sub(last.tip).divideScalar(f.dt) : new THREE.Vector3(), speed = (f.drift ? way.sub(f.drift) : way).length();
        // By the length that can be seen. The unit may be drawn smaller than it was built.
        const heat = Math.min(1, Math.max(0, (speed * 0.85) / tip.distanceTo(base) - 6) / 6) * (h.mount.inst.limb?.edge ?? 1);
        // The tip goes around the hand, not straight from one place to the next.
        const fill = last && heat > 0 ? FILL : 1, reach = tip.distanceTo(base), from = last?.tip.clone().sub(last.base), to = tip.clone().sub(base);
        for (let i = 1; i < fill; i++) {
          const k = i / fill, b = last!.base.clone().lerp(base, k);
          past.unshift({ base: b, tip: from!.clone().lerp(to, k).setLength(reach).add(b), time: f.time - f.dt * (1 - k), heat: last!.heat + (heat - last!.heat) * k });
        }
        past.unshift({ base, tip, time: f.time, heat });
        past.length = Math.min(past.length, TRAIL);
      }
      for (let i = 0; i < TRAIL; i++) {
        const p = past[Math.min(i, past.length - 1)] ?? { base, tip, time: f.time, heat: 0 };
        const fade = Math.max(0, 1 - (f.time - p.time) / LINGER) * p.heat;
        pos.setXYZ(i * 2, p.base.x, p.base.y, p.base.z); pos.setXYZ(i * 2 + 1, p.tip.x, p.tip.y, p.tip.z);
        uv.setXY(i * 2, fade, 0); uv.setXY(i * 2 + 1, fade, 1);
      }
      pos.needsUpdate = uv.needsUpdate = true;
      mesh.visible = past.some((p) => p.heat > 0 && f.time - p.time < LINGER);
    },
  };
});

/* -------------------------------------- system ----------------------------------- */

/** Owns every live effect of a unit plus projectiles in flight. */
export class FxSystem {
  readonly world = new THREE.Group();
  private live: { fx: FxInstance; mount: FxMount }[] = [];
  private muzzles: { mount: FxMount; next: number; folds: boolean }[] = [];
  private shots: Shot[] = [];
  private held = 0;
  /** Length scale for projectiles, normally the unit radius. */
  reach = 10;
  /** How big the unit is drawn, compared to how it was built. Sprites turn to the camera, so they do not learn that from their place in the world. */
  readonly size: THREE.IUniform<number> = { value: 1 };

  constructor(private shared: RenderShared, private palette: PaletteTexture) {
    this.world.matrixAutoUpdate = false;
  }

  private material(uniforms: Record<string, THREE.IUniform>, frag: string, vert = BILLBOARD_VERT, extra: THREE.ShaderMaterialParameters = {}) {
    const s = this.shared.fx;
    return new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3, vertexShader: vert, fragmentShader: FX_HEAD + frag, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation,
      uniforms: { uG0: s.uG0, uTime: s.uTime, uRes: s.uRes, uPower: s.uPower, uUnit: this.size, ...uniforms }, ...extra,
    });
  }

  /** Recreates effects after a rebuild. */
  attach(unit: Unit) {
    this.release();
    let n = 0;
    for (const inst of unit.instances) {
      for (const mount of inst.fx) {
        const factory = kinds.get(mount.def.kind);
        // One bad effect should not cost the whole unit. The tests catch it for good.
        if (!factory) { report(`Part "${inst.def.id}" uses unknown effect "${mount.def.kind}".`); continue; }
        const seed = (n++ * 7.31) % 50;
        const color = this.palette.color((mount.def.color as Slot) ?? 'glow', inst.row);
        const host: FxHost = {
          mount, def: mount.def, color, seed,
          // The name shows up in shader errors.
          material: (frag, uniforms = {}, vert, extra) => this.material({ uColor: { value: color }, uSeed: { value: seed }, ...uniforms }, frag, vert, { name: `effect "${mount.def.kind}"`, ...extra }),
        };
        const fx = factory(host);
        fx.object.traverse((o) => { o.matrixAutoUpdate = false; o.matrixWorldAutoUpdate = false; o.layers.set(LAYER.fx); o.frustumCulled = false; });
        mount.object.add(fx.object);
        this.live.push({ fx, mount });
        if (mount.def.kind === 'muzzle') this.muzzles.push({ mount, next: 0, folds: inst.joints.some((j) => j.def.deploy !== undefined) });
      }
    }
  }

  private release() {
    for (const { fx } of this.live) fx.object.traverse((o) => { const { material, geometry } = o as THREE.Mesh; if (material) this.retire(material as THREE.RawShaderMaterial); if (geometry && geometry !== FX_QUAD && geometry !== RIBBON) geometry.dispose(); });
    for (const s of this.shots) this.drop(s);
    this.shots = [];
    this.live = [];
    this.muzzles = [];
  }

  /**
   * Throws a material away, but keeps the first one of each shader. Three deletes a program with
   * its last material, and compiling them all again on every edit makes sliders stutter.
   */
  private retire(m: THREE.RawShaderMaterial) {
    const key = m.vertexShader + m.fragmentShader, kept = this.shared.warm.get(key);
    if (!kept && this.shared.renderer.properties.has(m)) this.shared.warm.set(key, m);
    else if (kept !== m) m.dispose();
  }

  update(f: FxFrame, unit: Unit) {
    for (const { fx, mount } of this.live) {
      mount.object.visible = !mount.def.deployed || f.deploy > 0.04;
      fx.update?.(f);
      fx.object.traverse((o) => { if (o.parent) o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix); });
    }
    this.held = f.firing ? this.held + f.dt : 0;
    let blades = 0;
    for (const m of this.muzzles) {
      // Two swords cut one after the other.
      const delay = num(m.mount.def, 'delay', 0) + (m.mount.def.shot === 'slash' ? blades++ * 0.17 : 0);
      if (!f.firing) { m.next = delay; continue; }
      if (m.folds && f.deploy < 0.75) { m.next = this.held + delay; continue; }
      const blade = m.mount.def.shot === 'slash';
      if (this.held >= m.next && this.shots.length < 160 && !(blade && unit.busy(m.mount))) {
        m.next = Math.max(m.next + 1 / num(m.mount.def, 'rate', 1), this.held);
        // A blade first has to swing, and may come through more than once.
        for (const wait of blade ? unit.strike(m.mount) : [0]) this.fire(m.mount, unit, f.aim, wait);
        unit.recoil(m.mount);
      }
    }
    this.shots = this.shots.filter((s) => {
      s.age += f.dt;
      if (s.age > s.life) { this.drop(s); return false; }
      this.fly(s);
      return true;
    });
  }

  private fire(mount: FxMount, unit: Unit, aim: THREE.Vector3 | null, wait: number) {
    const kind = mount.def.shot as ShotKind, size = kind === 'slash' ? num(mount.def, 'len') : num(mount.def, 'size');
    const from = mount.object.matrixWorld.clone(), ahead = new THREE.Vector3().setFromMatrixColumn(unit.object.matrixWorld, 2).normalize();
    const swerve = (Math.random() - 0.5) * 2;
    const color = this.palette.color((mount.def.color as Slot) ?? 'energy', mount.inst.row);
    const flash = quad(this.material({ uColor: { value: color }, uSeed: { value: Math.random() * 40 }, uR: { value: size * 0.9 }, uA: { value: 1 }, uSlack: { value: size * 0.6 } }, /* glsl */ `uniform float uA, uSlack;
      void main(){ depthTest(uSlack); float a = atan(vUv.y, vUv.x), d = length(vUv); float sp = .45 + .55 * noise2(vec2(a * 3. + uSeed, uSeed)); float i = smoothstep(sp, sp * .2, d) * 1.5 * uA + pow(max(0., 1. - d), 3.) * uA; if (i < .07) discard; o = vec4(heat(i), 1.); }`));
    const uniforms: Record<string, THREE.IUniform> = { uColor: { value: color }, uSeed: { value: Math.random() * 40 }, uR: { value: SHOT_R[kind] * size }, uA: { value: 1 } };
    const make = (frag: string, vert: string, extra: Record<string, unknown> = {}, geometry = FX_QUAD) => {
      for (const [k, value] of Object.entries(extra)) uniforms[k] = { value };
      return quad(this.material(uniforms, frag, vert), geometry);
    };
    const lance = (length: number, noise: number, cap: string) => make(SHOT_FRAG.streak(noise, cap), AXIAL_VERT, { uLen: length, uBack: 0 });
    const mesh = {
      beam: () => lance(this.reach * 9, 90, '1.'),
      bolt: () => lance(1, 6, 'smoothstep(0., .5, y) * smoothstep(1., .93, y)'),
      shell: () => lance(1, 6, 'smoothstep(0., .5, y) * smoothstep(1., .93, y)'),
      missile: () => make(SHOT_FRAG.missile, AXIAL_VERT, { uLen: 1, uBack: 0 }),
      pulse: () => make(SHOT_FRAG.pulse, DISC_VERT),
      slash: () => make(SHOT_FRAG.slash, CRESCENT_VERT, { uAhead: ahead }),
      homing: () => {
        const start = new THREE.Vector3().setFromMatrixPosition(from), out = new THREE.Vector3().setFromMatrixColumn(from, 2).normalize(), R = this.reach;
        const side = new THREE.Vector3().setFromMatrixColumn(unit.object.matrixWorld, 0).normalize();
        const end = aim?.clone() ?? new THREE.Vector3().setFromMatrixPosition(unit.object.matrixWorld).addScaledVector(ahead, R * 4.5).addScaledVector(side, swerve * R * 0.3);
        const bend = start.clone().lerp(end, 0.45).addScaledVector(out, R * (1.1 + swerve * 0.25)).addScaledVector(side, swerve * R * 0.25);
        return make(SHOT_FRAG.homing, RIBBON_VERT, { uP: [start, start.clone().addScaledVector(out, R * 1.1), bend, end], uHead: 0, uTail: 0 }, RIBBON);
      },
    }[kind]();
    for (const m of [mesh, flash]) { m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false; m.layers.set(LAYER.fx); this.world.add(m); }
    this.shots.push({ kind, age: -wait, life: SHOT_LIFE[kind], size, color, mesh, flash, from, mount, swerve, ahead });
  }

  private fly(s: Shot) {
    const t = Math.max(0, s.age / s.life), now = s.mount.object.matrixWorld, m = s.mesh.matrixWorld;
    const set = (mesh: THREE.Mesh, k: string, v: number) => { (mesh.material as THREE.RawShaderMaterial).uniforms[k]!.value = v; };
    const fade = Math.min(1, (1 - t) * 2.5);
    s.mesh.visible = s.age >= 0;
    s.flash.visible = s.kind !== 'slash';
    s.flash.matrixWorld.copy(now);
    set(s.flash, 'uA', Math.max(0, 1 - s.age / (s.kind === 'beam' ? 0.5 : 0.12)));
    const straight = (dist: number) => m.multiplyMatrices(s.from, new THREE.Matrix4().makeTranslation(0, 0, dist));
    const far = this.reach * SHOT_SPEED[s.kind] * s.age;
    switch (s.kind) {
      case 'beam': {
        const a = t < 0.12 ? t / 0.12 : 1 - (t - 0.12) / 0.88;
        m.copy(now);
        set(s.mesh, 'uA', 0.35 + a);
        set(s.mesh, 'uR', 0.42 * s.size * (0.1 + a) * (0.9 + 0.1 * Math.sin(s.age * 90)));
        return;
      }
      case 'slash': {
        if (s.age < 0) { s.from.copy(now); return; } // follows the blade until it comes through
        const mid = new THREE.Vector3(0, 0, s.size * 0.6).applyMatrix4(s.from).addScaledVector(s.ahead, far);
        // The crescent stands along the cut, which is square to the blade and to the direction of travel.
        const along = new THREE.Vector3().setFromMatrixColumn(s.from, 2).projectOnPlane(s.ahead);
        if (along.lengthSq() < 0.05) along.set(0.35, 1, 0);
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), along.normalize());
        m.compose(mid, q, new THREE.Vector3(1, 1, 1));
        set(s.mesh, 'uR', s.size * (0.75 + t * 0.9));
        break;
      }
      case 'homing': {
        const head = Math.min(1, t * t * 0.9 + t * 0.75);
        set(s.mesh, 'uHead', head);
        set(s.mesh, 'uTail', Math.max(0, head - 0.42 + t * 0.12));
        break;
      }
      case 'missile': {
        const bend = Math.sin(Math.min(1, t * 1.4) * Math.PI) * this.reach * 0.16;
        straight(this.reach * SHOT_SPEED.missile * (s.age * s.age * 1.6 + s.age * 0.25));
        m.multiply(new THREE.Matrix4().makeTranslation(s.swerve * bend, Math.abs(bend) * (0.7 + 0.5 * s.swerve), 0));
        m.multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-0.5 * (1 - t) + 0.2, s.swerve * 0.6 * (1 - 1.6 * t), 0)));
        set(s.mesh, 'uLen', this.reach * 0.22 * Math.min(1, t * 4));
        break;
      }
      case 'pulse':
        straight(far);
        set(s.mesh, 'uR', s.size * (0.3 + 0.85 * Math.sqrt(t)));
        break;
      default:
        straight(far);
        set(s.mesh, 'uLen', this.reach * (s.kind === 'shell' ? 0.35 : 0.3));
    }
    set(s.mesh, 'uA', fade);
  }

  private drop(s: Shot) {
    for (const m of [s.mesh, s.flash]) { this.world.remove(m); this.retire(m.material as THREE.RawShaderMaterial); }
  }

  /** The strongest lights this frame, for the compose pass. */
  lights(f: FxFrame) {
    const out: { pos: THREE.Vector3; radius: number; color: THREE.Vector3 }[] = [];
    for (const { fx, mount } of this.live) {
      const l = mount.object.visible && fx.light?.(f);
      if (l) out.push({ pos: (l.at ?? new THREE.Vector3()).clone().applyMatrix4(mount.object.matrixWorld), radius: l.radius, color: l.color });
    }
    for (const s of this.shots) if (s.age >= 0 && s.age < 0.3 && s.kind !== 'slash') out.push({ pos: new THREE.Vector3().setFromMatrixPosition(s.mount.object.matrixWorld), radius: s.size * 6, color: s.color.clone().multiplyScalar(1.4 * (1 - s.age / 0.3)) });
    return out.sort((a, b) => b.radius * b.color.length() - a.radius * a.color.length()).slice(0, 12);
  }
}

export type { Instance };
