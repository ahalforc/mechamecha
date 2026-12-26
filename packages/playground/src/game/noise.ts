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
