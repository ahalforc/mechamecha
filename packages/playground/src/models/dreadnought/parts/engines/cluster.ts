import { definePart, greeble, range, squircle, strip } from '#engine';
import { drive } from './_nozzle.ts';

export const cluster = definePart({
  id: 'engine.cluster',
  kind: 'engine',
  name: 'NINE CHOIR',
  blurb: 'Nine small bells that can lose three and still make orbit.',
  tags: ['industrial', 'cathedral'],
  stats: { mass: 66, thrust: 290, power: -24 },
  params: { outer: range('Outer bells', 4, 12, 8), size: range('Bell size', 0.6, 1.5, 1), spread: range('Spread', 0.8, 1.6, 1.12), skirt: range('Skirt', 0.4, 2.6, 1.3), fins: range('Fins', 0, 8, 4) },
  build(b, p) {
    const R = 1.32 * p.spread, L = p.skirt, r = Math.min(0.5 * p.size, (Math.PI * R) / p.outer - 0.03), shell = R + r + 0.14;
    b.loft(squircle(3.6, 18), [[0.15, 3.3, 2.1], [-0.35, shell * 1.7, shell * 1.5]], { axis: 'z', mat: 'secondary', crease: 34, panel: 0.6 });
    b.pipe(shell, shell - 0.16, L, { axis: 'z', at: [0, 0, -0.3 - L / 2], seg: 24, mat: 'primary', panel: 0.7 });
    b.cyl(shell - 0.1, 0.1, { axis: 'z', at: [0, 0, -0.3 - L * 0.62], seg: 24, mat: 'dark', panel: 0 });
    for (const t of [0.12, 0.92]) b.torus(shell + 0.02, 0.07, { axis: 'z', at: [0, 0, -0.3 - L * t], seg: 28, tube: 5, mat: t > 0.5 ? 'hazard' : 'joint', panel: 0 });
    b.radial(12, (i) => { if (i % 3 === 0) return; b.box([0.34, 0.1, L * 0.52], { at: [0, shell + 0.03, -0.3 - L * 0.5], mat: 'frame', bevel: 0, panel: 0 }); }, { axis: 'z', start: 15 });
    b.radial(3, () => greeble(b, [0.9, L * 0.6], { at: [0, shell, -0.3 - L * 0.5], rot: [-90, 0, 0], unit: 0.2, height: 0.16, density: 0.8 }), { axis: 'z', start: 60 });
    const z = -0.3 - L * 0.66;
    b.radial(p.outer, () => { b.cyl(r * 0.62, 0.5, { axis: 'z', at: [0, R, z + 0.05], seg: 8, mat: 'steel', panel: 0 }); drive(b, r, 1.15 * p.size, { at: [0, R, z - 0.1], flame: 3.0 * p.size }); }, { axis: 'z' });
    const c = Math.min(0.62 * p.size, R - r - 0.04);
    if (c > 0.12) { b.cyl(c * 0.7, 0.6, { axis: 'z', at: [0, 0, z], seg: 10, mat: 'gold', panel: 0 }); drive(b, c, 1.45 * p.size, { at: [0, 0, z - 0.15], flame: 5.2 * p.size, petals: 8, seg: 14 }); }
    b.radial(p.fins, () => {
      b.prism([[-0.4, shell - 0.05], [-0.7, shell + 0.75], [-0.5 - L, shell + 0.95], [-0.45 - L, shell - 0.05]], 0.14, { axis: 'x', mat: 'primary', bevel: 0.04, panel: 0.8 });
      strip(b, [L * 0.4, 0.04], { at: [0, shell + 0.9, -0.55 - L * 0.55], rot: [-90, 90, 0], mat: 'hazard' });
    }, { axis: 'z', start: 45 });
  },
});
