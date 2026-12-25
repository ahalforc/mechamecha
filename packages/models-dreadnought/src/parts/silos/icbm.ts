import { definePart, range } from '#engine';

export const icbm = definePart({
  id: 'silo.icbm',
  kind: 'silo',
  name: 'FOUR HORSEMEN',
  blurb: 'Four hatches, four warheads, one key each for people who do not like each other.',
  tags: ['leviathan', 'naval', 'industrial'],
  stats: { mass: 30, firepower: 70 },
  params: { rows: range('Rows', 1, 3, 2), bore: range('Bore', 0.7, 1.3, 1), rise: range('Combat rise', 0.1, 1.2, 0.42) },
  build(b, p) {
    const r = 0.36 * p.bore, s = r * 2.3, l = p.rows * s;
    b.box([s * 2 + 0.14, 0.2, l + 0.14], { at: [0, 0.04, 0], mat: 'secondary', bevel: 0.05, panel: 1.2 });
    b.box([0.1, 0.12, l], { at: [0, 0.15, 0], mat: 'joint', bevel: 0.02, panel: 0 });
    b.box([s * 1.9, p.rise + 0.06, l * 0.96], { at: [0, -p.rise / 2, 0], mat: 'frame', bevel: 0.05, panel: 1.2 });
    b.mirror((side) => b.row(p.rows, [0, 0, s], (i) => {
      const x = s / 2;
      b.pipe(r * 1.08, r * 0.84, 0.16, { at: [x, 0.17, 0], mat: 'frame', seg: 14, panel: 0 });
      b.radial(4, () => b.box([0.07, 0.05, 0.1], { at: [0, 0.25, r * 0.97], mat: 'hazard', bevel: 0, panel: 0 }), { start: 45 });
      b.cyl(r * 0.86, 0.02, { at: [x, 0.15, 0], mat: 'dark', seg: 12, panel: 0 });
      // The bird rides up as the hatch clears.
      b.joint(`bird${side}${i}`, { at: [x, 0.12, 0], slide: 'y', min: 0, max: 1.5, deploy: p.rise, hidden: true }, () => {
        b.lathe([[r * 0.58, -p.rise - 0.1], [r * 0.58, -0.06], [r * 0.46, 0.0], [r * 0.3, 0.05], [0.01, 0.1]], { seg: 10, mat: 'white', crease: 50, panel: 0 });
        b.torus(r * 0.59, 0, { at: [0, -0.16, 0], seg: 10, band: [0.02, 0.07], mat: 'hazard', panel: 0 });
        b.muzzle({ at: [0, 0.1, 0], rot: [-82, 0, 0], shot: 'missile', rate: 0.24, delay: 0.3 + b.rng() * 2.6, size: 2.4, color: 'heat' });
      });
      b.joint(`hatch${side}${i}`, { at: [x + r * 1.0, 0.27, 0], axis: 'z', min: -125, max: 0, deploy: -108, hidden: true }, () => {
        b.lathe([[r * 0.98, -0.02], [r * 0.98, 0.05], [r * 0.7, 0.1], [0.01, 0.12]], { at: [-r * 1.0, 0, 0], seg: 14, mat: 'primary', panel: 0 });
        b.box([r * 0.7, 0.05, 0.1], { at: [-r * 0.45, 0.1, 0], mat: 'joint', bevel: 0.01, panel: 0 });
        b.decal('warning', [r * 0.9, r * 0.9], { at: [-r * 1.1, 0.125, 0], rot: [-90, 0, 0], mat: 'hazard' });
      });
    }));
  },
});
