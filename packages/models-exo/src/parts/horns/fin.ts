import { definePart, range, strip, toggle } from '#engine';

export const finHorn = definePart({
  id: 'horn.fin', kind: 'horn', name: 'SENSOR FIN', blurb: 'Hears a heartbeat at four hundred metres. Yours, mostly.',
  tags: ['strix', 'moroi'], stats: { sensors: 9 },
  params: { length: range('Length', 0.4, 1.8, 1), rake: range('Rake', -30, 70, 34, 1), lit: toggle('Lit edge', true) },
  build(b, p) {
    const l = p.length;
    b.cyl(0.09, 0.08, { axis: 'x', at: [0.02, 0, 0], mat: 'joint', seg: 10, bevel: 0.02, panel: 0 });
    b.group({ at: [0.06, 0, 0], rot: [-p.rake, 0, -9] }, () => {
      b.prism([[0.08, -0.08], [0.1, 0.2], [0.0, l], [-0.08, l * 0.86], [-0.14, 0.2], [-0.08, -0.12]], 0.05, { axis: 'x', mat: 'primary', bevel: 0.018, panel: 0 });
      b.prism([[0.02, 0.04], [0.04, 0.22], [-0.01, l * 0.7], [-0.07, 0.24]], 0.075, { axis: 'x', mat: 'secondary', bevel: 0.01, panel: 0 });
      if (p.lit) strip(b, [0.025, l * 0.5], { at: [0.04, l * 0.4, 0.0], rot: [0, 90, 0] });
    });
  },
});
