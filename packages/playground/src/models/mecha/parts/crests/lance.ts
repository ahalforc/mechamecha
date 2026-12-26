import { definePart, range, toggle } from '#engine';

export const lance = definePart({
  id: 'crest.lance',
  kind: 'crest',
  name: 'LANCE EARS',
  blurb: 'Tall blade antennae with a light channel.',
  tags: ['seraph'],
  stats: { mass: 0.4, sensors: 8 },
  params: {
    length: range('Length', 0.4, 2.2, 1.25),
    sweep: range('Sweep', -20, 70, 14, 1),
    splay: range('Splay', -10, 50, 14, 1),
    lit: toggle('Light channel', true),
  },
  build(b, p) {
    const L = p.length;
    b.joint('ear', { axis: 'x', min: -40, max: 40, label: 'Antenna tilt', sway: [1.5, 0.23, 0.2] }, () => {
      b.cyl(0.1, 0.16, { axis: 'x', seg: 10, mat: 'joint', bevel: 0.025, panel: 0 });
      // The flat of the blade is turned halfway to the front, so the channel shows from every side.
      b.group({ rot: [-p.sweep, 0, -p.splay] }, () => b.group({ at: [0.04, 0, 0], rot: [0, 52, 0] }, () => {
        const back = 0.1, lead = -0.13;
        b.blade([[-0.34, -0.02, 0.02, 0.02], [-0.16, -0.09, 0.07, 0.08], [0.02, lead, back, 0.11], [L * 0.3, lead * 0.92, back * 0.86, 0.1], [L * 0.94, -0.05, 0.02, 0.045], [L, -0.03, -0.02, 0.01]], { mat: 'secondary', bias: 0.5, panel: 0, flat: 0.4 });
        // Pale leading edge over the lower half.
        b.blade([[-0.02, lead - 0.035, lead + 0.05, 0.075], [L * 0.28, lead * 0.92 - 0.035, lead * 0.92 + 0.045, 0.07], [L * 0.6, lead * 0.66 - 0.012, lead * 0.66 + 0.012, 0.02]], { mat: 'trim', panel: 0 });
        b.box([0.19, 0.12, 0.15], { at: [-0.01, 0.06, 0], mat: 'steel', bevel: 0.025, panel: 0 });
        if (p.lit) b.blade([[L * 0.1 + 0.06, -0.045, 0.015, 0.128], [L * 0.62, -0.05, -0.005, 0.105], [L * 0.86, -0.034, -0.014, 0.076]], { mat: 'glow', bias: -0.8, panel: 0, flat: 0.96 });
      }));
    });
  },
});
