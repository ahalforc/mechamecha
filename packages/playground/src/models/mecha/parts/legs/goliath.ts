import { PROFILE, bolts, choice, definePart, hatch, piston, range, squircle, toggle, vent } from '#engine';
import { legRig } from './_rig.ts';

export const goliathLeg = definePart({
  id: 'leg.goliath',
  kind: 'leg',
  name: 'GOLIATH',
  blurb: 'Two barrels on two stilts. The disc at the knee is a flywheel, and it is why the thing never falls over.',
  tags: ['goliath'],
  stats: { mass: 15, armor: 28, mobility: -2 },
  params: {
    length: range('Length', 0.8, 1.3, 1.02),
    bulk: range('Bulk', 0.75, 1.35, 1),
    disc: range('Knee disc', 0, 1.5, 1),
    foot: choice('Foot', ['small', 'pad'], 'small'),
    marks: toggle('Hazard marks', true),
  },
  build(b, p) {
    const up = 1.92 * p.length, low = 2.4 * p.length, k = p.bulk, soft = squircle(3, 18);
    legRig(b, {
      up, low, spread: 8, turnout: 8, ankle: { min: -45, max: 45, rest: -10 },
      hip: () => b.cyl(0.36 * k, 0.6 * k, { axis: 'x', mat: 'joint', seg: 14, bevel: 0.05, panel: 0 }),
      thigh: () => {
        // Barrel: fat at the top, cut off flat above the knee.
        b.loft(soft, [[0.26, 0.62 * k, 0.72 * k, 0.12, 0.02], [0.12, 0.94 * k, 1.06 * k, 0.14, 0.04], [-0.36, 1.14 * k, 1.28 * k, 0.14, 0.06], [-1.0 * p.length, 1.08 * k, 1.2 * k, 0.1, 0.05], [-up + 0.52, 0.86 * k, 0.98 * k, 0.06, 0.03], [-up + 0.42, 0.7 * k, 0.8 * k, 0.05, 0.02]], { mat: 'primary', crease: 46 });
        b.loft(soft, [[-0.98 * p.length, 1.13 * k, 1.25 * k, 0.1, 0.05], [-1.03 * p.length, 1.13 * k, 1.25 * k, 0.1, 0.05]], { mat: 'secondary', crease: 46, panel: 0 });
        b.group({ at: [0.02, -0.34, 0.69 * k], rot: [2, 0, 0] }, () => { b.cyl(0.17, 0.06, { axis: 'z', mat: 'white', seg: 16, bevel: 0.02, panel: 0 }); b.box([0.09, 0.2, 0.06], { at: [0, 0, 0.02], mat: 'dark', bevel: 0.03, panel: 0 }); });
        hatch(b, [0.4, 0.5], { at: [0.7 * k, -0.62, 0.06], rot: [0, 90, 0], mat: 'primary' });
        if (p.marks) b.group({ at: [0.3 * k, -0.78, 0.62 * k], rot: [0, 20, 0] }, () => b.box([0.18, 0.05, 0.05], { rot: [0, 0, -40], mat: 'hazard', bevel: 0.01, panel: 0 }));
        b.cyl(0.26 * k, 0.6, { at: [0, -up + 0.34, 0], mat: 'frame', seg: 12, panel: 0 });
        for (const x of [-0.24, 0.24]) piston(b, [x * k, -up + 0.62, 0.2 * k], [x * k, -up - 0.24, 0.26 * k], 0.08);
      },
      shin: () => {
        b.cyl(0.32 * k, 0.72 * k, { axis: 'x', mat: 'joint', seg: 16, bevel: 0.05, panel: 0 });
        // Flywheel on the outside.
        if (p.disc > 0.05) {
          const r = 0.52 * p.disc * k;
          b.group({ at: [0.46 * k, 0.02, 0.02] }, () => {
            b.lathe([[r * 0.5, -0.12], [r, -0.09], [r, 0.09], [r * 0.88, 0.15], [r * 0.7, 0.15], [r * 0.64, 0.1]], { axis: 'x', seg: 26, mat: 'primary', crease: 34, panel: 0.6 });
            b.cyl(r * 0.66, 0.1, { axis: 'x', at: [0.06, 0, 0], mat: 'frame', seg: 22, panel: 0 });
            b.joint('disc', { at: [0.1, 0, 0], axis: 'x', spin: 40, fireSpin: 120, hidden: true }, () => {
              b.cyl(r * 0.46, 0.08, { axis: 'x', mat: 'white', seg: 18, bevel: 0.025, panel: 0 });
              b.radial(3, () => b.box([0.1, r * 0.3, 0.07], { at: [0.01, r * 0.26, 0], mat: 'joint', bevel: 0.015, panel: 0 }), { axis: 'x' });
            });
          });
        }
        b.socket('knee', { at: [0, 0.02, 0.38 * k], accepts: 'knee', label: 'Knee mount' });
        // Shin: a long slab, open at the top where the rams go in.
        b.loft(PROFILE.plate, [[-0.3, 0.6 * k, 0.62 * k, 0.02, -0.02], [-0.56, 0.84 * k, 0.94 * k, 0.03, -0.02], [-1.2 * p.length, 0.82 * k, 0.92 * k, 0.03, 0], [-low + 0.36, 0.6 * k, 0.7 * k, 0, 0.02], [-low + 0.22, 0.5 * k, 0.56 * k, 0, 0.02]], { mat: 'primary' });
        b.box([0.5 * k, 0.4, 0.12], { at: [0.02, -0.5, 0.42 * k], mat: 'dark', bevel: 0.03, panel: 0 });
        b.row(3, [0.14 * k, 0, 0], () => b.cyl(0.045, 0.36, { at: [0.02, -0.5, 0.48 * k], mat: 'white', seg: 8, panel: 0 }));
        b.prism([[-0.34 * k, -0.74], [0.38 * k, -0.7], [0.34 * k, -1.24 * p.length], [0.2 * k, -low + 0.42], [-0.18 * k, -low + 0.42], [-0.32 * k, -1.24 * p.length]], 0.16, { at: [0.02, 0, 0.45 * k], rot: [1.5, 0, 0], mat: 'primary', bias: 0.4, bevel: 0.06 });
        vent(b, [0.4 * k, 0.56], { at: [0.02, -1.0, -0.47 * k], rot: [0, 180, 0], slats: 5 });
        if (p.marks) b.decal('arrow', [0.22, 0.22], { at: [0.03, -1.4 * p.length, 0.54 * k], mat: 'hazard' });
        bolts(b, [[-0.22, -0.84], [0.26, -0.84]], 0.035, { at: [0, 0, 0.535 * k] });
        b.cyl(0.18 * k, 0.4, { at: [0, -low + 0.16, 0], mat: 'frame', seg: 12, panel: 0 });
        b.socket('calf', { at: [0, -1.0, -0.5 * k], accepts: 'calf', label: 'Calf mount' });
      },
      foot: () => {
        b.sphere(0.22 * k, { mat: 'joint', panel: 0 });
        b.mirror(() => piston(b, [0.2 * k, 0.24, 0.1], [0.24 * k, -0.16, 0.3], 0.05));
        if (p.foot === 'small') {
          b.loft(PROFILE.block, [[-0.4, 0.66 * k, 0.86, 0, 0.12], [-0.24, 0.62 * k, 0.78, 0, 0.1], [-0.08, 0.4 * k, 0.44, 0, 0.02]], { mat: 'secondary', panel: 0.6 });
          for (const x of [-0.17, 0.17]) b.prism([[0.3, -0.12], [0.62, -0.2], [0.74, -0.42], [0.28, -0.42]], 0.28 * k, { axis: 'x', at: [x * k, 0, 0], mat: 'primary', bevel: 0.05, panel: 0 });
          b.prism([[-0.24, -0.12], [-0.44, -0.24], [-0.46, -0.42], [-0.2, -0.42]], 0.4 * k, { axis: 'x', mat: 'primary', bevel: 0.05, panel: 0 });
        } else {
          b.cyl(0.62 * k, 0.16, { at: [0, -0.34, 0.08], r2: 0.46 * k, seg: 12, mat: 'primary', bevel: 0.04, panel: 0.6 });
          b.cyl(0.68 * k, 0.08, { at: [0, -0.42, 0.08], seg: 12, mat: 'dark', panel: 0 });
        }
      },
    });
  },
});
