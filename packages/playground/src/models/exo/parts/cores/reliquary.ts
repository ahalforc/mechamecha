import { definePart, range, toggle } from '#engine';

export const reliquaryCore = definePart({
  id: 'core.reliquary', kind: 'core', name: 'RELIQUARY', blurb: 'A small gold house with something inside that the priests do not discuss. Enough for four guns.',
  tags: ['archon', 'gryphon', 'templar'], stats: { output: 140, mass: 1 },
  params: { size: range('Size', 0.7, 1.4, 1), rays: range('Rays', 0, 16, 12, 1), doors: toggle('Doors', true) },
  build(b, p) {
    b.group({ scale: p.size }, () => {
      b.prism([[-0.16, -0.22], [0.16, -0.22], [0.16, 0.12], [0, 0.28], [-0.16, 0.12]], 0.12, { mat: 'gold', bevel: 0.03, panel: 0 });
      b.prism([[-0.1, -0.16], [0.1, -0.16], [0.1, 0.08], [0, 0.18], [-0.1, 0.08]], 0.15, { mat: 'energy', bevel: 0.01, panel: 0 });
      b.box([0.02, 0.36, 0.16], { at: [0, 0, 0.01], mat: 'gold', bevel: 0, panel: 0 });
      b.box([0.22, 0.02, 0.16], { at: [0, -0.02, 0.01], mat: 'gold', bevel: 0, panel: 0 });
      if (p.doors) b.mirror((s) => b.joint(`door${s}`, { at: [0.17, 0, 0.06], axis: 'y', min: 0, max: 150, rest: 105, deploy: 140, hidden: true }, () => b.prism([[0, -0.2], [-0.15, -0.2], [-0.15, 0.24], [0, 0.1]], 0.025, { mat: 'gold', bevel: 0.008, panel: 0 })));
      b.radial(p.rays, (i) => b.blade([[0.28, -0.016, 0.016, 0.02], [0.4 + (i % 2) * 0.08, -0.002, 0.002, 0.006]], { at: [0, 0, -0.03], mat: 'gold', panel: 0 }), { axis: 'z' });
      b.flare({ at: [0, 0, 0.18], r: 0.36, color: 'energy' });
    });
  },
});
