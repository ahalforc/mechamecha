import { bolts, choice, definePart, nozzle, piston, range, toggle, vent } from '#engine';
import { saddle } from './_saddle.ts';

export const gauntlet = definePart({
  id: 'forearm.gauntlet',
  kind: 'forearm',
  name: 'KNOCK KNOCK',
  blurb: 'A second, much larger fist in front of the first one. Rockets behind, no patience at all.',
  tags: ['goliath', 'bastion', 'blunt'],
  stats: { mass: 9, firepower: 40, armor: 12, mobility: -3 },
  params: {
    size: range('Fist size', 0.7, 1.5, 1),
    reach: range('Reach', 0.7, 1.5, 1),
    stroke: range('Stroke', 0.2, 1.6, 0.9),
    face: choice('Knuckles', ['slab', 'studs', 'spikes'], 'studs'),
    burners: toggle('Burners', true),
    hazard: toggle('Hazard paint', true),
  },
  build(b, p) {
    const s = p.size, z = 1.0 * p.reach, x = 0.02;
    saddle(b, () => {
      // Cradle on the outside of the arm, rails that run past the wrist.
      b.prism([[-0.8, -0.3], [-0.9, 0.12], [-0.5, 0.36], [0.4, 0.34], [0.56, 0.1], [0.5, -0.3]], 0.3, { axis: 'x', at: [0.2, 0, 0], mat: 'primary', bevel: 0.07 });
      vent(b, [0.5, 0.3], { at: [0.36, 0, -0.2], rot: [0, 90, 0], slats: 4, glow: 'heat' });
      if (p.burners) for (const y of [-0.16, 0.18]) nozzle(b, 0.14, 0.3, { at: [0.24, y, -0.82], flame: 1.8 });
      b.joint('ram', { slide: 'z', min: -0.6, max: 2, rest: -0.1, deploy: 0, recoil: p.stroke, label: 'Ram' }, () => {
        for (const y of [-0.2, 0.2]) { b.cyl(0.075, 1.5, { axis: 'z', at: [0.24, y, z - 0.6], mat: 'steel', seg: 10, panel: 0 }); b.cyl(0.11, 0.2, { axis: 'z', at: [0.24, y, z + 0.06], mat: 'joint', seg: 10, bevel: 0.02, panel: 0 }); }
        // The big fist: a block, open behind so that the real hand fits in.
        b.group({ at: [x, 0, z + 0.62], scale: s }, () => {
          b.loft([[-0.5, -0.4], [-0.38, -0.5], [0.38, -0.5], [0.5, -0.4], [0.5, 0.4], [0.38, 0.5], [-0.38, 0.5], [-0.5, 0.4]], [[-0.44, 0.86, 1.0], [-0.2, 1.1, 1.22], [0.3, 1.14, 1.26], [0.46, 1.0, 1.1]], { axis: 'z', mat: 'primary' });
          for (let i = 0; i < 4; i++) {
            const y = 0.42 - i * 0.28;
            b.box([1.0, 0.24, 0.4], { at: [0, y, 0.52], mat: i % 2 ? 'tertiary' : 'secondary', bevel: 0.06, panel: 0 });
            if (p.face === 'studs') for (const q of [-0.28, 0.0, 0.28]) b.cyl(0.085, 0.14, { r2: 0.05, axis: 'z', at: [q, y, 0.76], mat: 'steel', seg: 8, panel: 0 });
            if (p.face === 'spikes') for (const q of [-0.22, 0.22]) b.cyl(0.1, 0.46, { r2: 0.01, axis: 'z', at: [q, y, 0.92], mat: 'steel', seg: 6, panel: 0 });
          }
          b.prism([[-0.2, -0.3], [0.26, -0.34], [0.5, -0.12], [0.44, 0.16], [-0.16, 0.2]], 0.22, { axis: 'x', at: [-0.62, 0.04, 0.12], mat: 'secondary', bevel: 0.05, panel: 0 });
          if (p.hazard) b.decal('stripes', [0.8, 0.26], { at: [0.572, 0, -0.02], rot: [0, 90, 0], mat: 'hazard' });
          bolts(b, [[-0.36, 0.46], [0.36, 0.46], [-0.36, -0.46], [0.36, -0.46]], 0.045, { at: [0.57, 0, 0.0], rot: [0, 90, 0] });
          b.torus(0.2, 0.04, { axis: 'z', at: [0, 0, 0.73], mat: 'heat', seg: 14, tube: 4, panel: 0 });
        });
      });
      piston(b, [0.38, 0.0, -0.3], [0.38, 0.0, z + 0.2], 0.07);
      b.muzzle({ at: [0.02, 0, z + 0.4], shot: 'slash', len: 0.9 * s + 0.3, rate: 1.8, color: 'heat', style: 'fist' });
    }, { len: 1.1, wide: 0.42 });
  },
});
