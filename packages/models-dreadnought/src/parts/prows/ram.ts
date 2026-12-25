import { definePart, piston, range, toggle, type V2 } from '#engine';
import { NECK, onNeck, root } from './_mount.ts';

/** Wedge cross-section (x, z): thick at the back, sharp at the front. */
const WEDGE: V2[] = [[-0.36, -0.5], [0.36, -0.5], [0.5, -0.36], [0.46, 0.0], [0.0, 0.5], [-0.46, 0.0], [-0.5, -0.36]];

export const ram = definePart({
  id: 'prow.ram',
  kind: 'prow',
  name: 'CLEAVER RAM',
  blurb: 'Two thousand tonnes of sharpened keel. Boarding by geometry.',
  tags: ['leviathan', 'naval'],
  stats: { mass: 90, armor: 70, firepower: 30 },
  params: {
    length: range('Reach', 2.4, 7, 4),
    height: range('Blade height', 1.2, 4.5, 2.7),
    sweep: range('Edge curve', -1.8, 2.4, 0.9),
    waist: range('Waist', 0, 0.9, 0.18),
    teeth: range('Saw teeth', 0, 16, 0),
    dampers: toggle('Shock dampers', true),
    neck: NECK,
  },
  build: (b, p) => onNeck(b, p.neck, () => {
    const L = p.length, H = p.height, n = 17, z0 = 0.5;
    const front = (t: number) => L - p.sweep * Math.abs(t) ** 1.8;
    // The back edge leaves the neck fast and chases the front edge out to the horns.
    const back = (t: number) => z0 + (front(t) - 0.16 - z0) * (1 - (1 - Math.abs(t)) ** (1 + p.waist * 3.4));
    const slab = (scale: number, thick: number, to: number) => Array.from({ length: n }, (_, i) => {
      const t = -1 + (2 * i) / (n - 1), a = back(t), c = Math.max(0.06, (front(t) - a) * to);
      return [t * H * scale, thick * (0.22 + 0.78 * (1 - Math.abs(t) ** 1.4)), c, 0, a + c / 2] as const;
    });
    root(b, 0.9, 1.1);
    b.loft(WEDGE, slab(1, 0.56, 1), { mat: 'steel', crease: 22, panel: 0.35 });
    b.loft(WEDGE, slab(0.9, 0.76, 0.72), { mat: 'primary', crease: 22, panel: 0.7 });
    b.loft(WEDGE, slab(0.62, 0.92, 0.5), { mat: 'secondary', crease: 22, panel: 0.8 });
    for (let i = 0; i < p.teeth; i++) {
      const t = -0.94 + (1.88 * i) / Math.max(1, p.teeth - 1), s = (1.7 * H) / Math.max(4, p.teeth);
      b.prism([[-0.3, -s * 0.5], [s * 0.7, -s * 0.18], [-0.3, s * 0.55]], 0.1, { axis: 'x', at: [0, t * H, front(t) - 0.02], mat: 'white', bevel: 0.02, panel: 0 });
    }
    /** Point on the flank, `t` up the blade and `f` from back edge to front edge. */
    const flank = (t: number, f: number, x: number) => [x * (0.22 + 0.78 * (1 - Math.abs(t) ** 1.4)), t * H, back(t) + (front(t) - back(t)) * f] as const;
    b.mirror(() => {
      b.tube([-0.42, -0.2, 0, 0.2, 0.42].map((t) => flank(t, 0.5, 0.262)), 0.032, { mat: 'glow', seg: 4, steps: 2, panel: 0 });
      const e = Math.min(1.3, (L - z0) * 0.3);
      b.decal('emblem', [e, e], { at: [0.41, 0, z0 + (L - z0) * 0.25], rot: [0, 81, 0] });
      for (const t of [-0.3, -0.16, 0.16, 0.3]) for (const f of [0.1, 0.34]) b.cyl(0.07, 0.1, { axis: 'x', at: flank(t, f, f < 0.2 ? 0.45 : 0.33), mat: 'joint', seg: 6, panel: 0 });
      if (p.dampers) for (const s of [1, -1]) piston(b, [0.26, 0.42 * s, 0.1], [0.14, H * 0.64 * s, back(0.64) + 0.1], 0.1, { mat: 'joint' });
    });
  }),
});
