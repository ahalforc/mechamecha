import { seeded } from '#engine';

/** Smooth 2D value noise, 0..1, the same for the same seed. */
export function noise2D(seed: string) {
  const rng = seeded(seed), table = Float32Array.from({ length: 256 }, rng), perm = Uint8Array.from({ length: 512 }, (_, i) => i & 255);
  for (let i = 255; i > 0; i--) { const j = Math.floor(rng() * (i + 1)), a = perm[i]!; perm[i] = perm[j]!; perm[j] = a; }
  for (let i = 0; i < 256; i++) perm[i + 256] = perm[i]!;
  const at = (x: number, z: number) => table[perm[(x & 255) + perm[z & 255]!]!]!;
  return (x: number, z: number) => {
    const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
    const a = at(ix, iz), b = at(ix + 1, iz), c = at(ix, iz + 1), d = at(ix + 1, iz + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}

/** Smooth noise in space, about -1..1, the same for the same seed. For land that goes all the way around a planet. */
export function noise3D(seed: string) {
  const rng = seeded(seed), perm = Uint8Array.from({ length: 512 }, (_, i) => i & 255);
  for (let i = 255; i > 0; i--) { const j = Math.floor(rng() * (i + 1)), a = perm[i]!; perm[i] = perm[j]!; perm[j] = a; }
  for (let i = 0; i < 256; i++) perm[i + 256] = perm[i]!;
  const grad = (h: number, x: number, y: number, z: number) => { const k = h & 15, u = k < 8 ? x : y, v = k < 4 ? y : k === 12 || k === 14 ? x : z; return (k & 1 ? -u : u) + (k & 2 ? -v : v); };
  return (x: number, y: number, z: number) => {
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), a = x - X, b = y - Y, c = z - Z, i = X & 255, j = Y & 255, k = Z & 255;
    const u = a * a * a * (a * (a * 6 - 15) + 10), v = b * b * b * (b * (b * 6 - 15) + 10), w = c * c * c * (c * (c * 6 - 15) + 10);
    const A = perm[i]! + j, B = perm[i + 1]! + j, AA = perm[A]! + k, AB = perm[A + 1]! + k, BA = perm[B & 511]! + k, BB = perm[(B + 1) & 511]! + k;
    const x00 = grad(perm[AA]!, a, b, c), x10 = grad(perm[BA]!, a - 1, b, c), x01 = grad(perm[AB]!, a, b - 1, c), x11 = grad(perm[BB]!, a - 1, b - 1, c);
    const y00 = grad(perm[AA + 1]!, a, b, c - 1), y10 = grad(perm[BA + 1]!, a - 1, b, c - 1), y01 = grad(perm[AB + 1]!, a, b - 1, c - 1), y11 = grad(perm[BB + 1]!, a - 1, b - 1, c - 1);
    const p = x00 + (x10 - x00) * u, q = x01 + (x11 - x01) * u, r = y00 + (y10 - y00) * u, s = y01 + (y11 - y01) * u, m = p + (q - p) * v;
    return m + (r + (s - r) * v - m) * w;
  };
}
