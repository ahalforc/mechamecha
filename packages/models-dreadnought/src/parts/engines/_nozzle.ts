import type { PartBuilder, Placement, Slot } from '#engine';

/**
 * Drive bell opening toward -Z. The heat sits deep in the throat behind vanes and cooling rings, and the plume
 * starts there, so the bell keeps its shape when the flame is lit.
 */
export function drive(b: PartBuilder, r: number, len: number, o: Placement & { mat?: Slot; flame?: number; petals?: number; vanes?: number; seg?: number; rim?: Slot } = {}) {
  const seg = o.seg ?? (r > 0.52 ? 16 : 10), big = r > 0.52, vanes = o.vanes ?? (big ? 6 : 0);
  b.group(o, () => {
    // One skin: outer contour, lip, and back down the inside to the throat, where the lathe closes itself.
    b.lathe([[r * 0.5, 0], [r * 0.68, -len * 0.16], [r * 0.62, -len * 0.28], [r * 0.9, -len * 0.7], [r, -len], [r * 0.87, -len], [r * 0.36, -len * 0.22]], { axis: 'z', seg, mat: o.mat ?? 'joint', panel: 0 });
    const wall = (t: number) => r * (0.36 + 0.51 * ((t - 0.22) / 0.78));
    for (const t of big ? [0.46, 0.64, 0.82] : [0.5, 0.76]) b.pipe(wall(t) + r * 0.04, wall(t) - r * 0.07, len * 0.07, { axis: 'z', at: [0, 0, -len * t], seg, mat: 'joint', bias: -1, panel: 0 });
    if (big) for (const t of [0.55, 0.73]) b.torus(wall(t) - r * 0.02, r * 0.022, { axis: 'z', at: [0, 0, -len * t], seg, tube: 3, mat: 'heat', bias: -1.2, panel: 0 });
    b.cyl(r * 0.4, 0.02, { axis: 'z', at: [0, 0, -len * 0.28], seg: 8, mat: 'heat', panel: 0 });
    if (vanes) b.radial(vanes, () => b.box([r * 0.05, wall(0.42) - r * 0.12, len * 0.14], { at: [0, (wall(0.42) + r * 0.12) / 2, -len * 0.4], mat: 'steel', bias: -1, bevel: 0, panel: 0 }), { axis: 'z' });
    if (big) b.torus(r * 0.72, r * 0.07, { axis: 'z', at: [0, 0, -len * 0.2], seg, tube: 4, mat: 'gold', panel: 0 });
    b.torus(r * 0.98, r * 0.055, { axis: 'z', at: [0, 0, -len * 0.97], seg, tube: 4, mat: o.rim ?? 'steel', panel: 0 });
    const petals = o.petals ?? 0;
    if (petals) b.radial(petals, (i) => b.box([r * 0.4, r * 0.09, len * 0.46], { at: [0, r * 0.98, -len * 0.7], rot: [6, 0, 0], mat: i % 2 ? 'frame' : 'primary', bevel: 0, panel: 0 }), { axis: 'z' });
    if (o.flame !== 0) b.flame({ at: [0, 0, -len * 0.5], r: r * 0.44, len: o.flame ?? r * 5 });
  });
}
