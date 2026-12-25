import * as THREE from 'three';
import { registerFx, type PartBuilder, type Placement, type Slot } from '#engine';

/**
 * Extra light effects for ship parts. `charge` is an energy ball that swells in combat
 * mode, `accretion` a swirling disc, `lensring` the bright rim around a black hole and
 * `cone` a searchlight beam. Import the helpers below, which also registers the kinds.
 */

const AXIAL = /* glsl */ `
precision highp float;
in vec3 position; uniform mat4 modelViewMatrix, projectionMatrix; uniform float uR, uLen; out vec2 vUv; out float vZ;
void main(){
  vec3 a = (modelViewMatrix * vec4(0., 0., 0., 1.)).xyz, b = (modelViewMatrix * vec4(0., 0., uLen, 1.)).xyz;
  vec3 p = mix(a, b, position.y); vec3 view = projectionMatrix[3][3] > .5 ? vec3(0., 0., -1.) : normalize(p);
  vec3 side = cross(b - a, view); float l = length(side); side = l > 1e-4 ? side / l : vec3(1., 0., 0.);
  p += side * position.x * uR; vUv = position.xy; vZ = -p.z; gl_Position = projectionMatrix * vec4(p, 1.);
}`;

const DISC = /* glsl */ `
precision highp float;
in vec3 position; uniform mat4 modelViewMatrix, projectionMatrix; out vec2 vUv; out float vZ; out vec3 vL; out float vTurn;
void main(){
  vec4 p = modelViewMatrix * vec4(position, 1.); vL = position; vUv = position.xy; vZ = -p.z;
  vTurn = normalize(mat3(modelViewMatrix) * vec3(-position.y, position.x, 0.)).z;
  gl_Position = projectionMatrix * p;
}`;

/** Unit quad: x in -1..1, y in 0..1. One per effect, because the engine disposes it. */
function quad(mat: THREE.Material) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
  const m = new THREE.Mesh(g, mat);
  m.frustumCulled = false;
  m.layers.set(1);
  return m;
}

const num = (v: unknown, or: number) => (typeof v === 'number' ? v : or);

registerFx('charge', (h) => {
  const r = num(h.def.r, 0.5), min = num(h.def.min, 0);
  const u = { uR: { value: r * 1.7 }, uSlack: { value: r }, uOn: { value: 1 } };
  const m = quad(h.material(/* glsl */ `uniform float uSlack, uOn;
    void main(){ depthTest(uSlack);
      float d = length(vUv) * 1.7; float i = 0.;
      if (d < 1.) { vec3 n = vec3(vUv * 1.7, sqrt(1. - d * d)); float a = uTime * 1.6; n.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * n.xz;
        float s = abs(noise3(n * 2.6 + vec3(0., uTime * 1.3, uSeed)) - .5) * 2.;
        i = .2 + (1. - smoothstep(0., .3, s)) * .6 + pow(1. - d, 1.6) * .8; }
      i += exp(-max(0., d - .92) * 5.) * .34 * step(.92, d);
      float ring = fract(uTime * .9 + uSeed); i += smoothstep(.07, 0., abs(d - 1.7 * (1. - ring))) * ring * .5; // energy falling inward
      i *= (.5 + .5 * uPower) * uOn * smoothstep(1.7, 1.2, d); if (i < .06) discard; o = vec4(heat(i), 1.); }`, u));
  let on = min;
  return {
    object: m,
    update(f) {
      on = Math.min(1, min + (1 - min) * f.deploy) * (0.97 + 0.03 * Math.sin(f.time * 21 + h.seed));
      m.visible = on > 0.04;
      u.uR.value = r * 1.7 * on;
      u.uSlack.value = r * on;
      u.uOn.value = Math.min(1, on * 1.6);
    },
    light: (f) => (on > 0.04 ? { radius: r * 7.5 * on, color: h.color.clone().multiplyScalar(0.9 * f.power * on) } : null),
  };
});

