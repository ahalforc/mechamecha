import * as THREE from 'three';
import { registerFx, type PartBuilder, type Placement, type Slot, type V2 } from '#engine';

/** A thin sheet of light with veins, stretched over an outline that fans out from its first point. For the wings of insects. */
export function film(b: PartBuilder, outline: readonly V2[], o: Placement & { color?: Slot; veins?: number } = {}) {
  return b.fx('film', { outline, color: o.color ?? 'glow', veins: o.veins ?? 7 }, o);
}

const VERT = /* glsl */ `
precision highp float;
in vec3 position; in vec2 uv; uniform mat4 modelViewMatrix, projectionMatrix; out vec2 vUv; out float vZ;
void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); vUv = uv; vZ = -p.z; gl_Position = projectionMatrix * p; }`;

// vUv.x runs along the rim, vUv.y from the root (0) to the rim (1).
const FRAG = /* glsl */ `
uniform float uOn, uVeins;
void main(){ depthTest(0.);
  float r = vUv.y, k = vUv.x * uVeins, w = fwidth(k) + .02;
  float vein = smoothstep(w * 1.3, w * .3, abs(fract(k) - .5)) * smoothstep(.04, .2, r);
  float cell = smoothstep(.12, .02, abs(fract(r * 5. + floor(k + .5) * .41) - .5)) * step(.2, r);
  float rim = smoothstep(.92, .97, r) + smoothstep(.04, .015, vUv.x) + smoothstep(.96, .985, vUv.x);
  float i = .1 + .16 * r + vein * .32 + cell * .14 + rim * .6 + .16 * pow(max(0., 1. - abs(fract(uTime * .5 + uSeed) * 1.5 - r) * 5.), 2.);
  i = (i + (bayer4(gl_FragCoord.xy) - .5) * .14) * uOn * (.55 + .45 * uPower);
  if (i < .09) discard; o = vec4(heat(i), 1.); }`;

registerFx('film', (h) => {
  const pts = h.def.outline as readonly V2[], root = pts[0]!, rim = pts.slice(1), pos: number[] = [], uv: number[] = [], n = rim.length - 1;
  for (let i = 0; i < n; i++) for (let j = 0; j < 5; j++) {
    const put = (q: V2, t: number, u: number) => { pos.push(root[0] + (q[0] - root[0]) * t, root[1] + (q[1] - root[1]) * t, 0); uv.push(u, t); };
    const a = rim[i]!, c = rim[i + 1]!, t0 = j / 5, t1 = (j + 1) / 5, u0 = i / n, u1 = (i + 1) / n;
    put(a, t0, u0); put(a, t1, u0); put(c, t1, u1); put(a, t0, u0); put(c, t1, u1); put(c, t0, u1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const m = h.material(FRAG, { uVeins: { value: Number(h.def.veins) }, uOn: { value: 1 } }, VERT);
  m.side = THREE.DoubleSide;
  return { object: new THREE.Mesh(g, m) };
});
