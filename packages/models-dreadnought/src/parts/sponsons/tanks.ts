import { definePart, greeble, hose, range, toggle } from '#engine';
import { truss } from '../hulls/_kit.ts';

export const tanks = definePart({
  id: 'sponson.tanks',
  kind: 'sponson',
  name: 'TANK FARM',
  blurb: 'Four hundred thousand litres of something with its own warning colour.',
  tags: ['industrial'],
  stats: { mass: 60, thrust: 20, armor: -15, cooling: 10 },
  params: { tanks: range('Tanks', 2, 8, 4), length: range('Tank length', 1.6, 7, 4), radius: range('Tank radius', 0.35, 1, 0.62), rows: range('Rows', 1, 2, 2), cage: toggle('Crash cage', true) },
  build(b, p) {
    const r = p.radius, L = p.length, cols = Math.max(1, Math.ceil(p.tanks / p.rows)), pitch = r * 2.12, x0 = 0.5 + r;
    const wide = x0 + (cols - 1) * pitch + r, h = p.rows * pitch, lip = ((p.rows - 1) / 2) * pitch + r;
    for (const z of [L * 0.3, -L * 0.3]) {
      truss(b, 0, wide, [0.42, 0.42], { at: [0, 0, z], rot: [0, 90, 0], r: 0.045 });
      for (const s of [1, -1]) b.box([wide, 0.12, 0.3], { at: [wide / 2, s * (lip + 0.04), z], mat: 'frame', bevel: 0.02, panel: 0 });
    }
    let n = 0;
    for (let j = 0; j < p.rows; j++) for (let i = 0; i < cols && n < p.tanks; i++, n++) {
      const x = x0 + i * pitch, y = (j - (p.rows - 1) / 2) * -pitch, mat = n % 4 === 1 ? 'hazard' : n % 3 === 2 ? 'primary' : 'white';
      b.group({ at: [x, y, 0] }, () => {
        b.lathe([[r * 0.2, -L / 2 - r * 0.5], [r * 0.72, -L / 2 - r * 0.28], [r, -L / 2 + r * 0.2], [r, L / 2 - r * 0.2], [r * 0.72, L / 2 + r * 0.28], [r * 0.2, L / 2 + r * 0.5]], { axis: 'z', seg: 14, mat, crease: 50, panel: 0.45 });
        for (const t of [-0.3, 0.3]) b.torus(r * 1.03, 0.055, { axis: 'z', at: [0, 0, L * t], seg: 16, tube: 4, mat: 'joint', panel: 0 });
        b.torus(r * 1.01, 0.04, { axis: 'z', at: [0, 0, L * 0.12], band: [0.03, 0.24], seg: 16, mat: mat === 'hazard' ? 'white' : 'hazard', panel: 0 });
        b.cyl(r * 0.26, 0.24, { axis: 'z', at: [0, 0, L / 2 + r * 0.56], seg: 8, mat: 'gold', panel: 0 });
        b.tube([[0, 0, -L / 2 - r * 0.5], [0, 0, -L / 2 - r * 0.9], [-x * 0.5, 0, -L / 2 - r * 0.7], [-x + 0.1, -y, -L * 0.36]], 0.07, { mat: 'joint', seg: 5, steps: 3, panel: 0 });
      });
    }
    greeble(b, [0.5, L * 0.6], { at: [0.2, h * 0.3, 0], rot: [-90, 0, 0], unit: 0.2, height: 0.3, density: 0.8 });
    greeble(b, [L * 0.7, h * 0.7], { at: [0.04, 0, 0], rot: [0, 90, 0], unit: 0.24, height: 0.3, density: 0.85 });
    if (p.cage) {
      for (const s of [1, 0, -1]) b.box([0.09, 0.09, L * 0.9], { at: [wide + 0.12, s * lip, 0], mat: 'joint', bevel: 0, panel: 0 });
      for (const z of [-0.42, 0, 0.42]) b.box([0.1, lip * 2 + 0.16, 0.1], { at: [wide + 0.12, 0, L * z], mat: 'hazard', bevel: 0, panel: 0 });
    }
    hose(b, [0.1, h * 0.4, L * 0.36], [wide * 0.8, h * 0.52, L * 0.42], [0, 0.4, 0.1], 0.06);
    b.flare({ at: [wide + 0.2, h * 0.5 + 0.1, L * 0.42], r: 0.3, color: 'hazard', blink: 0.8 });
    b.decal('warning', [0.7, 0.7], { at: [x0 + (cols - 1) * pitch + r + 0.02, (p.rows - 1) / 2 * pitch, -L * 0.1], rot: [0, 90, 0], mat: 'dark' });
  },
});
