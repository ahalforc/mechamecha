import type { PartBuilder, Slot } from '#engine';

/** Bolted base ring. The turning part starts at y = 0.1. */
export function ring(b: PartBuilder, r = 0.29, bolts = 6) {
  b.lathe([[r + 0.05, -0.04], [r + 0.05, 0.03], [r, 0.07], [r - 0.04, 0.11]], { seg: 10, mat: 'frame', panel: 0 });
  b.radial(bolts, () => b.box([0.055, 0.05, 0.05], { at: [0, 0.055, r + 0.035], mat: 'steel', bevel: 0, panel: 0 }), { start: 180 / bolts });
}

/** Small bored gun along +Z from z = 0: finned jacket, tube, and a flared muzzle brake you can look into. */
export function gun(b: PartBuilder, r: number, L: number, o: { jacket?: Slot; fins?: number; seg?: number; slots?: boolean } = {}) {
  const seg = o.seg ?? 6, brake = Math.min(L * 0.22, r * 6), j = L * 0.42, fins = o.fins ?? 2;
  b.lathe([[r * 0.9, 0], [r * 1.5, 0], [r * 1.4, j], [r, j + r], [r, L - brake], [r * 1.95, L], [r * 1.25, L], [r * 0.95, L - brake * 0.6]], { axis: 'z', seg, mat: 'steel', panel: 0, crease: 40 });
  b.cyl(r * 1.1, 0.012, { axis: 'z', at: [0, 0, L - brake * 0.45], seg, mat: 'dark', bias: -1, panel: 0 });
  for (let i = 0; i < fins; i++) b.cyl(r * 2.05, r * 0.7, { axis: 'z', at: [0, 0, j * (0.3 + (0.62 * i) / Math.max(1, fins - 1))], seg, mat: o.jacket ?? 'joint', panel: 0 });
  if (o.slots ?? true) b.box([r * 4, r * 0.8, brake * 0.3], { at: [0, 0, L - brake * 0.42], mat: 'dark', bevel: 0, panel: 0 });
}

/** Ammunition drum lying along X, with a coloured rim and a hub. */
export function drum(b: PartBuilder, r: number, w: number, at: [number, number, number], rim: Slot = 'hazard') {
  b.cyl(r, w, { axis: 'x', at, seg: 8, mat: 'gold', panel: 0 });
  b.cyl(r * 1.08, w * 0.3, { axis: 'x', at, seg: 8, mat: rim, panel: 0 });
  b.box([w * 1.25, r * 0.6, r * 0.6], { at, mat: 'joint', bevel: 0, panel: 0 });
}

/** Ring sight on a post, standing on `at`. */
export function sight(b: PartBuilder, at: [number, number, number], r = 0.05) {
  b.box([0.018, 0.08, 0.018], { at: [at[0], at[1] + 0.03, at[2]], mat: 'steel', bevel: 0, panel: 0 });
  b.torus(r, r * 0.2, { axis: 'z', at: [at[0], at[1] + 0.06 + r, at[2]], seg: 7, tube: 3, mat: 'steel', panel: 0 });
  b.box([r * 0.7, r * 0.7, 0.02], { at: [at[0], at[1] + 0.06 + r, at[2]], mat: 'glow', bevel: 0, panel: 0 });
}
