import * as THREE from 'three';
import { registerFx, type PartBuilder, type Placement, type Slot, type V2 } from '#engine';

/**
 * Sheet of light with a bright rim and branching veins, for insect and energy wings.
 * The outline is a fan around `outline[0]`, which should be the wing root.
 */
export function membrane(b: PartBuilder, outline: readonly V2[], o: Placement & { color?: Slot; veins?: number; deployed?: boolean; dim?: number } = {}) {
  return b.fx('membrane', { outline, color: o.color ?? 'glow', veins: o.veins ?? 9, deployed: o.deployed ?? false, dim: o.dim ?? 1 }, o);
}

const VERT = /* glsl */ `
precision highp float;
in vec3 position; in vec2 uv; uniform mat4 modelViewMatrix, projectionMatrix; out vec2 vUv; out float vZ;
void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); vUv = uv; vZ = -p.z; gl_Position = projectionMatrix * p; }`;

// vUv.x runs along the rim, vUv.y from root (0) to rim (1).
const FRAG = /* glsl */ `
uniform float uOn, uVeins, uDim;
void main(){ depthTest(0.);
  float r = vUv.y, k = vUv.x * uVeins, w = fwidth(k) + .02;
  float bend = (noise2(vec2(vUv.x * 6. + uSeed, r * 5.)) - .5) * .5;
  float vein = smoothstep(w * 1.3, w * .3, abs(fract(k + bend * r) - .5)) * smoothstep(.05, .3, r);
  float ring = fract(r * 4.5 + floor(k + bend * r + .5) * .37);
  float cross_ = smoothstep(.1, .02, abs(ring - .5)) * step(.3, r);
  float rim = smoothstep(.93, .975, r);
  float pulse = pow(max(0., 1. - abs(fract(uTime * .22 + uSeed) * 1.4 - r) * 5.), 2.);
  float body = .13 + .2 * r * r + .1 * noise2(vec2(vUv.x * 9., r * 7. - uTime * .6));
  float i = body + vein * .34 + cross_ * .16 + rim * .75 + pulse * .22;
  i = (i + (bayer4(gl_FragCoord.xy) - .5) * .14) * uOn * uDim * (.55 + .45 * uPower);
  if (r > uOn * 1.05 || i < .09) discard; o = vec4(heat(i), 1.); }`;

registerFx('membrane', (h) => {
  const pts = h.def.outline as readonly V2[], root = pts[0]!, rim = pts.slice(1);
  const pos: number[] = [], uv: number[] = [];
  for (let i = 0; i < rim.length - 1; i++) {
    const a = rim[i]!, c = rim[i + 1]!, n = rim.length - 1;
    // Rows from root to rim keep the vein coordinate straight.
    for (let j = 0; j < 6; j++) {
      const p = (q: V2, t: number, u: number) => { pos.push(root[0] + (q[0] - root[0]) * t, root[1] + (q[1] - root[1]) * t, 0); uv.push(u, t); };
      const t0 = j / 6, t1 = (j + 1) / 6, u0 = i / n, u1 = (i + 1) / n;
      p(a, t0, u0); p(c, t0, u1); p(c, t1, u1); p(a, t0, u0); p(c, t1, u1); p(a, t1, u0);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const u = { uOn: { value: 1 }, uVeins: { value: h.def.veins as number }, uDim: { value: h.def.dim as number } };
  const mesh = new THREE.Mesh(geo, h.material(FRAG, u, VERT));
  mesh.layers.set(1); // effects layer
  mesh.frustumCulled = false;
  const c = new THREE.Box3().setFromBufferAttribute(geo.getAttribute('position') as THREE.BufferAttribute).getCenter(new THREE.Vector3());
  return {
    object: mesh,
    update(f) { u.uOn.value = h.def.deployed ? f.deploy : 0.9 + 0.1 * f.throttle; mesh.visible = u.uOn.value > 0.04; },
    light: (f) => (mesh.visible ? { radius: 3, color: h.color.clone().multiplyScalar(0.4 * f.power * u.uOn.value), at: c } : null),
  };
});

/** Smooth closed-ish outline through a few control points, for wing silhouettes. */
export function smoothOutline(pts: readonly V2[], per = 5): V2[] {
  const out: V2[] = [];
  const n = pts.length;
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < per; k++) {
    const t = k / per, p0 = pts[Math.max(0, i - 1)]!, p1 = pts[i]!, p2 = pts[i + 1]!, p3 = pts[Math.min(n - 1, i + 2)]!;
    const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
  }
  out.push(pts[n - 1]!);
  return out;
}
