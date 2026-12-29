import * as THREE from 'three';
import { HULL_FRAG } from '../engine/render/shaders.ts';
import { STYLES } from '../content/cities.ts';
import type { Planet } from '../content/planets.ts';
import { FACADES } from '../scenery/town.ts';
import { PAINT } from './plan.ts';
import { ATLAS } from './smith.ts';
import { WRAP, setWrap, wrapUniforms, type Wrap } from './sphere.ts';

/** What a mesh of the land or of a town carries along in `userData`. */
export interface Placed { inst: { index: number; row: number }; wrap?: Wrap | null; lit?: number }

/** Changes a line of an engine shader, and says so if the engine no longer has that line. */
export function swap(s: string, from: string, to: string) {
  if (!s.includes(from)) throw new Error(`the hull shader no longer has "${from}"`);
  return s.replace(from, to);
}

const glsl = (v: readonly number[]) => `vec4(${v.map((x) => x.toFixed(3)).join(',')})`;
const LIQUIDS: readonly Planet['liquid'][] = ['water', 'lava', 'acid', 'ice'];

/** Like that of the engine, but things that were laid out on a map are put onto the ball first. `vW` is where a point is on the planet, which stays the same wherever the camera goes. */
const TOWN_VERT = /* glsl */ `
precision highp float;
in vec3 position; in vec3 normal; in vec2 uv; in vec4 aDat;
uniform mat4 modelMatrix, viewMatrix, projectionMatrix, uBack;
out vec3 vN; out vec3 vP; out vec3 vO; out vec3 vW; out vec2 vUv; flat out vec4 vDat; out float vZ;
${WRAP}
void main(){
  vec3 m = (modelMatrix * vec4(position, 1.)).xyz;
  vP = wrapped(m); vN = turned(m, mat3(modelMatrix) * normal);
  vec4 v = viewMatrix * vec4(vP, 1.);
  vO = position; vW = (uBack * vec4(vP, 1.)).xyz; vUv = uv; vDat = aDat; vZ = -v.z;
  gl_Position = projectionMatrix * v;
}`;

/**
 * The hull shader with two things more: streets, read from a picture of the ground, and windows, worked out from the
 * number that every wall carries (see `scenery/town.ts`). Both end up as colour slots, so a city is repainted by its livery
 * like everything else.
 */
