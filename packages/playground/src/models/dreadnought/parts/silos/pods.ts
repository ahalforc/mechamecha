import { definePart, range, vent } from '#engine';

export const dropPods = definePart({
  id: 'silo.pods',
  kind: 'silo',
  name: 'DROP POD DECK',
  blurb: 'Each pod seats ten marines and one very optimistic pilot.',
  tags: ['industrial', 'leviathan'],
  stats: { mass: 20, crew: 120, defense: 6 },
  params: { cols: range('Columns', 2, 3, 2), rows: range('Rows', 2, 5, 3), rise: range('Combat rise', 0, 0.8, 0.36) },
  build(b, p) {
    const s = 0.5, w = p.cols * s, l = p.rows * s, r = 0.18;
    b.box([w + 0.18, 0.16, l + 0.18], { at: [0, 0.02, 0], mat: 'frame', bevel: 0.04, panel: 1.2 });
    // Lift well under the deck, deep enough for the rods that raise the pods.
    b.box([w * 0.94, 0.14 + p.rise * 1.3, l * 0.94], { at: [0, -0.05 - p.rise * 0.65, 0], mat: 'secondary', bevel: 0.05, panel: 1.2 });
    for (let i = 0; i < p.cols; i++) for (let j = 0; j < p.rows; j++) {
      const x = (i - (p.cols - 1) / 2) * s, z = (j - (p.rows - 1) / 2) * s;
      b.pipe(r * 1.36, r * 1.12, 0.1, { at: [x, 0.13, z], mat: 'secondary', seg: 10, panel: 0 });
      b.cyl(r * 1.14, 0.02, { at: [x, 0.105, z], mat: 'dark', seg: 8, panel: 0 });
      b.cyl(r * 0.5, 0.02, { at: [x, 0.115, z], mat: 'heat', seg: 6, panel: 0 });
      b.joint(`pod${i}_${j}`, { at: [x, 0.1, z], slide: 'y', min: 0, max: 1, deploy: p.rise * (0.7 + b.rng() * 0.6), hidden: true }, () => {
        b.lathe([[r * 0.7, -0.14], [r, -0.04], [r * 1.04, 0.06], [r * 0.8, 0.18], [r * 0.42, 0.26], [0.01, 0.28]], { seg: 10, mat: (i + j) % 2 ? 'white' : 'tertiary', crease: 40, panel: 0 });
        if (p.rise > 0.05) b.cyl(r * 0.34, p.rise * 1.3, { at: [0, -0.1 - p.rise * 0.65, 0], mat: 'steel', seg: 6, panel: 0 });
        b.torus(r * 1.04, 0, { at: [0, 0.05, 0], seg: 10, band: [0.02, 0.05], mat: 'hazard', panel: 0 });
        b.radial(4, () => b.box([0.04, 0.24, 0.05], { at: [0, 0.03, r * 1.04], rot: [-16, 0, 0], mat: 'joint', bevel: 0, panel: 0 }), { start: 45 });
        b.box([0.07, 0.035, 0.03], { at: [0, 0.19, r * 0.72], rot: [-50, 0, 0], mat: 'light', bevel: 0, panel: 0 });
      });
    }
    b.row(p.rows - 1, [0, 0, s], () => vent(b, [w * 0.3, 0.12], { at: [0, 0.11, 0], rot: [-90, 0, 0], slats: 2 }));
    b.mirror(() => b.row(3, [0, 0, l / 3], () => b.box([0.05, 0.05, 0.05], { at: [w / 2 + 0.05, 0.12, 0], mat: 'light', bevel: 0, panel: 0 })));
  },
});
