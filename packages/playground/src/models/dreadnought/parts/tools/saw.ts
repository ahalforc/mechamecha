import { definePart, hub, range, type V2 } from '#engine';

export const saw = definePart({
  id: 'tool.saw',
  kind: 'tool',
  name: 'HULL SAW',
  blurb: 'Opens a destroyer like a tin. Do not stand downstream.',
  tags: ['industrial', 'leviathan'],
  stats: { mass: 7, utility: 10, firepower: 14 },
  params: {
    radius: range('Disc radius', 0.4, 1.3, 0.72),
    teeth: range('Teeth', 8, 28, 16),
    hook: range('Tooth hook', 0, 1, 0.6),
    guard: range('Guard arc', 0, 200, 130, 5),
  },
  build(b, p) {
    const R = p.radius, n = p.teeth, y = -R - 0.26;
    b.cyl(0.16, 0.2, { at: [0, -0.08, 0], mat: 'joint', seg: 10, panel: 0 });
    b.box([0.42, 0.18, 0.3], { at: [0, -0.2, 0], mat: 'primary', bevel: 0.04, panel: 0 });
    b.mirror(() => b.prism([[-0.14, -0.14], [0.14, -0.14], [0.09, y - 0.1], [-0.09, y - 0.1]], 0.07, { axis: 'x', at: [0.17, 0, 0], mat: 'primary', bevel: 0.02, panel: 0 }));
    if (p.guard > 0) {
      b.torus(R * 1.1, 0, { axis: 'x', at: [0, y, 0], arc: p.guard, start: 90 - p.guard / 2, seg: 32, band: [0.05, 0.2], mat: 'hazard', panel: 0 });
      b.box([0.24, 0.12, 0.24], { at: [0, y + R * 1.1, 0], mat: 'frame', bevel: 0.03, panel: 0 });
    }
    b.joint('disc', { at: [0, y, 0], axis: 'x', spin: 50, fireSpin: 900, hidden: true }, () => {
      const rim: V2[] = [];
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, d = (Math.PI * 2) / n; rim.push([Math.cos(a) * R * 0.84, Math.sin(a) * R * 0.84], [Math.cos(a + d * (0.5 + p.hook * 0.45)) * R, Math.sin(a + d * (0.5 + p.hook * 0.45)) * R]); }
      b.prism(rim, 0.06, { axis: 'x', mat: 'steel', bevel: 0.015, panel: 0 });
      b.cyl(R * 0.56, 0.09, { axis: 'x', mat: 'secondary', seg: 16, bevel: 0.02, panel: 0 });
      b.radial(5, () => b.box([0.1, R * 0.36, 0.07], { at: [0, R * 0.4, 0], mat: 'gold', bevel: 0.01, panel: 0 }), { axis: 'x' });
      hub(b, R * 0.2, 0.26);
    });
    b.motes({ at: [0, y - R * 0.9, 0.1], r: 0.3, n: 8, color: 'heat', rise: -1.6 });
  },
});
