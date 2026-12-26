import { definePart, range, toggle } from '#engine';

export const eclipseCore = definePart({
  id: 'core.eclipse', kind: 'core', name: 'ECLIPSE', blurb: 'A hole with a lit edge. It will feed anything you hang around you, and it is as heavy as that sounds.',
  tags: ['warden', 'moroi'], stats: { output: 215, mass: 4, mobility: -20, heat: 24 },
  params: { size: range('Size', 0.7, 1.4, 1.05), rings: range('Rings', 0, 3, 2, 1), arcs: toggle('Discharge', true) },
  build(b, p) {
    b.group({ scale: p.size }, () => {
      b.sphere(0.16, { at: [0, 0, 0.02], mat: 'dark', seg: 14, rows: 8, panel: 0 });
      b.torus(0.18, 0.022, { axis: 'z', at: [0, 0, 0.04], mat: 'energy', seg: 26, tube: 5, panel: 0 });
      b.halo({ at: [0, 0, 0.05], r: 0.2, w: 0.08, color: 'glow', speed: 0.5 });
      for (let i = 0; i < p.rings; i++) b.joint(`ring${i}`, { axis: i % 2 ? [0.3, 1, 0] : [1, 0.2, 0], spin: i % 2 ? -70 : 50, hidden: true }, () => b.torus(0.25 + i * 0.05, 0.016, { axis: i % 2 ? 'x' : 'y', mat: i % 2 ? 'gold' : 'steel', seg: 28, tube: 4, panel: 0 }));
      b.radial(3, () => b.prism([[-0.06, 0.24], [0.06, 0.24], [0.03, 0.36], [-0.03, 0.36]], 0.12, { mat: 'frame', bevel: 0.02, panel: 0 }), { axis: 'z', start: 60 });
      if (p.arcs) { b.arc([0.12, 0.1, 0.1], [0.3, 0.26, 0.02], { amp: 0.05 }); b.arc([-0.13, -0.08, 0.1], [-0.3, -0.24, 0.02], { amp: 0.05 }); }
      b.motes({ r: 0.7, n: 12, color: 'energy', rise: -0.3 });
    });
  },
});
