import { definePart, range } from '#engine';

export const binaryCore = definePart({
  id: 'core.binary', kind: 'core', name: 'BINARY', blurb: 'Two stars the size of plums, falling around each other. You feel it when you turn.',
  tags: ['strix', 'warden'], stats: { output: 170, mass: 2, mobility: -8, heat: 12 },
  params: { size: range('Size', 0.7, 1.4, 1), apart: range('Distance', 0.6, 1.6, 1), speed: range('Speed', 60, 400, 190, 5) },
  build(b, p) {
    b.group({ scale: p.size }, () => {
      b.torus(0.25, 0.045, { axis: 'z', mat: 'steel', seg: 24, tube: 5, panel: 0 });
      b.torus(0.19, 0.02, { axis: 'z', at: [0, 0, 0.03], mat: 'gold', seg: 22, tube: 4, panel: 0 });
      b.cyl(0.22, 0.06, { axis: 'z', at: [0, 0, -0.05], mat: 'dark', seg: 16, panel: 0 });
      b.joint('binary', { at: [0, 0, 0.06], axis: 'z', spin: p.speed, fireSpin: p.speed, hidden: true }, () => {
        b.sphere(0.075, { at: [0.1 * p.apart, 0, 0], mat: 'energy', seg: 10, rows: 6, panel: 0 });
        b.sphere(0.055, { at: [-0.12 * p.apart, 0, 0], mat: 'heat', seg: 10, rows: 6, panel: 0 });
        b.flare({ at: [0.1 * p.apart, 0, 0.06], r: 0.2, color: 'energy' });
        b.flare({ at: [-0.12 * p.apart, 0, 0.06], r: 0.16, color: 'heat' });
      });
      b.radial(4, () => b.box([0.09, 0.07, 0.1], { at: [0, 0.27, 0], mat: 'frame', bevel: 0.02, panel: 0 }), { axis: 'z', start: 45 });
    });
  },
});
