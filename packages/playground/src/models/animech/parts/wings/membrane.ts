import { definePart, nozzle, range, toggle, type V2 } from '#engine';
import { SHELL, cap, horn } from '../_shape.ts';
import { wing } from './_rig.ts';

export const membraneWing = definePart({
  id: 'wing.membrane', kind: 'wing', name: 'OPEN SKY',
  blurb: 'One finger, eleven metres long, with a sheet of woven alloy behind it.',
  tags: ['winged', 'saurian'],
  stats: { mass: 6, armor: 5, firepower: 10, mobility: 12, thrust: 26 },
  params: { span: range('Span', 0.75, 1.3, 1), chord: range('Chord', 0.7, 1.35, 1), scallop: range('Scallop', 0, 0.45, 0.2), jet: toggle('Wrist jet', true) },
  build(b, p) {
    const w = 4.3 * p.span, c = p.chord, tip = 7.4 * p.span, s = p.scallop;
    /** A sheet with a second, darker one along its rear edge. */
    const sheet = (pts: readonly V2[], hem: readonly V2[]) => { b.prism(pts, 0.1, { axis: 'y', mat: 'secondary', bevel: 0.03 }); b.prism(hem, 0.14, { axis: 'y', mat: 'tertiary', bevel: 0.03, panel: 0 }); };
    wing(b, {
      wrist: w,
      inner: () => {
        cap(b, 0.62, { at: [0.1, 0, 0], depth: 0.7 });
        b.group({ rot: [0, 0, 0] }, () => { horn(b, [[0, 0, 0, 0.5], [w * 0.45, 0.12, 0.42, 0.42], [w, 0, 0, 0.36]], { mat: 'primary', steps: 3, seg: 9 }); horn(b, [[0.2, -0.05, -0.55, 0.2], [w * 0.5, 0, -0.2, 0.18], [w * 0.95, 0, -0.35, 0.16]], { mat: 'frame', steps: 2, seg: 6 }); });
        sheet([[0.2, 0], [w * 0.5, 0.3], [w, 0], [w * 0.98, -3.2 * c], [w * 0.5, (-3.5 + 2 * s) * c], [0.1, -3.4 * c]], [[w * 0.98, -2.8 * c], [w * 0.98, -3.25 * c], [w * 0.5, (-3.55 + 2 * s) * c], [0.1, -3.45 * c], [0.1, -3.0 * c], [w * 0.5, (-3.1 + 2 * s) * c]]);
        for (const x of [0.34, 0.68]) b.box([0.12, 0.2, 3.0 * c], { at: [w * x, 0, -1.5 * c], mat: 'joint', bevel: 0.04, panel: 0 });
      },
      outer: () => {
        cap(b, 0.48, { rot: [0, 0, 90], depth: 0.62 });
        horn(b, [[0, 0, 0, 0.36], [tip * 0.4, 0.06, 0.1, 0.27], [tip * 0.75, 0.02, -0.7 * c, 0.17], [tip, 0, -2.0 * c, 0.03]], { mat: 'primary', steps: 3, seg: 8 });
        // Claws at the bend, which are what it lands on.
        for (const x of [-0.2, 0.16]) horn(b, [[x, 0, 0.3, 0.15], [x * 1.4, 0.05, 0.85, 0.12], [x * 1.6, -0.35, 1.25, 0.02]], { mat: 'white', steps: 2, seg: 6 });
        sheet([[0, 0], [tip * 0.4, 0.05], [tip * 0.75, -0.75 * c], [tip * 0.97, -1.95 * c], [tip * 0.62, (-2.7 + 2.2 * s) * c], [tip * 0.32, (-3.1 + 1.2 * s) * c], [0, -3.2 * c]], [[tip * 0.97, -1.95 * c], [tip * 0.62, (-2.75 + 2.2 * s) * c], [tip * 0.32, (-3.15 + 1.2 * s) * c], [0, -3.25 * c], [0, -2.8 * c], [tip * 0.32, (-2.7 + 1.2 * s) * c], [tip * 0.62, (-2.35 + 2.2 * s) * c]]);
        for (const [x, z] of [[0.3, -2.7], [0.58, -2.2]] as const) b.tube([[0.1, 0.02, -0.1], [tip * x, 0.02, (z + s) * c]], 0.07, { mat: 'joint', smooth: false, panel: 0 });
        if (p.jet) { b.loft(SHELL, [[0.8, 0.3, 0.3, 0.2, -0.42], [0.1, 0.62, 0.62, 0.2, -0.46], [-1.0, 0.5, 0.5, 0.2, -0.46]], { axis: 'z', mat: 'primary' }); nozzle(b, 0.24, 0.5, { at: [0.2, -0.46, -0.95], flame: 2.6 }); }
        b.muzzle({ at: [0.6, 0, 0], rot: [0, 90, 0], shot: 'slash', style: 'wing', len: 5.6, rate: 0.6, size: 2.2, color: 'glow' });
      },
    });
  },
});