export function townMaterial(hull: THREE.RawShaderMaterial, cut: { value: number }): THREE.RawShaderMaterial {
  const none = new THREE.DataTexture(new Uint8Array(1), 1, 1, THREE.RedFormat);
  none.needsUpdate = true;
  let frag = swap(HULL_FRAG, 'uniform vec3 uLight;', `uniform vec3 uLight; uniform sampler2D uGround, uAtlas; uniform float uLit, uCut; uniform int uHere, uLiquid; uniform mat4 uTurn;
in vec3 vW;
const vec4 WALLS[${STYLES.length}] = vec4[${STYLES.length}](${STYLES.map((s) => glsl(FACADES[s])).join(',')});`);
  frag = swap(frag, 'int slot = int(vDat.x + .5);', `if (vZ < uCut && vDat.w < -.5 && vDat.w > -1.5 && vDat.z > .5 && vDat.z < 1.5) discard; // a tree in front of the camera
  int slot = int(vDat.x + .5); float glow = -1.;`);
  frag = swap(frag, 'vec3 surf = uSurf[slot];', `
  if (vDat.w < -2.5) {
    // Long swell and short ripples. It stays flat, only the light moves. Seen from far away the ripples would only flicker.
    float px = fwidth(vW.x) + fwidth(vW.y) + fwidth(vW.z), calm = smoothstep(4., 1., px), slow = uLiquid == 1 ? .25 : uLiquid == 3 ? 0. : 1.;
    float a = noise3(vW * .12 + vec3(0., uTime * .22 * slow, 0.)), b = noise3(vW * .62 + a * 3. + vec3(uTime * .6 * slow, 0., 0.)), c = noise3(vW * .017 + 9.);
    slot = 9;
    if (uLiquid == 1) {
      float crust = a * .55 + b * .3 * calm + c * .3;
      if (crust > .56) { slot = 5; bias += (b - .5) * 1.4 - .2; } else { slot = crust > .5 ? 9 : 12; glow = .42 + (.56 - crust) * 2.2; bias = 0.; }
    } else if (uLiquid == 3) {
      float crack = abs(noise3(vW * .2 + c * 6.) - .5) * calm + (1. - calm) * .2;
      if (crack > .018 && c + a * .4 > .5) slot = 14;
      bias += crack < .018 ? -1.6 : (a - .5) * 1.1 - .3; n = normalize(n + (mat3(uTurn) * vec3(a - .5, b - .5, c - .5)) * .12);
    } else {
      bias += (a - .5) * 1.5 * calm + (c - .5) * 1.2 + (b > .7 && calm > .5 ? 1. : 0.) - .4;
      n = normalize(n + (mat3(uTurn) * vec3(a - .5, b - .5, .5 - a)) * .34 * calm);
      if (uLiquid == 2 && b * a > .42) glow = .3;
    }
  } else if (vDat.w < -1.5) {
    float rough = noise3(vW * .7);
    if (vDat.z > .5) {
      // The streets of the closest site: a fine picture if this is where the camera is, a small one for all others.
      vec2 at = vUv / ${(PAINT.reach * 2).toFixed(1)} + .5; int site = int(vDat.z - .5);
      vec2 dx = dFdx(at), dy = dFdy(at);
      if (max(abs(at.x - .5), abs(at.y - .5)) < .497) {
        float ink = site == uHere ? textureGrad(uGround, at, dx, dy).r : textureGrad(uAtlas, (at + vec2(site % ${ATLAS.across}, site / ${ATLAS.across})) / ${ATLAS.across}., dx / ${ATLAS.across}., dy / ${ATLAS.across}.).r;
        ink *= 255.;
        if (ink > .5) { slot = int(ink - .5); bias = (rough - .5) * .8 - .3; if (slot == 14) bias = .2; }
      }
    } else bias += (noise3(vW * .06) - .5) * 1.3;
  }
  bool built = vDat.z > 1.5 && vDat.w > -1.5;
  if (built) {
    int style = int(vDat.z) - 2; float own = fract(vDat.z) * 91.;
    vec4 k = WALLS[style];
    vec2 q = vDat.w < -.5 ? vUv : vUv / k.xy, px = fwidth(q);
    // Far away several windows become one, or they would turn into noise.
    float lod = exp2(ceil(max(0., log2(max(px.x, px.y) * 2.4))));
    vec2 c = floor(q / lod), at = abs(q / lod - c - .5) * 2.;
    if (q.y > 0. && lod < 9. && at.x < k.z && at.y < k.w) {
      float r = hash2(c + own * vec2(3.1, 7.7) + lod);
      if (r < uLit) { slot = 15; glow = .3 + .55 * hash1(r * 913.); bias = hash1(r * 77.) * 1.6 - 1.2; }
      else { slot = 9; glow = 0.; bias = 1.6 * hash1(r * 31.) - .2; }
    } else bias += at.y > .86 ? -.7 : 0.;
  }
  vec3 surf = uSurf[slot];`);
  frag = swap(frag, 'float emissive = surf.z;', 'float emissive = glow < 0. ? surf.z : glow;');
  frag = swap(frag, 'if (vDat.w > -.5 && vDat.w < .5 && emissive == 0.)', 'if (!built && vDat.w > -.5 && vDat.w < .5 && emissive == 0.)');
  const wrap = wrapUniforms(), lit = { value: 0.25 };
  const mat = new THREE.RawShaderMaterial({ name: 'town', glslVersion: THREE.GLSL3, vertexShader: TOWN_VERT, fragmentShader: frag, uniforms: { ...hull.uniforms, ...wrap, uCut: cut, uGround: { value: none }, uAtlas: { value: none }, uHere: { value: -1 }, uLiquid: { value: 0 }, uBack: { value: new THREE.Matrix4() }, uTurn: { value: new THREE.Matrix4() }, uLit: lit } });
  mat.onBeforeRender = ((...a: Parameters<typeof hull.onBeforeRender>) => { hull.onBeforeRender(...a); const o = a[4].userData as Placed; setWrap(wrap, o.wrap); lit.value = o.lit ?? 0; mat.uniformsNeedUpdate = true; }) as typeof mat.onBeforeRender;
  return mat;
}
export const liquid = (p: Planet) => LIQUIDS.indexOf(p.liquid);

/** A picture of the ground, with smaller copies of itself for the distance. */
export function picture(levels: Uint8Array[], size: number) {
  const t = new THREE.DataTexture(levels[0] as Uint8Array<ArrayBuffer>, size, size, THREE.RedFormat);
  t.mipmaps = levels.map((data, i) => ({ data: data as Uint8Array<ArrayBuffer>, width: size >> i, height: size >> i }));
  Object.assign(t, { generateMipmaps: false, minFilter: THREE.NearestMipmapNearestFilter, magFilter: THREE.NearestFilter, unpackAlignment: 1, needsUpdate: true });
  return t;
}
