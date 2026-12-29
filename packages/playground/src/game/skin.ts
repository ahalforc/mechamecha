import * as THREE from 'three';
import { HULL_FRAG } from '../engine/render/shaders.ts';
import { swap } from './ground.ts';
import { WRAP, setWrap, wrapUniforms, type Wrap } from './sphere.ts';

/**
 * The engine gives every bone a mesh of its own, which is fine for the one unit of an editor. A battle has a thousand bones,
 * each drawn twice, and every draw call costs time on the processor, on Windows more than anywhere else.
 *
 * So here all bones of a unit are poured into one geometry that is drawn in one go. Each corner knows the number of its bone,
 * and where the bones are is written into a texture once per frame. The meshes of the engine are still there for whoever
 * wants to know where a bone is, but they are never drawn.
 */
export interface Bony {
  geometry: THREE.BufferGeometry;
  /** Where it is in the world. Read anew every frame. All zeros is a bone that is gone. */
  at: THREE.Matrix4;
  /** What the shader writes for outlines, and the row of its paint. */
  who: { index: number; row: number };
}

/** Bones in one row of the texture, texels for each, and rows. */
const ACROSS = 128, TEXELS = 4, ROWS = 96, ROOM = ACROSS * ROWS, STRIDE = TEXELS * 4;

/** For a vertex shader: the matrix of a bone as three rows, and who it is. */
const BONE = /* glsl */ `
in float aBone; uniform highp sampler2D uBones; uniform int uFirst;
void bone(out vec4 a, out vec4 b, out vec4 c, out vec4 who){
  int n = uFirst + int(aBone + .5); ivec2 at = ivec2((n % ${ACROSS}) * ${TEXELS}, n / ${ACROSS});
  a = texelFetch(uBones, at, 0); b = texelFetch(uBones, at + ivec2(1, 0), 0); c = texelFetch(uBones, at + ivec2(2, 0), 0); who = texelFetch(uBones, at + ivec2(3, 0), 0);
}`;

const SKIN_VERT = /* glsl */ `
precision highp float;
in vec3 position; in vec3 normal; in vec2 uv; in vec4 aDat;
uniform mat4 viewMatrix, projectionMatrix;
out vec3 vN; out vec3 vP; out vec3 vO; out vec2 vUv; flat out vec4 vDat; out float vZ; flat out vec3 vWho;
${BONE}
${WRAP}
void main(){
  vec4 a, b, c, who; bone(a, b, c, who);
  vec4 p = vec4(position, 1.); vec3 m = vec3(dot(a, p), dot(b, p), dot(c, p)); vec4 w = vec4(wrapped(m), 1.), v = viewMatrix * w;
  // Normals go by the cofactors, which stay right when a bone is stretched. A mirrored one turns them inside out.
  vec3 x = cross(b.xyz, c.xyz), y = cross(c.xyz, a.xyz), z = cross(a.xyz, b.xyz);
  vP = w.xyz; vO = position; vUv = uv; vDat = aDat; vZ = -v.z; vWho = who.xyz;
  vN = turned(m, vec3(dot(x, normal), dot(y, normal), dot(z, normal)) * (dot(a.xyz, x) < 0. ? -1. : 1.));
  gl_Position = projectionMatrix * v;
}`;

/** The shadow map draws everything with one material, so this one does both: units, and things that are only a mesh. */
const SHADE_VERT = /* glsl */ `
precision highp float;
in vec3 position;
uniform mat4 modelMatrix, viewMatrix, projectionMatrix;
${BONE}
${WRAP}
void main(){
  vec4 p = vec4(position, 1.), w;
  if (uFirst < 0) w = modelMatrix * p;
  else { vec4 a, b, c, who; bone(a, b, c, who); w = vec4(dot(a, p), dot(b, p), dot(c, p), 1.); }
  gl_Position = projectionMatrix * viewMatrix * vec4(wrapped(w.xyz), 1.);
}`;

/** All bones of a build in one geometry. Units that look the same share it. */
interface Cast { key: string; geometry: THREE.BufferGeometry; users: number }

