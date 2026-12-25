import { definePart, greeble, hub, piston, range, vent } from '#engine';
import { trunnion, turntable } from './_mount.ts';

export const launcher = definePart({
  id: 'battery.launcher',
  kind: 'battery',
  name: 'CRATE LAUNCHER',
  blurb: 'Lies flat like cargo until the order comes, then sits up and opens every lid.',
  tags: ['industrial', 'naval'],
  stats: { mass: 17, firepower: 44 },
  params: {
    cols: range('Columns', 1, 3, 2),
    rows: range('Rows', 1, 4, 2),
    length: range('Box length', 1.1, 2.6, 1.7),
    raise: range('Combat elevation', 10, 65, 34, 1),
    spread: range('Box spacing', 0.2, 1, 0.4),
  },
  build(b, p) {
    const c = 0.27, L = p.length, bw = p.cols * c + 0.1, bh = p.rows * c + 0.1, x = bw / 2 + p.spread / 2;
    turntable(b, 0.74, () => {
      b.box([Math.max(0.7, p.spread + 0.5), 0.24, 1.3], { at: [0, 0.38, -0.2], mat: 'secondary', bevel: 0.05, panel: 1.2 });
      b.prism([[-0.75, 0.4], [0.05, 0.4], [-0.22, 0.98], [-0.6, 0.98]], Math.max(0.16, p.spread * 0.8), { axis: 'x', mat: 'primary', bevel: 0.05, panel: 1.2 });
      greeble(b, [0.44, 0.5], { at: [0, 0.5, 0.2], rot: [-90, 0, 0], unit: 0.15, height: 0.14, density: 0.9 });
      trunnion(b, [0, 0.84, -0.42], { min: -78, max: 4, rest: 0, deploy: -p.raise, label: 'Raise' }, () => {
        hub(b, 0.18, p.spread + 0.16);
        b.mirror((s) => {
          b.group({ at: [x, bh * 0.12, 0.05] }, () => {
            b.box([bw, bh, L], { at: [0, 0, L * 0.32], mat: 'primary', bevel: 0.04, panel: 1.2 });
            for (const k of [-0.1, 0.32, 0.74]) b.box([bw + 0.06, bh + 0.06, 0.08], { at: [0, 0, L * k], mat: 'frame', bevel: 0.02, panel: 0 });
            b.decal('warning', [0.3, 0.3], { at: [bw / 2 + 0.006, 0, L * 0.53], rot: [0, 90, 0], mat: 'hazard' });
            b.decal('stripes', [bw * 0.9, 0.14], { at: [0, bh / 2 + 0.006, L * 0.53], rot: [-90, 0, 0], mat: 'hazard' });
            b.box([bw * 0.94, bh * 0.94, 0.03], { at: [0, 0, L * 0.82], mat: 'dark', bevel: 0, panel: 0 });
            // Back-blast duct.
            b.box([bw * 0.8, bh * 0.8, 0.14], { at: [0, 0, -L * 0.18 - 0.05], mat: 'frame', bevel: 0.03, panel: 0 });
            vent(b, [bw * 0.6, bh * 0.6], { at: [0, 0, -L * 0.18 - 0.13], rot: [0, 180, 0], slats: 4, glow: 'heat' });
            for (let i = 0; i < p.cols; i++) for (let j = 0; j < p.rows; j++) {
              const px = (i - (p.cols - 1) / 2) * c, py = (j - (p.rows - 1) / 2) * c;
              b.pipe(c * 0.45, c * 0.36, 0.1, { axis: 'z', at: [px, py, L * 0.84], mat: 'joint', seg: 8, panel: 0 });
              b.cyl(c * 0.3, 0.16, { r2: 0.015, axis: 'z', at: [px, py, L * 0.84], mat: 'hazard', seg: 7, panel: 0 });
              b.muzzle({ at: [px, py, L * 0.84 + 0.22], shot: 'missile', rate: 0.42, delay: 0.25 + b.rng() * 1.9, size: 1.1, color: 'heat' });
            }
            b.joint(`lid${s}`, { at: [0, bh / 2, L * 0.84], axis: 'x', min: -130, max: 0, deploy: -112, hidden: true }, () => {
              b.cyl(0.045, bw * 0.9, { axis: 'x', at: [0, 0.01, 0], mat: 'steel', seg: 7, panel: 0 });
              for (const q of [-0.32, 0.32]) b.box([0.07, 0.07, 0.16], { at: [bw * q, 0, 0.07], mat: 'joint', bevel: 0, panel: 0 });
              b.box([bw + 0.04, bh + 0.02, 0.08], { at: [0, -bh / 2, 0.11], mat: 'white', bevel: 0.02, panel: 0, bias: -0.8 });
              for (const q of [-0.28, 0.28]) b.box([bw * 0.1, bh * 0.86, 0.05], { at: [bw * q, -bh / 2, 0.15], mat: 'frame', bevel: 0, panel: 0 });
              b.decal('stripes', [bw * 0.9, 0.13], { at: [0, -bh * 0.84, 0.18], mat: 'hazard' });
            });
          });
          piston(b, [p.spread * 0.3, -0.34, 0.28], [x * 0.7, -bh * 0.3, 0.55], 0.05);
        });
      });
    });
  },
});
