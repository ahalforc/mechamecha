import { definePart, ngon, range } from '#engine';

export const hive = definePart({
  id: 'fab.hive', kind: 'fab', name: 'COMB', blurb: 'Every cell holds one that is almost finished.',
  tags: ['insect'], stats: { regrow: 26, mass: 9, power: -16 },
  params: { rows: range('Rows', 2, 5, 3), cell: range('Cell', 0.2, 0.45, 0.3) },
  build(b, p) {
    const c = p.cell, n = p.rows;
    b.box([0.4, n * c * 1.9, n * c * 2.1], { at: [0.1, 0, 0], mat: 'secondary', bevel: 0.14 });
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const y = (j - (n - 1) / 2) * c * 1.74, z = (i - (n - 1) / 2) * c * 2 + (j % 2 ? c * 0.5 : -c * 0.5);
      b.loft(ngon(6, 0), [[0.2, c * 1.9, c * 1.9], [0.62, c * 1.8, c * 1.8]], { axis: 'x', at: [0, y, z], mat: 'primary', crease: 0, panel: 0 });
      const ripe = b.rng() > 0.45;
      b.cyl(c * 0.68, 0.04, { axis: 'x', at: [0.63, y, z], seg: 6, mat: ripe ? 'glow' : 'dark', bias: ripe ? -0.6 : 0, panel: 0 });
      if (ripe) b.sphere(c * 0.3, { at: [0.62, y, z], squash: [0.6, 1, 1.5], seg: 7, rows: 5, mat: 'dark', panel: 0 });
    }
  },
});
