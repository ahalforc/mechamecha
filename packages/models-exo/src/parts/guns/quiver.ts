import { definePart, range, strip } from '#engine';
import { hover } from './_hover.ts';

export const quiverGun = definePart({
  id: 'gun.quiver', kind: 'gun', name: 'QUIVER', blurb: 'A box of very small missiles with very strong opinions.',
  tags: ['templar', 'gryphon', 'warden'], stats: { firepower: 34, power: -22, mass: 2 },
  params: { cols: range('Columns', 2, 4, 3, 1), rows: range('Rows', 1, 4, 3, 1), size: range('Size', 0.8, 1.4, 1), lid: range('Lid', 0, 110, 74, 1) },
  build(b, p) {
    const w = p.cols * 0.17 + 0.12, h = p.rows * 0.17 + 0.12;
    hover(b, { back: 0.54, r: 0.17, size: p.size }, () => {
      b.box([w, h, 0.9], { mat: 'primary', bevel: 0.05 });
      b.box([w + 0.05, h + 0.05, 0.16], { at: [0, 0, -0.16], mat: 'gold', bevel: 0.03 });
      b.box([w - 0.06, h - 0.06, 0.03], { at: [0, 0, 0.45], mat: 'dark', bevel: 0 });
      for (let i = 0; i < p.cols; i++) for (let j = 0; j < p.rows; j++) {
        const x = (i - (p.cols - 1) / 2) * 0.17, y = (j - (p.rows - 1) / 2) * 0.17;
        b.cyl(0.055, 0.12, { axis: 'z', at: [x, y, 0.46], mat: 'white', seg: 8 });
        b.cyl(0.05, 0.1, { r2: 0.005, axis: 'z', at: [x, y, 0.57], mat: 'hazard', seg: 8 });
        b.muzzle({ at: [x, y, 0.6], shot: 'missile', rate: 0.5, delay: ((i * p.rows + j) / (p.cols * p.rows)) * 1.6, size: 0.3 });
      }
      b.joint('lid', { at: [0, h / 2, 0.45], axis: 'x', min: -120, max: 5, rest: -p.lid * 0.4, deploy: -p.lid - 20, hidden: true }, () => b.box([w, h, 0.05], { at: [0, -h / 2, 0.02], mat: 'secondary', bevel: 0.02 }));
      b.mirror(() => { strip(b, [0.34, 0.026], { at: [w / 2 + 0.005, 0, 0.14], rot: [0, 90, 0] }); b.prism([[-0.4, 0], [0.0, 0.06], [-0.2, 0.3], [-0.5, 0.3]], 0.035, { axis: 'x', at: [w / 2, h * 0.3, -0.1], rot: [0, 0, -50], mat: 'white', bevel: 0.01 }); });
    });
  },
});
