import * as THREE from 'three';

/**
 * Low-level triangle plumbing. Part authors never touch this directly: they use
 * PartBuilder, which turns shapes into `Solid`s and pours them into a `MeshSink`.
 */

/** A triangle soup. `p` has 9 numbers per triangle, `uv` has 6 (in world-ish units). */
export interface Solid {
  p: number[];
  uv: number[];
}

export type V2 = readonly [number, number];
export type V3 = readonly [number, number, number];

export const solid = (): Solid => ({ p: [], uv: [] });

/** Per-vertex surface info consumed by the hull shader. */
export interface SurfaceInfo {
  slot: number;
  /** Shifts the whole face up or down the colour ramp, in ramp steps. */
  bias: number;
  /** 0..1 how strongly glowing circuit traces show on this surface. */
  circuit: number;
  /** 0 = plain hull. >0 = decal cell index + 1. */
  decal: number;
}

const A = new THREE.Vector3();
const B = new THREE.Vector3();
const N = new THREE.Vector3();

export function pushTri(
  s: Solid,
  a: V3, b: V3, c: V3,
  ua: V2, ub: V2, uc: V2,
) {
  // Drop degenerate triangles (tips of cones, collapsed loft stations).
  A.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  B.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
  if (A.cross(B).lengthSq() < 1e-14) return;
  s.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  s.uv.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]);
}

/** Flips winding if a closed solid is inside out. */
export function orientOutward(s: Solid) {
  const p = s.p;
  let vol = 0;
  for (let i = 0; i < p.length; i += 9) {
    vol +=
      p[i]! * (p[i + 4]! * p[i + 8]! - p[i + 5]! * p[i + 7]!) -
      p[i + 1]! * (p[i + 3]! * p[i + 8]! - p[i + 5]! * p[i + 6]!) +
      p[i + 2]! * (p[i + 3]! * p[i + 7]! - p[i + 4]! * p[i + 6]!);
  }
  if (vol < 0) flip(s);
  return s;
}

export function flip(s: Solid) {
  const { p, uv } = s;
  for (let i = 0; i < p.length; i += 9) {
    for (let k = 0; k < 3; k++) {
      const t = p[i + 3 + k]!;
      p[i + 3 + k] = p[i + 6 + k]!;
      p[i + 6 + k] = t;
    }
  }
  for (let i = 0; i < uv.length; i += 6) {
    for (let k = 0; k < 2; k++) {
      const t = uv[i + 2 + k]!;
      uv[i + 2 + k] = uv[i + 4 + k]!;
      uv[i + 4 + k] = t;
    }
  }
  return s;
}

