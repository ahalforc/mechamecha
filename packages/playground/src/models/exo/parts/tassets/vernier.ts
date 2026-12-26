import { definePart, nozzle, range, strip } from '#engine';

export const vernierTasset = definePart({
  id: 'tasset.vernier', kind: 'tasset', name: 'HIP VERNIERS', blurb: 'Small, loud, and pointed at wherever you were a moment ago.',
  tags: ['strix', 'gryphon', 'archon', 'moroi'], stats: { mass: 1, thrust: 16, mobility: 6 },
  params: { size: range('Size', 0.7, 1.5, 1), bells: range('Bells', 1, 3, 2, 1), tilt: range('Tilt', -20, 60, 24, 1) },
  build(b, p) {
    b.group({ scale: p.size }, () => b.joint('vernier', { at: [0.1, -0.06, -0.06], axis: 'x', min: -40, max: 80, rest: p.tilt, deploy: p.tilt + 14, sway: [2, 0.23, 0], label: 'Vernier tilt' }, () => {
      b.cyl(0.12, 0.2, { axis: 'x', mat: 'joint', seg: 12, bevel: 0.03, panel: 0 });
      b.prism([[0.24, 0.14], [0.3, -0.14], [0.08, -0.6], [-0.18, -0.5], [-0.26, 0.06], [-0.06, 0.22]], 0.2, { axis: 'x', at: [0.12, 0, 0], mat: 'primary', bevel: 0.06, panel: 0 });
      b.prism([[0.12, 0.06], [0.16, -0.16], [0.02, -0.42], [-0.1, -0.1]], 0.25, { axis: 'x', at: [0.12, 0, 0], mat: 'secondary', bevel: 0.03, panel: 0 });
      strip(b, [0.024, 0.24], { at: [0.25, -0.16, 0.06], rot: [0, 90, 0] });
      for (let i = 0; i < p.bells; i++) nozzle(b, 0.085, 0.16, { at: [0.12, -0.5 + i * 0.17, -0.2 - i * 0.03], rot: [-28, 0, 0], flame: 1.1, seg: 10 });
    }));
  },
});
