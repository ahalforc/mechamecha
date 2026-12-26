import { definePart, nozzle, range, squircle } from '#engine';

export const ion = definePart({
  id: 'drive.ion', kind: 'drive', name: 'ION BLOCK', blurb: 'Quiet, clean and only slightly on fire.',
  tags: ['machine'], stats: { thrust: 130, mass: 12, power: -30 },
  params: { nozzles: range('Nozzles', 2, 6, 3), radius: range('Radius', 0.2, 0.6, 0.38), length: range('Length', 0.6, 1.8, 1.0) },
  build(b, p) {
    const w = p.nozzles * p.radius * 1.2;
    b.loft(squircle(4, 14), [[0.2, w * 1.5, 1.2], [-0.1, w * 2, 1.5], [-p.length * 0.6, w * 1.8, 1.3]], { axis: 'z', mat: 'secondary', crease: 32 });
    b.row(p.nozzles, [p.radius * 2.3, 0, 0], () => nozzle(b, p.radius, p.length, { at: [0, 0, -p.length * 0.55], rot: [0, 180, 0], flame: 3.4, petals: 6 }));
    b.mirror(() => b.prism([[-0.2, 0], [0.7, 0], [0.4, 0.9], [-0.1, 0.7]], 0.1, { axis: 'x', at: [w * 0.94, 0.4, -p.length * 0.5], mat: 'trim', bevel: 0.03 }));
  },
});
