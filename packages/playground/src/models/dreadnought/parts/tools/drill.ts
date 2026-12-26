import { definePart, range, type V2 } from '#engine';

const flutes = (n: number): V2[] => Array.from({ length: n * 3 }, (_, i) => { const a = (i / (n * 3)) * Math.PI * 2, r = [0.5, 0.34, 0.4][i % 3]!; return [Math.cos(a) * r, Math.sin(a) * r] as const; });

export const toolDrill = definePart({
  id: 'tool.drill',
  kind: 'tool',
  name: 'CORE DRILL',
  blurb: 'Takes samples from asteroids, bunkers and the occasional rival.',
  tags: ['industrial'],
  stats: { mass: 7, utility: 16, firepower: 8 },
  params: {
    length: range('Bit length', 0.6, 2.2, 1.2),
    girth: range('Bit girth', 0.6, 1.8, 1),
    flutes: range('Flutes', 2, 5, 3),
    twist: range('Twist', 120, 720, 400, 10),
  },
  build(b, p) {
    const L = p.length, R = 0.32 * p.girth;
    b.cyl(0.17, 0.2, { at: [0, -0.08, 0], mat: 'joint', seg: 10, panel: 0 });
    b.lathe([[0.2, -0.12], [R * 1.12, -0.24], [R * 1.12, -0.5], [R * 0.9, -0.56]], { seg: 14, mat: 'primary', panel: 0 });
    b.torus(R * 1.14, 0, { at: [0, -0.38, 0], seg: 14, band: [0.03, 0.09], mat: 'hazard', panel: 0 });
    b.radial(4, () => b.box([0.1, 0.34, 0.1], { at: [0, -0.34, R * 1.14], mat: 'frame', bevel: 0.02, panel: 0 }), { start: 45 });
    b.joint('bit', { at: [0, -0.56, 0], axis: 'y', spin: -70, fireSpin: -800, hidden: true }, () => {
      const n = 12;
      b.cyl(R * 0.96, 0.08, { mat: 'gold', seg: 14, panel: 0 });
      b.loft(flutes(p.flutes), Array.from({ length: n + 1 }, (_, i) => { const t = i / n, r = Math.max(0.015, R * 0.98 * (1 - t ** 1.4)) * 2; return { t: -t * L, s: [r, r] as const, rot: t * p.twist }; }), { mat: 'steel', crease: 24, panel: 0 });
    });
  },
});
