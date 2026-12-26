import { definePart, lens, range, toggle } from '#engine';
import { edge } from '../weapons/_kit.ts';
import { saddle } from './_saddle.ts';

export const beamShield = definePart({
  id: 'forearm.beam-shield',
  kind: 'forearm',
  name: 'AEGIS LEAF',
  blurb: 'Petal emitter that throws up a hexagonal field when the unit goes hot.',
  tags: ['seraph', 'shield', 'beam'],
  stats: { mass: 2, armor: 22, power: -18 },
  params: {
    size: range('Field size', 0.8, 2.8, 1.9),
    dome: range('Field curve', 0.2, 1, 0.5),
    petals: range('Petals', 3, 6, 4),
    petal: range('Petal length', 0.5, 1.5, 0.9),
    lit: toggle('Always on', false),
  },
  build(b, p) {
    saddle(b, () => {
      b.prism([[-0.52, -0.1], [-0.34, 0.2], [0.34, 0.2], [0.66, 0.06], [0.66, -0.08], [0.34, -0.2], [-0.34, -0.2]], 0.18, { axis: 'x', at: [0.12, 0, 0], mat: 'white', bevel: 0.05 });
      b.group({ at: [0.24, 0, 0.1], rot: [0, 90, 0] }, () => {
        // Local +Z now points away from the arm.
        b.cyl(0.26, 0.12, { axis: 'z', mat: 'secondary', seg: 12, bevel: 0.03, panel: 0 });
        b.torus(0.2, 0.04, { axis: 'z', at: [0, 0, 0.07], mat: 'gold', seg: 14, tube: 4, panel: 0 });
        lens(b, 0.17, { at: [0, 0, 0.1], color: 'energy' });
        b.radial(p.petals, (i) => {
          b.joint(`petal${i}`, { at: [0, 0.18, 0.03], axis: 'x', min: -20, max: 90, rest: 0, deploy: 44, hidden: true }, () => {
            const L = p.petal;
            b.group({ rot: [-90, 0, 0] }, () => {
              edge(b, [[0, 0.02, 0.04, 0.05, 0.16], [L * 0.3, 0.07, 0.05, 0.05, 0.3], [L * 0.75, 0.05, 0.03, 0.03, 0.2], [L, -0.02, 0.005, 0.005, 0.02]], { mat: i % 2 ? 'primary' : 'white', flat: 0.7, spine: 0.8 });
              b.box([0.05, 0.05, L * 0.5], { at: [0, 0.115, L * 0.4], mat: 'glow', bevel: 0, panel: 0 });
            });
          });
        }, { axis: 'z', start: 45 });
        const arc = 18 + p.dome * 52, r = p.size / Math.sin((arc * Math.PI) / 180);
        b.shield({ at: [0, 0, 0.55 - r], r, arc, deployed: !p.lit });
      });
    });
  },
});
