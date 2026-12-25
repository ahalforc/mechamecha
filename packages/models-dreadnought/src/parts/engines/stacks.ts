import { definePart, greeble, range, toggle, vent } from '#engine';
import { drive } from './_nozzle.ts';

export const stacks = definePart({
  id: 'engine.stacks',
  kind: 'engine',
  name: 'COALHEART',
  blurb: 'Burns anything. The black smoke is considered a feature.',
  tags: ['industrial', 'naval'],
  stats: { mass: 74, thrust: 270, heat: 60 },
  params: { cols: range('Stack columns', 1, 5, 3), rows: range('Stack rows', 1, 4, 2), rake: range('Rake', 10, 80, 52, 1), length: range('Stack length', 1.2, 5, 2.6), flaps: toggle('Rain caps', true) },
  build(b, p) {
    const D = 1.0 + p.rows * 0.8;
    // Boiler house: riveted, ribbed, ugly.
    b.box([3.5, 2.3, 0.7], { at: [0, 0, -0.2], mat: 'secondary', bevel: 0.14, panel: 0.8 });
    b.cyl(1.12, D, { axis: 'z', at: [0, -0.02, -0.4 - D / 2], seg: 18, bevel: 0.12, mat: 'primary', panel: 0.8 });
    b.mirror(() => {
      b.cyl(0.72, D * 0.92, { axis: 'z', at: [1.28, -0.32, -0.4 - D * 0.46], seg: 14, bevel: 0.1, mat: 'secondary', panel: 0.8 });
      drive(b, 0.66, 0.9, { at: [1.28, -0.32, -0.3 - D * 0.92], flame: 2.6 });
      for (let i = 0; i < 3; i++) b.torus(0.74, 0.06, { axis: 'z', at: [1.28, -0.32, -0.7 - i * D * 0.27], seg: 16, tube: 4, mat: 'joint', panel: 0 });
      vent(b, [D * 0.5, 0.3], { at: [2.01, -0.32, -0.4 - D * 0.46], rot: [0, 90, 0], glow: 'heat', slats: 3 });
      b.tube([[1.0, 0.7, -0.3], [1.9, 0.6, -0.8], [1.8, 0.1, -1.4]], 0.12, { mat: 'joint', seg: 6, panel: 0 });
    });
    for (let i = 0; i < 4; i++) b.torus(1.14, 0.07, { axis: 'z', at: [0, -0.02, -0.7 - (i * (D - 0.5)) / 3], seg: 20, tube: 4, mat: 'gold', panel: 0 });
    drive(b, 0.94, 1.2, { at: [0, -0.02, -0.3 - D], flame: 4.2, petals: 10, seg: 16 });
    greeble(b, [2.4, 0.5], { at: [0, 1.16, -0.22], rot: [-90, 0, 0], unit: 0.22, height: 0.3, density: 0.8 });
    // Smokestacks in echelon, the tallest at the back.
    for (let j = 0; j < p.rows; j++) for (let i = 0; i < p.cols; i++) {
      const x = (i - (p.cols - 1) / 2) * 0.82, len = p.length * (0.74 + (0.26 * (j + 1)) / p.rows) * (i % 2 ? 0.9 : 1), r = 0.27;
      b.group({ at: [x, 0.9 - Math.abs(x) * 0.42, -0.75 - j * 0.86], rot: [-p.rake, 0, 0] }, () => {
        b.cyl(r * 1.35, 0.5, { at: [0, 0.1, 0], seg: 10, bevel: 0.05, mat: 'frame', panel: 0 });
        b.pipe(r, r * 0.8, len, { at: [0, len / 2, 0], seg: 12, mat: 'joint', panel: 0 });
        b.pipe(r * 1.22, r * 1.0, len * 0.5, { at: [0, len * 0.55, 0], seg: 12, mat: 'steel', panel: 0 });
        for (let k = 0; k < 4; k++) b.box([r * 1.1, 0.07, 0.05], { at: [0, len * (0.38 + k * 0.1), r * 1.22], mat: 'dark', bevel: 0, panel: 0 });
        b.torus(r * 1.12, 0.05, { at: [0, len * 0.94, 0], seg: 12, tube: 4, mat: (i + j) % 2 ? 'hazard' : 'trim', panel: 0 });
        b.cyl(r * 0.8, 0.03, { at: [0, len * 0.88, 0], seg: 10, mat: 'heat', bias: -0.8, panel: 0 });
        b.flame({ at: [0, len * 0.92, 0], rot: [90, 0, 0], r: r * 0.62, len: 0.9 });
        if (p.flaps) b.joint(`cap${j}_${i}`, { at: [0, len, r * 1.05], axis: 'x', min: 0, max: 80, rest: 48, sway: [16, 1.1 + b.rand(0, 0.8), b.rng()], hidden: true }, () => b.cyl(r * 1.08, 0.04, { at: [0, 0.02, -r * 1.05], seg: 10, mat: 'frame', panel: 0 }));
      });
    }
  },
});
