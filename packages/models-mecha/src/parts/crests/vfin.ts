import { definePart, range, strip, toggle } from '#engine';

export const vfin = definePart({
  id: 'crest.vfin',
  kind: 'crest',
  name: 'V-FIN',
  blurb: 'Command antenna. If you can see it, you are already on its channel.',
  tags: ['seraph', 'bastion', 'oni'],
  stats: { mass: 0.5, sensors: 10 },
  params: {
    length: range('Length', 0.5, 2.2, 1.25),
    spread: range('Spread', 5, 80, 40, 1),
    width: range('Width', 0.6, 1.8, 1),
    second: range('Lower blade', 0, 1, 0.55),
    lit: toggle('Light edge', false),
  },
  build(b, p) {
    const L = p.length, w = 0.15 * p.width;
    b.prism([[-0.16, -0.14], [0.14, -0.12], [0.24, 0.06], [0.1, 0.2], [-0.12, 0.16]], 0.13, { axis: 'x', at: [0.02, 0, 0.04], mat: 'primary', bevel: 0.03, panel: 0 });
    b.cyl(0.07, 0.17, { axis: 'x', at: [0.03, 0.02, 0.04], mat: 'gold', seg: 8, bevel: 0.02, panel: 0 });
    b.joint('fin', { at: [0.07, 0.04, 0.1], axis: 'z', min: -90, max: 5, rest: -p.spread, deploy: -Math.min(85, p.spread + 10), label: 'Fin spread' }, () => {
      // Broad face to the front, trailing edge stepped.
      b.group({ rot: [-14, 0, 0] }, () => {
        b.prism([[-w * 0.5, -0.05], [w * 0.8, -0.02], [w * 1.25, L * 0.24], [w * 0.7, L * 0.3], [w * 0.74, L * 0.62], [0.01, L], [-w * 0.42, L * 0.4]], 0.05, { mat: 'trim', bevel: 0.018, panel: 0 });
        b.prism([[-w * 0.1, 0.02], [w * 0.55, 0.05], [w * 0.75, L * 0.2], [w * 0.36, L * 0.26], [w * 0.1, L * 0.6], [-w * 0.12, L * 0.3]], 0.072, { mat: 'secondary', bevel: 0.01, panel: 0 });
        if (p.lit) strip(b, [0.028, L * 0.6], { at: [-w * 0.2, L * 0.38, 0.03], rot: [0, 0, -4] });
      });
      if (p.second > 0.05) b.group({ rot: [-6, 0, -34], at: [0.02, 0, -0.03] }, () => {
        const l = L * p.second;
        b.prism([[-w * 0.4, -0.04], [w * 0.6, -0.02], [w * 0.6, l * 0.4], [0, l], [-w * 0.34, l * 0.4]], 0.045, { mat: 'trim', bevel: 0.015, panel: 0 });
      });
    });
  },
});
