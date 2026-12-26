import { definePart, nozzle, range, strip, toggle, vent } from '#engine';

export const spinePack = definePart({
  id: 'pack.spine', kind: 'pack', name: 'VECTOR YOKE', blurb: 'A slim booster with a wing on either side. Everything after that is up to you.',
  tags: ['gryphon', 'archon', 'templar', 'warden'], stats: { mass: 2, thrust: 30, mobility: 4 },
  params: { size: range('Size', 0.8, 1.4, 1), nozzles: range('Nozzles', 1, 3, 2, 1), gold: toggle('Crest', true) },
  build(b, p) {
    b.group({ scale: p.size }, () => {
      b.prism([[0.0, 0.5], [-0.2, 0.44], [-0.32, 0.12], [-0.28, -0.4], [0.0, -0.66]], 0.62, { axis: 'x', mat: 'secondary', bevel: 0.06, panel: 0.6 });
      b.prism([[-0.16, 0.5], [-0.34, 0.34], [-0.44, 0.0], [-0.36, -0.4], [-0.24, -0.5], [-0.24, 0.2]], 0.26, { axis: 'x', mat: 'primary', bevel: 0.05, panel: 0 });
      if (p.gold) b.prism([[0, 0.28], [0.13, 0.08], [0.05, -0.3], [0, -0.44], [-0.05, -0.3], [-0.13, 0.08]], 0.08, { at: [0, 0.02, -0.44], mat: 'gold', bevel: 0.03, panel: 0 });
      strip(b, [0.03, 0.3], { at: [0, -0.04, -0.49], rot: [0, 180, 0] });
      b.mirror((s) => {
        vent(b, [0.16, 0.3], { at: [0.22, 0.0, -0.32], rot: [0, 160, 0], slats: 3, glow: 'heat' });
        b.cyl(0.13, 0.22, { axis: 'x', at: [0.36, 0.26, -0.18], mat: 'joint', seg: 12, bevel: 0.03, panel: 0 });
        b.torus(0.13, 0.03, { axis: 'x', at: [0.45, 0.26, -0.18], mat: 'gold', seg: 14, tube: 4, panel: 0 });
        b.socket(`wing.${s}`, { at: [0.47, 0.26, -0.2], accepts: 'wing', label: `Wing ${s}`, default: 'wing.pinion' });
      });
      b.row(p.nozzles, [0.27, 0, 0], () => nozzle(b, 0.12, 0.24, { at: [0, -0.5, -0.2], rot: [-62, 0, 0], flame: 2.1, seg: 12, petals: 5 }));
    });
  },
});
