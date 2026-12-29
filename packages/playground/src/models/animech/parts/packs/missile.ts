import { definePart, range, toggle } from '#engine';
import { SHELL } from '../_shape.ts';

export const missilePack = definePart({
  id: 'pack.missile', kind: 'pack', name: 'GROUP MAIL',
  blurb: 'Everybody gets one. Nobody can unsubscribe.',
  tags: ['swift', 'saurian', 'canine', 'hulk'],
  stats: { mass: 8, armor: 5, firepower: 40 },
  params: { cols: range('Columns', 2, 4, 3), rows: range('Rows', 1, 3, 2), tilt: range('Tilt', 8, 55, 26, 1), hood: toggle('Hood', true) },
  build(b, p) {
    const u = 0.52, w = p.cols * u + 0.24, h = p.rows * u + 0.24;
    b.loft(SHELL, [[-1.1, 1.3, 0.5, 0, 0.15], [0.9, 1.5, 0.6, 0, 0.2]], { axis: 'z', mat: 'joint' });
    b.mirror((s) => b.joint(`rack${s}`, { at: [0.35, 0.5, -0.5], axis: 'x', min: -70, max: 10, rest: -6, deploy: -p.tilt, label: `Rack ${s === 'L' ? 'left' : 'right'}` }, () => b.group({ at: [w / 2 + 0.05, h / 2, 0], rot: [0, 4, 0] }, () => {
      b.box([w, h, 2.2], { at: [0, 0, 0.1], mat: 'primary', bevel: 0.12 });
      b.box([w * 1.06, h * 1.08, 0.5], { at: [0, 0, 0.75], mat: 'secondary', bevel: 0.08 });
      if (p.hood) b.prism([[-0.8, h * 0.5], [0.4, h * 0.5 + 0.3], [1.5, h * 0.5 + 0.22], [1.2, h * 0.5]], w * 0.9, { axis: 'x', mat: 'tertiary', bevel: 0.06 });
      for (let i = 0; i < p.cols; i++) for (let j = 0; j < p.rows; j++) {
        const x = (i - (p.cols - 1) / 2) * u, y = (j - (p.rows - 1) / 2) * u;
        b.pipe(0.22, 0.17, 0.2, { axis: 'z', at: [x, y, 1.24], seg: 10, mat: 'dark', panel: 0 }); b.cyl(0.15, 0.34, { r2: 0.03, axis: 'z', at: [x, y, 1.28], seg: 8, mat: 'heat', panel: 0 });
      }
      b.muzzle({ at: [0, 0, 1.5], shot: 'missile', rate: p.cols, delay: s === 'L' ? 0 : 0.1, size: 0.75 + p.rows * 0.12 });
    })));
  },
});
