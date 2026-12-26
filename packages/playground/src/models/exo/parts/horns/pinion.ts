import { definePart, range } from '#engine';

export const pinionHorn = definePart({
  id: 'horn.pinion', kind: 'horn', name: 'TEMPLE WINGS', blurb: 'They do not lift anything. They do tell the wind where you are going.',
  tags: ['gryphon', 'archon', 'templar'], stats: { mobility: 3, sensors: 2 },
  params: { length: range('Length', 0.4, 1.8, 1), count: range('Feathers', 2, 6, 4, 1), lift: range('Lift', 0, 80, 48, 1) },
  build(b, p) {
    b.cyl(0.1, 0.08, { axis: 'x', at: [0.03, 0, 0], mat: 'gold', seg: 12, bevel: 0.02, panel: 0 });
    b.joint('pinion', { at: [0.06, 0, 0], axis: 'x', min: -50, max: 50, rest: 0, deploy: -10, sway: [3, 0.27, 0], label: 'Temple wing' }, () => {
      for (let i = 0; i < p.count; i++) {
        const t = i / Math.max(1, p.count - 1), l = p.length * (0.95 - t * 0.4);
        // Feathers run back from the temple, the longest on top.
        b.group({ at: [0.02 * i, 0.04 - t * 0.1, -0.02], rot: [-90 + p.lift - t * p.lift * 0.8, 0, -8 - i * 3] }, () => b.group({ rot: [0, 90, 0] }, () => b.blade([[0, -0.05, 0.06, 0.04], [l * 0.3, -0.09, 0.1, 0.06], [l * 0.8, -0.05, 0.1, 0.04], [l, 0.05, 0.07, 0.008]], { mat: i % 2 ? 'gold' : 'white', panel: 0, flat: 0.3 })));
      }
    });
  },
});