/** Vertex normals that stay hard across edges sharper than `creaseDeg`. */
export function creaseNormals(p: number[], creaseDeg: number): Float32Array {
  const triCount = p.length / 9;
  const out = new Float32Array(p.length);
  const face = new Float32Array(triCount * 3); // area weighted
  const unit = new Float32Array(triCount * 3);
  for (let t = 0; t < triCount; t++) {
    const i = t * 9;
    A.set(p[i + 3]! - p[i]!, p[i + 4]! - p[i + 1]!, p[i + 5]! - p[i + 2]!);
    B.set(p[i + 6]! - p[i]!, p[i + 7]! - p[i + 1]!, p[i + 8]! - p[i + 2]!);
    N.crossVectors(A, B);
    face[t * 3] = N.x; face[t * 3 + 1] = N.y; face[t * 3 + 2] = N.z;
    N.normalize();
    unit[t * 3] = N.x; unit[t * 3 + 1] = N.y; unit[t * 3 + 2] = N.z;
  }
  if (creaseDeg <= 0) {
    for (let t = 0; t < triCount; t++) {
      for (let v = 0; v < 3; v++) {
        out[t * 9 + v * 3] = unit[t * 3]!;
        out[t * 9 + v * 3 + 1] = unit[t * 3 + 1]!;
        out[t * 9 + v * 3 + 2] = unit[t * 3 + 2]!;
      }
    }
    return out;
  }
  const cos = Math.cos((creaseDeg * Math.PI) / 180);
  // Vertices that share a position, as linked lists in an open-addressing hash table. No strings, no per-vertex arrays.
  const verts = triCount * 3;
  let size = 16;
  while (size < verts * 2) size <<= 1;
  const q = new Int32Array(p.length);
  for (let i = 0; i < p.length; i++) q[i] = Math.round(p[i]! * 5000);
  const slot = new Int32Array(size).fill(-1), next = new Int32Array(verts).fill(-1), tail = new Int32Array(verts), group = new Int32Array(verts);
  for (let v = 0; v < verts; v++) {
    const x = q[v * 3]!, y = q[v * 3 + 1]!, z = q[v * 3 + 2]!;
    let h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) & (size - 1);
    for (;;) {
      const g = slot[h]!;
      if (g < 0) { slot[h] = group[v] = tail[v] = v; break; }
      if (q[g * 3] === x && q[g * 3 + 1] === y && q[g * 3 + 2] === z) { group[v] = g; next[tail[g]!] = v; tail[g] = v; break; }
      h = (h + 1) & (size - 1);
    }
  }
  for (let v = 0; v < verts; v++) {
    const t = (v / 3) | 0, ux = unit[t * 3]!, uy = unit[t * 3 + 1]!, uz = unit[t * 3 + 2]!;
    let x = 0, y = 0, z = 0;
    for (let n = group[v]!; n >= 0; n = next[n]!) {
      const o = ((n / 3) | 0) * 3;
      if (ux * unit[o]! + uy * unit[o + 1]! + uz * unit[o + 2]! >= cos) { x += face[o]!; y += face[o + 1]!; z += face[o + 2]!; }
    }
    const l = Math.hypot(x, y, z) || 1;
    out[v * 3] = x / l; out[v * 3 + 1] = y / l; out[v * 3 + 2] = z / l;
  }
  return out;
}

/** Accumulates every solid that belongs to one bone into a single geometry. */
export class MeshSink {
  private pos: number[] = [];
  private nor: number[] = [];
  private uv: number[] = [];
  private dat: number[] = [];

  get empty() { return this.pos.length === 0; }
  get triangles() { return this.pos.length / 9; }

  add(s: Solid, m: THREE.Matrix4, info: SurfaceInfo, creaseDeg: number, uvOffset: V2, uvScale: number) {
    const mirrored = m.determinant() < 0;
    if (mirrored) flip(s);
    // With flipped winding the computed normals point inward in source space; the
    // mirrored normal matrix keeps them inward, so negate to face outward again.
    const normals = creaseNormals(s.p, creaseDeg);
    const nm = new THREE.Matrix3().getNormalMatrix(m);
    const sign = mirrored ? -1 : 1;
    for (let i = 0; i < s.p.length; i += 3) {
      A.set(s.p[i]!, s.p[i + 1]!, s.p[i + 2]!).applyMatrix4(m);
      N.set(normals[i]!, normals[i + 1]!, normals[i + 2]!).applyMatrix3(nm).normalize().multiplyScalar(sign);
      this.pos.push(A.x, A.y, A.z);
      this.nor.push(N.x, N.y, N.z);
      this.dat.push(info.slot, info.bias, info.circuit, info.decal);
    }
    for (let i = 0; i < s.uv.length; i += 2) {
      if (info.decal > 0) this.uv.push(s.uv[i]!, s.uv[i + 1]!);
      else this.uv.push(s.uv[i]! * uvScale + uvOffset[0], s.uv[i + 1]! * uvScale + uvOffset[1]);
    }
  }

  toGeometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('aDat', new THREE.Float32BufferAttribute(this.dat, 4));
    g.computeBoundingBox();
    g.computeBoundingSphere();
    return g;
  }
}
