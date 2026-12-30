import { antenna, definePart, lens, range, toggle, vent } from '#engine';
import { neck } from '../_rig.ts';
import { ports, slab } from '../_shapes.ts';

export const titanBridge = definePart({
  id: 'bridge.titan',
  kind: 'bridge',
  name: 'FOREMAN',
  blurb: 'A small grey helmet between two very large shoulders. It has seen worse.',
  tags: ['titan'],
  stats: { mass: 4, armor: 10, sensors: 18 },
  params: { size: range('Size', 0.7, 1.4, 1), crest: range('Crest', 0, 1.5, 0.8), jaw: toggle('Jaw guard', true), whips: range('Antennas', 0, 3, 2, 1) },
  build(b, p) {
    neck(b, p.size, () => {
      b.cyl(0.24, 0.3, { at: [0, 0.06, 0], mat: 'joint', seg: 14, panel: 0 });
      b.prism([[-0.36, 0.14], [0.3, 0.1], [0.42, 0.3], [0.36, 0.58], [0.1, 0.78], [-0.26, 0.76], [-0.42, 0.5]], 0.5, { axis: 'x', mat: 'steel', bevel: 0.12 });
      b.prism([[0.02, 0.5], [0.42, 0.44], [0.4, 0.62], [0.12, 0.82], [-0.3, 0.8]], 0.3, { axis: 'x', mat: 'secondary', bevel: 0.05 });
      b.box([0.42, 0.09, 0.08], { at: [0, 0.4, 0.38], mat: 'dark', bevel: 0.02, panel: 0 });
      b.mirror((s) => {
        lens(b, 0.05, { at: [0.12, 0.4, 0.43] });
        if (p.jaw) b.prism([[0.0, 0.08], [0.4, 0.06], [0.46, 0.26], [0.2, 0.34], [0.0, 0.3]], 0.1, { axis: 'x', at: [0.22, 0, 0], rot: [0, -10, 0], mat: 'joint', bevel: 0.03 });
        b.cyl(0.12, 0.08, { axis: 'x', at: [0.27, 0.42, -0.06], mat: 'joint', seg: 12, bevel: 0.02, panel: 0 });
        for (let i = 0; i < p.whips; i++) if (s === 'L' || i < 1) antenna(b, 0.5 + i * 0.22, 0.016, { at: [0.26, 0.5, -0.14 - i * 0.08], rot: [-14, 0, -8] });
      });
      vent(b, [0.24, 0.14], { at: [0, 0.22, 0.38], slats: 3 });
      if (p.crest > 0.05) slab(b, [0.12, 0.3 * p.crest, 0.52], { at: [0, 0.76 + 0.12 * p.crest, -0.06], rot: [-10, 0, 0], mat: 'primary' });
      ports(b, 0.3, 4, { at: [0, 0.56, -0.42], rot: [0, 180, 0], h: 0.06 });
    });
  },
});