const ball = new THREE.Sphere(), box = new THREE.Box3(), low = new THREE.Vector3(), high = new THREE.Vector3();

function pour(bones: readonly Bony[], flips: readonly boolean[]) {
  const total = bones.reduce((n, b) => n + b.geometry.getAttribute('position').count, 0), out = new THREE.BufferGeometry(), number = new Uint16Array(total);
  for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2], ['aDat', 4]] as const) {
    const all = new Float32Array(total * size);
    let o = 0;
    bones.forEach(({ geometry }, i) => {
      const from = geometry.getAttribute(name).array as Float32Array;
      all.set(from, o);
      // What is mirrored would show its inside. One mesh cannot turn some of its bones around, so their triangles are turned here.
      if (flips[i]) for (let t = 0; t < from.length; t += size * 3) for (let k = 0; k < size; k++) { all[o + t + k + size] = from[t + k + size * 2]!; all[o + t + k + size * 2] = from[t + k + size]!; }
      o += from.length;
    });
    out.setAttribute(name, new THREE.BufferAttribute(all, size));
  }
  let v = 0;
  bones.forEach(({ geometry }, i) => { const n = geometry.getAttribute('position').count; number.fill(i, v, v + n); v += n; });
  out.setAttribute('aBone', new THREE.BufferAttribute(number, 1));
  return out;
}

/** One unit, or what is left of one, as it is drawn. */
export class Skin {
  readonly mesh: THREE.Mesh;
  /** Holds all of it, in the picture. Good for one frame. */
  readonly bounds = new THREE.Sphere();

  /** `coat` is the paint of the machine it belongs to, see `View`. */
  constructor(readonly cast: Cast, readonly bones: readonly Bony[], material: THREE.Material, coat?: object) {
    this.mesh = new THREE.Mesh(cast.geometry, material);
    this.mesh.userData.inst = { index: 0, row: 0, coat };
    this.mesh.userData.first = 0;
    Object.assign(this.mesh, { matrixAutoUpdate: false, matrixWorldAutoUpdate: false, boundingSphere: this.bounds });
  }
}

/** Hands out skins, and tells the graphics card where all bones are. */
export class Skins {
  readonly material: THREE.RawShaderMaterial;
  private data = new Float32Array(ROOM * STRIDE);
  private texture = new THREE.DataTexture(this.data, ACROSS * TEXELS, ROWS, THREE.RGBAFormat, THREE.FloatType);
  private casts = new Map<string, Cast>();
  private live = new Set<Skin>();
  private first = { value: -1 };
  private cut = { value: 0 };
  /** The map that everything moves on, and how it goes onto the ball. */
  map: Wrap | null = null;
  private wraps = wrapUniforms();
  /** The paint of the machine that the camera follows. Everything else closer than `near` is left out, but keeps its shadow. */
  mine: object | undefined;

  constructor(private scene: THREE.Scene, hull: THREE.RawShaderMaterial, shadow: THREE.RawShaderMaterial, private near: { value: number }) {
    this.texture.needsUpdate = true;
    const bones = { value: this.texture };
    const frag = swap(HULL_FRAG, 'uniform float uPart, uRow, uTime, uFlipDecal;', 'uniform float uTime, uCut; flat in vec3 vWho;\n#define uPart vWho.x\n#define uRow vWho.y\n#define uFlipDecal vWho.z')
      .replace('void main(){', 'void main(){\n  if (vZ < uCut) discard;');
    this.material = new THREE.RawShaderMaterial({ name: 'skin', glslVersion: THREE.GLSL3, vertexShader: SKIN_VERT, fragmentShader: frag, uniforms: { ...hull.uniforms, uBones: bones, uFirst: this.first, uCut: this.cut, ...this.wraps } });
    const point = (object: THREE.Object3D) => { const n = object.userData.first as number | undefined; this.first.value = n ?? -1; setWrap(this.wraps, n === undefined ? object.userData.wrap as Wrap | undefined : this.map); };
    this.material.onBeforeRender = ((...a: Parameters<typeof hull.onBeforeRender>) => { hull.onBeforeRender(...a); point(a[4]); this.cut.value = a[4].userData.inst.coat === this.mine ? 0 : this.near.value; this.material.uniformsNeedUpdate = true; }) as typeof hull.onBeforeRender;
    shadow.vertexShader = SHADE_VERT;
    Object.assign(shadow.uniforms, { uBones: bones, uFirst: this.first, ...this.wraps });
    shadow.onBeforeRender = ((...a: Parameters<typeof hull.onBeforeRender>) => { point(a[4]); shadow.uniformsNeedUpdate = true; }) as typeof hull.onBeforeRender;
  }

