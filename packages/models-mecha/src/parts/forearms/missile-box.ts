import { bolts, definePart, range, toggle } from '#engine';
import { saddle } from './_saddle.ts';

export const missileBox = definePart({
  id: 'forearm.missile-box',
  kind: 'forearm',
  name: 'HORNET CRATE',
  blurb: 'Disposable launcher. The label says do not dispose.',
  tags: ['bastion', 'vulture', 'gun'],
  stats: { mass: 4, firepower: 22, armor: 4 },
  params: {
    rows: range('Rows', 1, 4, 3),
    cols: range('Columns', 1, 3, 2),
    length: range('Box length', 0.6, 1.6, 1),
    lift: range('Combat lift', 0, 45, 16, 1),
    blast: toggle('Blast shield', true),
  },
  build(b, p) {
    const cell = 0.24, h = p.rows * cell + 0.1, w = p.cols * cell + 0.1, L = p.length;
    saddle(b, () => {
      b.cyl(0.1, h * 0.7, { at: [0.13, 0, -0.34], mat: 'joint', seg: 8, panel: 0 });
      // Hinged at the elbow end: the mouth swings away from the arm.
      b.joint('boxLift', { at: [0.13, 0, -0.36], axis: 'y', min: -5, max: 60, rest: 0, deploy: p.lift, label: 'Box lift' }, () => {
        b.group({ at: [w / 2, 0, L / 2 - 0.1] }, () => {
          b.box([w, h, L], { mat: 'primary', bevel: 0.05 });
          b.box([w + 0.07, h + 0.07, 0.16], { at: [0, 0, L / 2 - 0.16], mat: 'hazard', bevel: 0.03, panel: 0 });
          b.box([w + 0.06, h * 0.5, L * 0.36], { at: [0, 0, -L * 0.2], mat: 'secondary', bevel: 0.04 });
          b.box([w * 0.92, h * 0.94, 0.05], { at: [0, 0, L / 2 + 0.005], mat: 'joint', bevel: 0.01, panel: 0 });
          b.decal('warning', [0.26, 0.26], { at: [w / 2 + 0.034, 0, -L * 0.2], rot: [0, 90, 0], mat: 'hazard' });
          bolts(b, [[L * 0.06, h * 0.34], [L * 0.06, -h * 0.34]], 0.04, { at: [w / 2, 0, 0], rot: [0, 90, 0], mat: 'steel' });
          for (let i = 0; i < p.rows; i++) for (let j = 0; j < p.cols; j++) {
            const x = (j - (p.cols - 1) / 2) * cell, y = (i - (p.rows - 1) / 2) * cell;
            b.cyl(0.1, 0.1, { axis: 'z', at: [x, y, L / 2 + 0.04], mat: 'white', bias: 0.5, seg: 8, panel: 0 });
            b.cyl(0.075, 0.18, { axis: 'z', at: [x, y, L / 2 + 0.17], r2: 0.01, mat: 'hazard', bias: 0.6, seg: 8, panel: 0 });
            b.muzzle({ at: [x, y, L / 2 + 0.25], rot: [0, 0, 0], shot: 'missile', rate: 0.8, delay: (i * p.cols + j) * 0.16, size: 0.9 });
          }
          if (p.blast) b.joint('lid', { at: [w / 2, 0, L / 2 + 0.05], axis: 'y', min: 0, max: 150, rest: 0, deploy: 118, label: 'Lid' }, () => {
            b.box([w + 0.04, h + 0.04, 0.07], { at: [-w / 2, 0, 0.28], mat: 'primary', bevel: 0.025, panel: 0 });
            b.box([0.07, h * 0.8, 0.3], { at: [0, 0, 0.13], mat: 'frame', bevel: 0.02, panel: 0 });
            b.box([w * 0.6, h * 0.56, 0.05], { at: [-w / 2, 0, 0.32], mat: 'secondary', bevel: 0.02, panel: 0 });
          });
        });
      });
    }, { len: 0.95 });
  },
});
