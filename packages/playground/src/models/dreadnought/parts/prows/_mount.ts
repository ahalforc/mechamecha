import { PROFILE, bolts, greeble, range, strip, windows, type PartBuilder, type Slot } from '#engine';

/** Shared slider: carries the whole weapon forward on an armoured boom, for example past LEVIATHAN's prongs. */
export const NECK = range('Boom extension', 0, 6, 0, 0.1);

/** Runs `fn` at the end of a boom of length `neck`. The boom gets deeper as it gets longer, like any cantilever. */
export function onNeck(b: PartBuilder, neck: number, fn: () => void) {
  if (neck > 0.05) {
    const k = Math.min(1, neck / 6), W = 0.92 + 0.2 * k, foot = 1.05 + 1.05 * k, head = 0.98 + 0.2 * k;
    /** Height of the boom at distance `z`: deep at the hull, slim at the weapon. */
    const h = (z: number) => head + (foot - head) * (1 - Math.max(0, Math.min(1, z / neck))) ** 1.4, drop = (z: number) => (head - h(z)) * 0.22;
    const slab = (z0: number, z1: number, w: number, g: number, mat: Slot, panel = 0.8) => b.loft(PROFILE.oct, [z0, z1].map((z) => [z, w, h(z) * g, 0, drop(z)] as const), { axis: 'z', mat, panel });
    slab(-0.7, neck + 0.1, W * 0.66, 0.72, 'dark', 0);
    const n = Math.max(1, Math.round(neck / 1.25)), bay = neck / n;
    for (let i = 0; i < n; i++) {
      const z0 = i ? i * bay + 0.1 : -0.7, z1 = (i + 1) * bay - 0.1, m = (z0 + z1) / 2, len = z1 - z0;
      // Every bay is a pair of armour shells over a machinery trench, closed by a collar.
      for (const s of [1, -1]) b.loft([[-0.5, 0], [0.5, 0], [0.5, 0.22], [0.3, 0.5], [-0.3, 0.5], [-0.5, 0.22]], [z0, z1].map((z) => [z, W, h(z) * 0.62 * s, 0, drop(z) + s * h(z) * 0.17] as const), { axis: 'z', mat: (i + (s > 0 ? 0 : 1)) % 2 ? 'secondary' : 'primary', panel: 0.8 });
      b.mirror(() => {
        greeble(b, [len * 0.94, h(m) * 0.3], { at: [W * 0.33, drop(m), m], rot: [0, 90, 0], unit: 0.16, height: 0.12, density: 0.75 });
        b.tube([[W * 0.47, drop(z0) + h(z0) * 0.08, z0 - 0.12], [W * 0.47, drop(z1) + h(z1) * 0.08, z1 + 0.12]], 0.045, { mat: 'steel', seg: 6, smooth: false, panel: 0 });
        if (len > 0.7) windows(b, [len * 0.72, 0.13], Math.max(3, Math.round(len * 6)), 1, { at: [W * 0.505, drop(m) + h(m) * 0.2, m], rot: [0, 90, 0], lit: 0.7 });
      });
      if (len > 0.7) strip(b, [len * 0.7, 0.05], { at: [0, drop(m) + h(m) * 0.485, m], rot: [-90, 90, 0] });
      slab(z1 - 0.02, z1 + 0.2, W * 1.12, 1.08, i % 2 ? 'gold' : 'frame', 0);
    }
  }
  b.group({ at: [0, 0, neck] }, fn);
}

/** Narrow root every prow starts with: it has to fit between LEVIATHAN's prongs. */
export function root(b: PartBuilder, len = 0.9, h = 1, mat: Slot = 'secondary') {
  b.loft(PROFILE.oct, [[-0.7, 0.8, h * 0.9], [len * 0.7, 0.84, h], [len, 0.7, h * 0.84]], { axis: 'z', mat, panel: 1 });
  for (const z of [0.05, len * 0.55]) b.loft(PROFILE.oct, [[z, 0.92, h * 1.1], [z + 0.12, 0.92, h * 1.1]], { axis: 'z', mat: 'frame', panel: 0 });
  b.mirror(() => bolts(b, [[-0.12, 0.2], [-0.12, -0.2]], 0.05, { at: [0.42, 0, len * 0.35], rot: [0, 90, 0] }));
}