  /** `flips` tells which bones are mirrored. */
  wrap(bones: readonly Bony[], flips: readonly boolean[], coat?: object): Skin {
    const key = bones.map((b, i) => `${b.geometry.id}${flips[i] ? 'm' : ''}`).join();
    let cast = this.casts.get(key);
    if (!cast) this.casts.set(key, (cast = { key, geometry: pour(bones, flips), users: 0 }));
    return this.put(cast, bones, coat);
  }
  /** Another one from the same cast, with the same bones in the same order but in other places. */
  again(skin: Skin, bones: readonly Bony[], coat?: object) { return this.put(skin.cast, bones, coat); }

  private put(cast: Cast, bones: readonly Bony[], coat?: object) {
    const skin = new Skin(cast, bones, this.material, coat);
    cast.users++;
    this.live.add(skin);
    this.scene.add(skin.mesh);
    return skin;
  }

  drop(skin: Skin) {
    if (!this.live.delete(skin)) return;
    this.scene.remove(skin.mesh);
    if (--skin.cast.users) return;
    skin.cast.geometry.dispose();
    this.casts.delete(skin.cast.key);
  }

  /** Writes down where every bone is that can be seen. Call right before drawing, when nothing moves any more. */
  flush() {
    const { data, texture } = this;
    let n = 0;
    for (const { mesh, bones, bounds } of this.live) {
      if (!mesh.visible) continue;
      if (n + bones.length > ROOM) { mesh.visible = false; continue; }
      mesh.userData.first = n;
      low.setScalar(Infinity); high.setScalar(-Infinity);
      for (const { geometry, at: { elements: e }, who } of bones) {
        const o = n++ * STRIDE;
        for (let r = 0; r < 3; r++) { data[o + r * 4] = e[r]!; data[o + r * 4 + 1] = e[r + 4]!; data[o + r * 4 + 2] = e[r + 8]!; data[o + r * 4 + 3] = e[r + 12]!; }
        const det = e[0]! * (e[5]! * e[10]! - e[6]! * e[9]!) - e[4]! * (e[1]! * e[10]! - e[2]! * e[9]!) + e[8]! * (e[1]! * e[6]! - e[2]! * e[5]!);
        data[o + 12] = who.index; data[o + 13] = who.row; data[o + 14] = det < 0 ? 1 : 0;
        if (!det) continue;
        const { center: c, radius } = geometry.boundingSphere ?? (geometry.computeBoundingSphere(), geometry.boundingSphere!), k = radius * Math.cbrt(Math.abs(det)) * 1.05;
        const x = e[0]! * c.x + e[4]! * c.y + e[8]! * c.z + e[12]!, y = e[1]! * c.x + e[5]! * c.y + e[9]! * c.z + e[13]!, z = e[2]! * c.x + e[6]! * c.y + e[10]! * c.z + e[14]!;
        low.set(Math.min(low.x, x - k), Math.min(low.y, y - k), Math.min(low.z, z - k)); high.set(Math.max(high.x, x + k), Math.max(high.y, y + k), Math.max(high.z, z + k));
      }
      bounds.copy(box.set(low, high).getBoundingSphere(ball));
      if (this.map && bounds.radius > 0) { this.map.point(bounds.center, bounds.center); bounds.radius *= 1.12; }
    }
    if (!n) return;
    texture.clearUpdateRanges();
    for (let r = 0; r <= Math.floor((n - 1) / ACROSS); r++) texture.addUpdateRange(r * ACROSS * STRIDE, ACROSS * STRIDE);
    texture.needsUpdate = true;
  }
}
