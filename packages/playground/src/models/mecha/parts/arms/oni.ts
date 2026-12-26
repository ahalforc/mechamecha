import { PROFILE, choice, definePart, hub, range, squircle } from '#engine';
import { hand } from './_hand.ts';
import { armRig } from './_rig.ts';
import { horn } from './_shapes.ts';

export const oniArm = definePart({
  id: 'arm.oni',
  kind: 'arm',
  name: 'ONI KOTE',
  blurb: 'Lacquered bands over a black core, with a horn where the elbow should be.',
  tags: ['oni'],
  stats: { mass: 5, armor: 14, mobility: 4, strength: 16, firepower: 4 },
  params: {
    length: range('Length', 0.85, 1.35, 1),
    bands: range('Sleeve bands', 2, 5, 3),
    flare: range('Plate flare', 0.6, 1.5, 1),
    spike: range('Elbow horn', 0, 1.8, 1),
    edge: choice('Forearm edge', ['none', 'sickles', 'fin'], 'sickles'),
  },
  build(b, p) {
    const up = 1.5 * p.length, low = 1.62 * p.length, f = p.flare;
    const limb = squircle(2.6, 12);
    armRig(b, {
      up,
      pauldron: 'pauldron.oni',
      shoulder: () => { b.sphere(0.32, { mat: 'joint', panel: 0 }); },
      upper: () => {
        b.loft(limb, [[-0.2, 0.36, 0.4], [-0.7, 0.42, 0.46], [-up + 0.1, 0.3, 0.34]], { mat: 'frame', crease: 50 });
        // Bell-shaped bands, each one hanging over the next, gilt on the lower lip.
        const n = p.bands, h = (up - 0.42) / n;
        for (let i = 0; i < n; i++) {
          const y = -0.22 - i * h, w = (0.66 - i * (0.16 / n)), lip = w + 0.16 * f;
          b.loft(PROFILE.oct, [[y, w * 0.78, w * 0.84, 0.03], [y - h * 0.5, w * 0.98, w * 1.06, 0.03], [y - h * 1.12, lip, lip * 1.08, 0.04]], { mat: i % 2 ? 'secondary' : 'primary', panel: 0, bias: i % 2 ? 0 : 0.3 });
          b.loft(PROFILE.oct, [[y - h * 0.98, lip * 1.04, lip * 1.12, 0.04], [y - h * 1.24, lip * 1.07, lip * 1.15, 0.04]], { mat: 'gold', panel: 0 });
        }
      },
      fore: () => {
        hub(b, 0.19, 0.44, { cap: 'secondary' });
        b.loft(limb, [[-0.1, 0.3, 0.34], [-0.5, 0.46, 0.52, 0.02, -0.03], [-1.0, 0.4, 0.46, 0.02, -0.02], [-low + 0.12, 0.26, 0.3]], { mat: 'frame', crease: 50 });
        // Elbow cop: a gilt disc under a black boss, horn growing out of it.
        b.group({ at: [0, 0.0, -0.2], rot: [-8, 0, 0] }, () => {
          b.cyl(0.25, 0.12, { axis: 'z', seg: 10, mat: 'gold', bevel: 0.03, panel: 0 });
          b.cyl(0.18, 0.22, { axis: 'z', seg: 10, mat: 'secondary', bevel: 0.05, panel: 0 });
          if (p.spike > 0.05) {
            const s = p.spike;
            horn(b, [[0, 0, -0.06], [0, 0.04, -0.42 * s], [0, 0.32 * s, -0.86 * s], [0, 0.92 * s, -1.1 * s]], [0.15, 0.13, 0.085, 0.004], { mat: 'white', seg: 6, crease: 30 });
            b.torus(0.15, 0.035, { axis: 'z', at: [0, 0.0, -0.14], mat: 'gold', seg: 10, tube: 4, panel: 0 });
          }
        });
        // Flared cuff, then splints laid like roof tiles round the outside.
        b.loft(PROFILE.oct, [[-0.2, 0.72 * f, 0.78 * f, 0.04], [-0.3, 0.78 * f, 0.84 * f, 0.05], [-0.56, 0.5, 0.56, 0.03]], { mat: 'primary', panel: 0, bias: 0.3 });
        b.loft(PROFILE.oct, [[-0.12, 0.76 * f, 0.82 * f, 0.04], [-0.24, 0.8 * f, 0.86 * f, 0.045]], { mat: 'gold', panel: 0 });
        b.radial(5, (i) => {
          const o = i % 2 === 0, L = o ? 1 : 0.86;
          b.prism([[-0.13, 0.0], [0.13, 0.0], [0.17, -0.42 * L], [0.12, -0.8 * L], [0, -0.98 * L], [-0.12, -0.8 * L], [-0.17, -0.42 * L]], 0.09, { at: [0, -0.38, o ? 0.33 : 0.29], rot: [-6 + (o ? 3 : 0), 0, 0], mat: o ? 'primary' : 'secondary', bevel: 0.03, panel: 0 });
          if (o) b.prism([[-0.06, 0], [0.06, 0], [0.03, -0.16], [0, -0.2], [-0.03, -0.16]], 0.05, { at: [0, -1.1, 0.4], mat: 'gold', bevel: 0.01, panel: 0 });
        }, { axis: 'y', start: -14, arc: 208 });
        if (p.edge === 'sickles') for (let i = 0; i < 2; i++) horn(b, [[0.3, -0.62 - i * 0.36, -0.08], [0.58, -0.58 - i * 0.36, -0.2], [0.82, -0.2 - i * 0.34, -0.42]], [0.12, 0.1, 0.004], { mat: 'steel', seg: 5, flat: 0.5, crease: 20 });
        if (p.edge === 'fin') b.blade([[-1.45, 0.02, 0.05, 0.01], [-1.2, -0.02, 0.2, 0.07], [-0.5, -0.02, 0.36, 0.1], [0.3, 0.18, 0.4, 0.05], [0.62, 0.4, 0.43, 0.01]], { at: [0.3, 0, -0.06], mat: 'steel', panel: 0, ridge: 0.2 });
        b.loft(PROFILE.oct, [[-low + 0.26, 0.4, 0.46, 0.02], [-low + 0.1, 0.52, 0.58, 0.02]], { mat: 'primary', panel: 0 });
        b.loft(PROFILE.oct, [[-low + 0.12, 0.54, 0.6, 0.02], [-low + 0.05, 0.55, 0.61, 0.02]], { mat: 'gold', panel: 0 });
        b.socket('forearm', { at: [0.42, -0.76, 0], accepts: 'forearm', label: 'Forearm mount' });
        b.group({ at: [0, -low, 0] }, () => hand(b, { size: 1.04, plate: 'secondary' }));
      },
    });
  },
});