registerFx('accretion', (h) => {
  const inner = num(h.def.inner, 0.5), outer = num(h.def.outer, 1);
  const m = new THREE.Mesh(new THREE.RingGeometry(inner, outer, 64, 1), h.material(/* glsl */ `in vec3 vL; in float vTurn; uniform vec2 uSpan;
    void main(){ depthTest(0.);
      float d = length(vL.xy), t = (d - uSpan.x) / (uSpan.y - uSpan.x), a = atan(vL.y, vL.x) + log(d + .05) * 2.6 - uTime * (.7 + .9 * (1. - t));
      float k = 3.2 / uSpan.y; float n = noise3(vec3(cos(a) * d * k, sin(a) * d * k, uSeed)) * .6 + noise3(vec3(cos(a) * d * k * 3., sin(a) * d * k * 3., uSeed + 5.)) * .4;
      float i = pow(1. - t, .8) * (.1 + 1.25 * smoothstep(.25, .8, n)) + smoothstep(.14, 0., t) * .55;
      i *= (1. + .45 * vTurn) * smoothstep(1., .82, t) * (.5 + .5 * uPower); if (i < .09) discard; o = vec4(heat(i), 1.); }`,
    { uSpan: { value: new THREE.Vector2(inner, outer) } }, DISC, { side: THREE.DoubleSide }));
  m.frustumCulled = false;
  m.layers.set(1);
  return { object: m, light: (f) => ({ radius: outer * 4, color: h.color.clone().multiplyScalar(0.7 * f.power) }) };
});

registerFx('lensring', (h) => {
  const r = num(h.def.r, 0.5);
  return {
    object: quad(h.material(/* glsl */ `uniform float uSlack;
      void main(){ depthTest(uSlack); float d = length(vUv) * 1.8; if (d < .96) discard;
        float i = smoothstep(.16, 0., d - 1.) * 1.1 + smoothstep(.7, 0., d - 1.) * .3 * (.6 + .4 * abs(vUv.y / max(.01, length(vUv)))); i *= .5 + .5 * uPower;
        if (i < .08) discard; o = vec4(heat(i), 1.); }`, { uR: { value: r * 1.8 }, uSlack: { value: r * 1.4 } })),
  };
});

registerFx('cone', (h) => {
  const len = num(h.def.len, 4), r = num(h.def.r, 0.6), min = num(h.def.min, 1);
  const u = { uR: { value: r }, uLen: { value: len }, uOn: { value: 1 } };
  const m = quad(h.material(/* glsl */ `uniform float uOn;
    void main(){ depthTest(0.); float w = mix(.12, 1., vUv.y), x = abs(vUv.x); float n = noise2(vec2(vUv.x * 3. + uTime * .2, vUv.y * 5. - uTime * .4));
      float i = smoothstep(w, w * .25, x) * pow(1. - vUv.y, 1.4) * (.42 + .2 * n) * uOn; if (i < .05) discard; o = vec4(heat(i), 1.); }`, u, AXIAL));
  return { object: m, update(f) { u.uOn.value = min + (1 - min) * f.deploy; m.visible = u.uOn.value > 0.04; } };
});

type At = Placement & { color?: Slot };

/** Energy ball that grows from `min` (0..1) to full size in combat mode. */
export const charge = (b: PartBuilder, o: At & { r: number; min?: number }) => b.fx('charge', { r: o.r, min: o.min ?? 0, color: o.color ?? 'energy' }, o);
/** Swirling disc in the XY plane. */
export const accretion = (b: PartBuilder, o: At & { inner: number; outer: number }) => b.fx('accretion', { inner: o.inner, outer: o.outer, color: o.color ?? 'heat' }, o);
/** Camera-facing rim of light hugging a sphere of radius `r`. */
export const lensring = (b: PartBuilder, o: At & { r: number }) => b.fx('lensring', { r: o.r, color: o.color ?? 'heat' }, o);
/** Soft light cone along +Z. `min` is its strength outside combat mode. */
export const cone = (b: PartBuilder, o: At & { r: number; len: number; min?: number }) => b.fx('cone', { r: o.r, len: o.len, min: o.min ?? 1, color: o.color ?? 'light' }, o);
