import { PROFILE, definePart, hub, piston, range, squircle, toggle, vent } from '#engine';
import { legRig } from '../_rig.ts';
import { ladder, line, slab } from '../_shapes.ts';

export const paladinLeg = definePart({
  id: 'leg.paladin',
  kind: 'leg',
  name: 'PALADIN',
  blurb: 'As close to an athlete as four thousand tons can get.',
  tags: ['paladin'],
  stats: { mass: 20, armor: 20, mobility: 8, thrust: 20 },
  params: { length: range('Length', 0.9, 1.3, 1.1), bulk: range('Bulk', 0.8, 1.25, 1), fin: range('Calf plate', 0.4, 1.6, 1), trim: toggle('Painted edges', true) },
  build(b, p) {
    const up = 1.96 * p.length, low = 2.3 * p.length, k = p.bulk, soft = squircle(2.9, 18);
    legRig(b, {
      up, low, spread: 9, turnout: 12, knee: 16,
      hip: () => b.sphere(0.42 * k, { mat: 'joint', panel: 0 }),
      thigh: () => {
        b.cyl(0.32 * k, up, { at: [0, -up / 2, 0], mat: 'frame', seg: 14, panel: 0 });
        b.loft(soft, [[0.14, 0.72 * k, 0.8 * k, 0.04, 0.02], [-0.16, 1.0 * k, 1.1 * k, 0.04, 0.04], [-0.8 * p.length, 0.98 * k, 1.08 * k, 0.04, 0.06], [-up + 0.42, 0.7 * k, 0.78 * k, 0.02, 0.04]], { mat: 'primary', crease: 42 });
        for (const x of [-0.12, 0.16]) b.box([0.09, 0.5, 0.06], { at: [x * k, -0.44, 0.585 * k], rot: [-2, 0, 0], mat: 'dark', bevel: 0.03, panel: 0 });
        if (p.trim) b.loft(soft, [[-0.86 * p.length, 0.99 * k, 1.09 * k, 0.04, 0.06], [-0.98 * p.length, 0.95 * k, 1.05 * k, 0.04, 0.06]], { mat: 'tertiary', crease: 42, panel: 0 });
        piston(b, [0, -up + 0.7, -0.42 * k], [0, -up - 0.4, -0.38 * k], 0.09);
      },
      shin: () => {
        hub(b, 0.38 * k, 0.84 * k, { cap: 'secondary' });
        b.socket('knee', { at: [0, 0.04, 0.4 * k], accepts: 'knee', label: 'Knee mount' });
        b.cyl(0.26 * k, low - 0.2, { at: [0, -low / 2, 0], mat: 'frame', seg: 12, panel: 0 });
        slab(b, [0.6 * k, 0.6, 0.34], { at: [0, 0.0, 0.42 * k], rot: [-6, 0, 0], mat: 'white', cut: 0.16 });
        b.loft(PROFILE.plate, [[-0.34, 0.66 * k, 0.74 * k, 0, 0.0], [-0.64, 0.96 * k, 1.1 * k, 0, -0.04], [-1.2 * p.length, 0.9 * k, 1.02 * k, 0, -0.04], [-low + 0.2, 0.52 * k, 0.56 * k, 0, 0.02]], { mat: 'primary' });
        b.prism([[-0.3 * k, -0.42], [0.3 * k, -0.42], [0.36 * k, -0.9], [0.14 * k, -low + 0.36], [-0.14 * k, -low + 0.36], [-0.36 * k, -0.9]], 0.12, { at: [0, 0, 0.5 * k], rot: [5, 0, 0], mat: 'white', bevel: 0.04 });
        if (p.trim) line(b, [0.18 * k, -0.8], [0.08 * k, -low + 0.5], 0.56 * k, { mat: 'tertiary', w: 0.09 });
        // Calf plate that stands away from the leg.
        b.prism([[-0.4 * k, 0.1], [-0.2 * k, -0.3], [-0.3 * k, -1.5 * p.length], [-0.5 * k, -1.7 * p.length], [-0.86 * k * p.fin, -0.9], [-0.7 * k * p.fin, 0.0]], 0.3 * k, { axis: 'x', at: [0.3 * k, 0, 0], rot: [0, 8, 0], mat: 'white', bevel: 0.07 });
        vent(b, [0.4 * k, 0.44], { at: [0, -0.9, -0.6 * k], rot: [0, 180, 0], slats: 4, glow: 'heat' });
        ladder(b, low - 1.6, { at: [-0.1, -low + 0.4, -0.46 * k], rot: [0, 180, 0] });
      },
      foot: () => {
        b.sphere(0.27 * k, { mat: 'joint', panel: 0 });
        b.prism([[-0.54, -0.5], [0.94, -0.5], [1.04, -0.4], [0.44, -0.02], [-0.1, 0.16], [-0.56, -0.1]], 0.66 * k, { axis: 'x', mat: 'primary', bevel: 0.11 });
        b.prism([[0.4, -0.5], [1.14, -0.5], [1.16, -0.38], [0.76, -0.12], [0.4, -0.02]], 0.46 * k, { axis: 'x', mat: 'white', bevel: 0.08 });
        b.prism([[-0.4, -0.5], [-0.96, -0.5], [-0.8, -0.3], [-0.4, -0.12]], 0.4 * k, { axis: 'x', mat: 'secondary', bevel: 0.06 });
      },
    });
  },
});
