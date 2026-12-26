import { choice, definePart, range, toggle } from '#engine';
import { sweep } from '../torsos/_shapes.ts';
import { neck } from './_neck.ts';

export const ravagerHead = definePart({
  id: 'head.ravager',
  kind: 'head',
  name: 'CYCLOPS',
  blurb: 'One eye, no eyelid. The light leaves a line in the dark that is hard to forget.',
  tags: ['ravager'],
  stats: { mass: 2, sensors: 20, armor: 6, firepower: 4 },
  params: {
    size: range('Size', 0.8, 1.5, 1.1),
    snout: range('Snout', 0.5, 1.8, 1),
    horns: range('Horns', 0, 2, 0.8),
    eye: range('Eye', 0.6, 1.8, 1),
    jaw: choice('Jaw', ['mandibles', 'closed'], 'mandibles'),
    streak: toggle('Eye streak', true),
  },
  build(b, p) {
    neck(b, p.size, () => {
      const L = p.snout;
      // A flat wedge, wider than it is high.
      b.prism([[-0.4, 0.3], [-0.3, 0.56], [0.12, 0.6], [0.44 + 0.2 * L, 0.42], [0.56 + 0.26 * L, 0.26], [0.3, 0.12], [-0.24, 0.12]], 0.5, { axis: 'x', mat: 'frame', bevel: 0.08, panel: 0 });
      b.mirror((s) => {
        b.group({ at: [0.02, 0.5, 0.12], rot: [14, 0, -12] }, () => b.prism([[0, -0.4], [0.3, -0.46], [0.42, -0.1], [0.3, 0.2], [0.04, 0.42 + 0.3 * L]], 0.12, { axis: 'y', mat: 'primary', bevel: 0.035, panel: 0.6 }));
        b.prism([[-0.3, 0.44], [0.16, 0.42], [0.5 + 0.2 * L, 0.24], [0.2, 0.16], [-0.24, 0.22]], 0.09, { axis: 'x', at: [0.27, 0, 0], rot: [0, 12, 0], mat: 'primary', bevel: 0.03, panel: 0 });
        b.prism([[-0.2, 0.38], [0.14, 0.37], [0.3, 0.29], [-0.1, 0.29]], 0.12, { axis: 'x', at: [0.27, 0, 0], rot: [0, 12, 0], mat: 'tertiary', bevel: 0.015, panel: 0 });
        if (p.horns > 0.05) sweep(b, [[0.24, 0.52, -0.16, 0.08, 0.1], [0.36, 0.66, -0.3 - 0.2 * p.horns, 0.055, 0.08], [0.34, 0.74 + 0.3 * p.horns, -0.36 - 0.56 * p.horns, 0.006]], { mat: 'secondary', seg: 4, k: 1, up: [0, 1, 0] });
        if (p.jaw === 'mandibles') b.joint(`jaw${s}`, { at: [0.2, 0.2, 0.06], axis: 'y', min: -30, max: 40, rest: 2, deploy: 16, sway: [2, 0.7, 0.1], label: 'Jaw' }, () => {
          b.prism([[-0.06, 0.05], [0.26, 0.04], [0.56 + 0.2 * L, -0.06], [0.5 + 0.2 * L, -0.12], [0.1, -0.1]], 0.07, { axis: 'x', rot: [0, -8, 0], mat: 'steel', bevel: 0.02, panel: 0 });
        });
        else b.prism([[-0.1, 0.16], [0.4 + 0.2 * L, 0.2], [0.36, 0.06], [0.0, 0.02]], 0.1, { axis: 'x', at: [0.12, 0, 0], mat: 'steel', bevel: 0.03, panel: 0 });
      });
      // The eye sits in a slot across the whole front.
      b.box([0.44, 0.1, 0.14], { at: [0, 0.37, 0.4 + 0.18 * L], rot: [16, 0, 0], mat: 'dark', bevel: 0.03, panel: 0 });
      const z = 0.5 + 0.18 * L, r = 0.075 * p.eye;
      b.cyl(r * 1.5, 0.06, { axis: 'z', at: [0, 0.37, z - 0.04], mat: 'joint', seg: 14, bevel: 0.015, panel: 0 });
      b.sphere(r, { at: [0, 0.37, z], mat: 'glow', seg: 12, rows: 8, panel: 0 });
      b.flare({ at: [0, 0.37, z + 0.05], r: 0.4 * p.eye });
      if (p.streak) for (const s of [-1, 1]) b.beam({ at: [0, 0.37, z + 0.03], rot: [0, s * 90, 0], r: 0.018 * p.eye, len: 0.62 * p.eye, color: 'glow' });
    }, { r: 0.15 });
  },
});
