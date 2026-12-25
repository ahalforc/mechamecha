import { definePart, hose, range, type V2 } from '#engine';
import { NECK, onNeck, root } from './_mount.ts';

/** Lobed profile with sharp leading edges: lofted with a twist it becomes a fluted screw. */
const screw = (lobes: number): V2[] => Array.from({ length: lobes * 4 }, (_, i) => {
  const a = (i / (lobes * 4)) * Math.PI * 2, r = [0.5, 0.42, 0.34, 0.38][i % 4]!;
  return [Math.cos(a) * r, Math.sin(a) * r] as const;
});

export const drill = definePart({
  id: 'prow.drill',
  kind: 'prow',
  name: 'WORLD AUGER',
  blurb: 'Built for hollowing moons. The captain insists it still is.',
  tags: ['industrial'],
  stats: { mass: 80, firepower: 60, armor: 30, power: -20 },
  params: {
    length: range('Bit length', 2, 6.5, 4),
    girth: range('Bit girth', 0.8, 2, 1.35),
    flutes: range('Flutes', 2, 6, 4),
    twist: range('Twist', 90, 720, 380, 10),
    collars: range('Collars', 1, 4, 2),
    neck: NECK,
  },
  build: (b, p) => onNeck(b, p.neck, () => {
    const L = p.length, R = p.girth, z0 = 1.15;
    root(b, 1.0, 1.0);
    // Motor housing: a stack of toothed collars.
    for (let i = 0; i < p.collars; i++) {
      const k = 0.62 + (0.4 * (i + 1)) / p.collars, z = z0 + i * 0.26;
      b.cyl(R * k, 0.2, { axis: 'z', at: [0, 0, z], mat: i % 2 ? 'hazard' : 'primary', seg: 18, bevel: 0.04, panel: 0 });
      b.cyl(R * k * 0.86, 0.12, { axis: 'z', at: [0, 0, z + 0.14], mat: 'dark', seg: 14, panel: 0 });
    }
    b.radial(6, (i) => {
      b.box([0.26 * R, 0.24 * R, 0.62], { at: [0, R * 0.78, z0 - 0.16], rot: [-18, 0, 0], mat: i % 2 ? 'secondary' : 'joint', bevel: 0.04, panel: 0 });
      hose(b, [0.12, R * 0.5, 0.5], [0.2, R * 0.8, z0 - 0.1], [0, 0.2, -0.1], 0.05, 'dark');
    }, { axis: 'z' });
    const zs = z0 + p.collars * 0.26;
    b.joint('spin', { at: [0, 0, zs], axis: 'z', spin: 46, fireSpin: 620, label: 'Bit' }, () => {
      const n = 16, prof = screw(p.flutes);
      const at = (t: number) => R * (t < 0.1 ? 0.92 + t : 1.02 * (1 - ((t - 0.1) / 0.9) ** 1.25));
      b.loft(prof, Array.from({ length: n + 1 }, (_, i) => { const t = i / n, r = Math.max(0.02, at(t)); return { t: t * L, s: [r * 2, r * 2] as const, rot: t * p.twist }; }), { axis: 'z', mat: 'steel', crease: 26, panel: 0 });
      // Hardened teeth ride the crest of every flute.
      for (let f = 0; f < p.flutes; f++) for (let i = 1; i < 8; i++) {
        const t = i / 8.6, a = ((t * p.twist + (f / p.flutes) * 360) * Math.PI) / 180, r = at(t) * 0.99;
        b.prism([[-0.12, -0.1], [0.14, -0.06], [0, 0.16]], 0.12, { at: [Math.cos(a) * r, Math.sin(a) * r, t * L], rot: [0, 0, (a * 180) / Math.PI - 90], scale: 0.6 + 0.6 * (1 - t), mat: 'gold', bevel: 0.02, panel: 0 });
      }
      b.cyl(R * 0.99, 0.1, { axis: 'z', at: [0, 0, 0], mat: 'joint', seg: 18, panel: 0 });
      b.muzzle({ at: [0, 0, L + 0.1], shot: 'pulse', rate: 1.2, size: 1.2, color: 'heat' });
    });
  }),
});
