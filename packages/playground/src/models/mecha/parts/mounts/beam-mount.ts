import { PROFILE, definePart, lens, range, strip, toggle } from '#engine';
import { edge } from '../weapons/_kit.ts';
import { swivel } from './_turret.ts';

export const beamMount = definePart({
  id: 'mount.beam-cannon',
  kind: 'mount',
  name: 'MATINS',
  blurb: 'Shoulder beam cannon. A rack of cooling vanes stands up when it charges.',
  tags: ['seraph', 'beam', 'gun'],
  stats: { mass: 6, firepower: 38, power: -24, heat: 16 },
  params: {
    length: range('Length', 1, 3, 1.8),
    fins: range('Cooling vanes', 0, 9, 6),
    fin: range('Vane size', 0.5, 1.8, 1),
    aperture: range('Aperture', 0.7, 1.6, 1),
    hood: toggle('Muzzle hood', true),
  },
  build(b, p) {
    const L = p.length, k = p.aperture;
    swivel(b, 0.3, () => {
      b.joint('elevation', { at: [0, 0.24, -0.05], axis: 'x', min: -40, max: 20, rest: -34, deploy: 0, aim: 'pitch', label: 'Elevation' }, () => {
        b.loft(PROFILE.oct, [[-0.75, 0.16, 0.2, 0, 0.02], [-0.5, 0.44, 0.5, 0, 0.02], [0.2, 0.52, 0.56, 0, 0.02], [L * 0.6, 0.4 * k, 0.44 * k, 0, 0.02], [L, 0.36 * k, 0.4 * k, 0, 0.02]], { axis: 'z', mat: 'primary', circuit: 0.8 });
        b.prism([[-0.46, -0.32], [-0.2, -0.1], [L * 0.7, -0.06], [L * 0.9, -0.2], [L * 0.4, -0.34]], 0.3, { axis: 'x', mat: 'secondary', bevel: 0.05 });
        b.mirror(() => {
          b.prism([[-0.5, -0.06], [-0.3, 0.16], [L * 0.52, 0.12], [L * 0.62, -0.04], [0.1, -0.14]], 0.08, { axis: 'x', at: [0.26, 0.02, 0], rot: [0, -2, 0], mat: 'white', bevel: 0.025, panel: 0 });
          strip(b, [L * 0.4, 0.045], { at: [0.31, 0.04, L * 0.1], rot: [0, 88, 0] });
        });
        // Vanes lie back at rest and rise in a wave.
        for (let i = 0; i < p.fins; i++) {
          const z = -0.36 + (i * L * 0.62) / Math.max(1, p.fins - 1);
          b.joint(`vane${i}`, { at: [0, 0.22, z], axis: 'x', min: -10, max: 90, rest: -72, deploy: -14 - i * 2, hidden: true }, () => {
            const h = 0.52 * p.fin * (1 - Math.abs(i / Math.max(1, p.fins - 1) - 0.35) * 0.6);
            b.prism([[-0.2, 0], [0.2, 0], [0.26, h * 0.6], [0.14, h], [-0.14, h], [-0.26, h * 0.6]], 0.045, { mat: i % 2 ? 'white' : 'secondary', bevel: 0.01, panel: 0 });
            b.box([0.3, h * 0.16, 0.06], { at: [0, h * 0.72, 0], mat: 'heat', bias: -1, bevel: 0, panel: 0 });
          });
        }
        lens(b, 0.17 * k, { at: [0, 0.02, L + 0.02], color: 'energy' });
        if (p.hood) {
          edge(b, [[L * 0.55, 0.24 * k, 0.02, 0.06, 0.3 * k], [L * 0.85, 0.27 * k, 0.03, 0.08, 0.36 * k], [L + 0.5 * k, 0.2 * k, 0.01, 0.02, 0.06]], { mat: 'white', flat: 0.6, spine: 0.8 });
          b.mirror(() => edge(b, [[L * 0.7, 0, 0.03, 0.06, 0.16 * k], [L * 0.9, 0, 0.04, 0.07, 0.2 * k], [L + 0.34 * k, 0, 0.01, 0.01, 0.03]], { at: [0.18 * k, -0.05, 0], rot: [0, 0, 118], mat: 'secondary', flat: 0.6, spine: 0.8 }));
        }
        b.muzzle({ at: [0, 0.02, L + 0.2], shot: 'beam', rate: 0.7, size: 0.7 * k });
        b.joint('recoil', { slide: 'z', min: -0.3, max: 0.1, rest: 0, recoil: -0.2, hidden: true }, () => b.cyl(0.13, 0.4, { axis: 'z', at: [0, 0.02, -0.78], mat: 'gold', seg: 8, bevel: 0.03, panel: 0 }));
      });
    }, { r: 0.24, foot: 'white', ring: 'gold' });
  },
});
