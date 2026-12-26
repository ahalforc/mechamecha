import { definePart, range, toggle } from '#engine';

export const emberCore = definePart({
  id: 'core.ember', kind: 'core', name: 'EMBER', blurb: 'One coal that has not gone out yet. Light enough to forget. Feeds two or three guns.',
  tags: ['templar', 'warden', 'gryphon'], stats: { output: 70, mobility: 14 },
  params: { size: range('Size', 0.7, 1.5, 1), petals: range('Petals', 0, 8, 6, 1), lit: toggle('Glow', true) },
  build(b, p) {
    b.group({ scale: p.size }, () => {
      b.torus(0.17, 0.04, { axis: 'z', mat: 'gold', seg: 20, tube: 5, panel: 0 });
      b.cyl(0.16, 0.08, { axis: 'z', at: [0, 0, -0.03], mat: 'dark', seg: 14, panel: 0 });
      b.sphere(0.1, { at: [0, 0, 0.03], mat: 'heat', seg: 10, rows: 6, panel: 0 });
      b.radial(p.petals, () => b.prism([[-0.035, 0.18], [0.035, 0.18], [0, 0.3]], 0.05, { mat: 'gold', bevel: 0.01, panel: 0 }), { axis: 'z' });
      if (p.lit) b.flare({ at: [0, 0, 0.14], r: 0.3, color: 'heat' });
    });
  },
});
