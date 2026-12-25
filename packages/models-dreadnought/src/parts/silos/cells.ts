import { definePart, range } from '#engine';

export const cells = definePart({
  id: 'silo.cells',
  kind: 'silo',
  name: 'VLS BLOCK',
  blurb: 'Flush missile cells. Hatches lift in combat mode.',
  tags: ['leviathan', 'naval'],
  stats: { mass: 14, firepower: 30 },
  params: { cols: range('Columns', 1, 4, 2), rows: range('Rows', 2, 8, 4) },
  build(b, p) {
    const s = 0.34, w = p.cols * s, l = p.rows * s;
    b.box([w + 0.16, 0.22, l + 0.16], { at: [0, 0.06, 0], mat: 'frame', bevel: 0.04 });
    for (let x = 0; x < p.cols; x++) for (let z = 0; z < p.rows; z++) {
      const px = (x - (p.cols - 1) / 2) * s, pz = (z - (p.rows - 1) / 2) * s;
      b.box([s * 0.74, 0.03, s * 0.74], { at: [px, 0.17, pz], mat: 'dark', bevel: 0, panel: 0 });
      b.cyl(s * 0.2, 0.1, { r2: 0.01, at: [px, 0.21, pz], mat: 'hazard', seg: 6, panel: 0 });
      b.joint(`hatch${x}_${z}`, { at: [px, 0.2, pz - s * 0.4], axis: 'x', min: -115, max: 0, deploy: -105, hidden: true }, () => b.box([s * 0.84, 0.05, s * 0.84], { at: [0, 0.02, s * 0.42], mat: 'primary', bevel: 0.015, panel: 0 }));
      b.muzzle({ at: [px, 0.3, pz], rot: [-72, 0, 0], shot: 'missile', rate: 0.32, delay: 0.1 + b.rng() * 2.4, size: 1, color: 'heat' });
    }
  },
});
