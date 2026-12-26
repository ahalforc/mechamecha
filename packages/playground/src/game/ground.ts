import * as THREE from 'three';
import { HULL_FRAG } from '../engine/render/shaders.ts';
import { STYLES } from '../content/cities.ts';
import { FACADES } from '../scenery/town.ts';
import { PAINT } from './plan.ts';

/** In `aDat.w`: this triangle is land with paint on it, or water. */
export const LAND = -2, SEA = -3;

/** Changes a line of an engine shader, and says so if the engine no longer has that line. */
export function swap(s: string, from: string, to: string) {
  if (!s.includes(from)) throw new Error(`the hull shader no longer has "${from}"`);
  return s.replace(from, to);
}

const glsl = (v: readonly number[]) => `vec4(${v.map((x) => x.toFixed(3)).join(',')})`;

/**
 * The hull shader with two things more: streets, read from a picture of the ground, and windows, worked out from the
 * number that every wall carries (see `scenery/town.ts`). Both end up as colour slots, so a city is repainted by its livery
 * like everything else.
 */
export function townMaterial(hull: THREE.RawShaderMaterial, cut: { value: number }): THREE.RawShaderMaterial {
  const paint = new THREE.DataTexture(new Uint8Array(1), 1, 1, THREE.RedFormat);
  paint.needsUpdate = true;
  let frag = swap(HULL_FRAG, 'uniform vec3 uLight;', `uniform vec3 uLight; uniform sampler2D uGround; uniform float uLit, uCut;
const vec4 WALLS[${STYLES.length}] = vec4[${STYLES.length}](${STYLES.map((s) => glsl(FACADES[s])).join(',')});`);
  frag = swap(frag, 'int slot = int(vDat.x + .5);', `if (vZ < uCut && vDat.w < -.5 && vDat.w > -1.5 && vDat.z > .5 && vDat.z < 1.5) discard; // a tree in front of the camera
  int slot = int(vDat.x + .5);`);
  frag = swap(frag, 'vec3 surf = uSurf[slot];', `
  if (vDat.w < -2.5) {
    // Long swell and short ripples. It stays flat, only the light moves.
    float a = noise3(vec3(vP.xz * vec2(.09, .16), uTime * .22)), b = noise3(vec3(vP.xz * vec2(.5, .8) + a * 3., uTime * .6));
    slot = 9; bias += (a - .5) * 1.5 + (b > .7 ? 1. : 0.) - .4;
    n = normalize(vec3((a - .5) * .3 + (b - .5) * .2, 1., (b - .5) * .24));
  } else if (vDat.w < -1.5) {
    vec2 at = vP.xz / ${(PAINT.reach * 2).toFixed(1)} + .5;
    float ink = max(abs(at.x - .5), abs(at.y - .5)) < .499 ? texture(uGround, at).r * 255. : 0.;
    if (ink > .5) { slot = int(ink - .5); bias = (noise3(vec3(vP.xz * .7, 2.)) - .5) * .8 - .3; if (slot == 14) bias = .2; }
  }
  bool built = vDat.z > 1.5; float glow = -1.;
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
  const mat = new THREE.RawShaderMaterial({ name: 'town', glslVersion: THREE.GLSL3, vertexShader: hull.vertexShader, fragmentShader: frag, uniforms: { ...hull.uniforms, uCut: cut, uGround: { value: paint }, uLit: { value: 0.25 } } });
  mat.onBeforeRender = ((...a: Parameters<typeof hull.onBeforeRender>) => { hull.onBeforeRender(...a); mat.uniformsNeedUpdate = true; }) as typeof mat.onBeforeRender;
  return mat;
}

/** Puts another picture of the ground into the material. */
export function repaint(mat: THREE.RawShaderMaterial, data: Uint8Array) {
  const t = new THREE.DataTexture(data as Uint8Array<ArrayBuffer>, PAINT.size, PAINT.size, THREE.RedFormat);
  t.needsUpdate = true;
  (mat.uniforms.uGround!.value as THREE.Texture).dispose();
  mat.uniforms.uGround!.value = t;
}
