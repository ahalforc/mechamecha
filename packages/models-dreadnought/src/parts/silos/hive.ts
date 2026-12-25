import { definePart, ngon, range } from '#engine';

export const hive = definePart({
  id: 'silo.hive',
  kind: 'silo',
  name: 'DRONE HIVE',
  blurb: 'Hexagonal cells, each with something folded up and asleep inside.',
  tags: ['alien'],
  stats: { mass: 12, firepower: 36, defense: 10 },
  params: { rings: range('Length', 2, 6, 4), cell: range('Cell size', 0.7, 1.4, 1), swell: range('Mound', 0, 0.3, 0.14), brood: range('Brood', 0.2, 1, 0.7) },
  build(b, p) {
    const r = 0.21 * p.cell, dx = r * 1.72, dz = r * 1.5, rows = p.rings * 2 + 1, half = ((rows - 1) / 2) * dz;
    // Soft mound under the comb.
    b.sphere(1, { squash: [dx * 1.95, 0.14 + p.swell * 1.1, half + r * 1.7], at: [0, -0.02, 0], mat: 'secondary', seg: 16, rows: 8, panel: 0.6 });
    for (let j = 0; j < rows; j++) {
      const cols = j % 2 ? 2 : 3, z = j * dz - half;
      for (let i = 0; i < cols; i++) {
        const x = (i - (cols - 1) / 2) * dx, d = Math.min(1, (x / (dx * 1.9)) ** 2 + (z / (half + r)) ** 2);
        const y = 0.12 + p.swell * Math.sqrt(1 - d * 0.9);
        const open = b.rng() < p.brood;
        b.pipe(r * 0.98, r * 0.74, 0.16, { at: [x, y, z], seg: 6, mat: open ? 'primary' : 'secondary', panel: 0 });
        if (!open) { b.loft(ngon(6, 0.5), [[y - 0.02, r * 1.6, r * 1.6, x, z], [y + 0.07, r * 1.2, r * 1.2, x, z], [y + 0.1, r * 0.3, r * 0.3, x, z]], { mat: 'white', panel: 0, bias: -0.8 }); continue; }
        b.cyl(r * 0.76, 0.02, { at: [x, y + 0.01, z], seg: 6, mat: 'glow', panel: 0, bias: -0.5 });
        // Wasp drone: lifts out, levels off and hovers nose forward.
        b.joint(`drone${j}_${i}`, { at: [x, y, z], slide: 'y', min: -0.2, max: 1.4, rest: 0.08, deploy: 0.22 + b.rng() * 0.6, sway: [0.03, 0.4, b.rng()], hidden: true }, () => {
          const shot = b.rng() < 0.6;
          b.joint(`level${j}_${i}`, { axis: 'x', min: -90, max: 20, rest: -84, deploy: -8 - b.rng() * 16, sway: [4, 0.3, b.rng()], hidden: true }, () => {
            b.loft(ngon(4, 0), [[-r * 0.7, r * 0.2, r * 0.2], [-r * 0.1, r * 0.72, r * 0.6], [r * 0.3, r * 0.5, r * 0.5], [r * 0.9, 0.01, 0.01]], { axis: 'z', mat: 'white', panel: 0, crease: 0 });
            b.mirror(() => b.prism([[0.02, r * 0.4], [r * 0.7, -r * 0.4], [r * 0.52, -r * 0.55], [0.02, -r * 0.2]], 0.025, { axis: 'y', mat: 'hazard', bevel: 0, panel: 0 }));
            b.box([r * 0.24, r * 0.2, 0.03], { at: [0, 0, -r * 0.72], mat: 'glow', bevel: 0, panel: 0 });
          });
          if (shot) b.muzzle({ at: [0, r * 0.5, r * 0.9], rot: [-46, 0, 0], shot: 'missile', rate: 0.4, delay: b.rng() * 2.2, size: 0.7, color: 'glow' });
        });
      }
    }
  },
});
