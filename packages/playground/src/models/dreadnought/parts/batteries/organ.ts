import { definePart, range, toggle, windows } from '#engine';
import { trunnion, turntable } from './_mount.ts';

/** Pointed arch outline, base at y = 0. */
const arch = (w: number, h: number): [number, number][] => [[-w / 2, 0], [w / 2, 0], [w / 2, h * 0.55], [w * 0.28, h * 0.84], [0, h], [-w * 0.28, h * 0.84], [-w / 2, h * 0.55]];

export const organ = definePart({
  id: 'battery.organ',
  kind: 'battery',
  name: 'TE DEUM ORGAN',
  blurb: 'Fires in arpeggio. The gunners are ordained and quite deaf.',
  tags: ['cathedral'],
  stats: { mass: 22, firepower: 54, crew: 30, power: -10 },
  params: {
    pipes: range('Pipes', 5, 13, 9, 2),
    height: range('Tallest pipe', 1.2, 3.4, 2.2),
    crown: range('Crown', 0, 1, 0.55),
    ranks: range('Ranks', 1, 2, 2),
    pinnacles: toggle('Pinnacles', true),
  },
  build(b, p) {
    const n = p.pipes, r = 0.092, step = 0.2, w = n * step;
    turntable(b, 0.8, () => {
      // Console: a little chapel with lit lancets, facing aft of the pipes.
      b.box([w + 0.24, 0.26, 1.3], { at: [0, 0.4, -0.1], mat: 'secondary', bevel: 0.05, panel: 1.2 });
      b.box([w * 0.94, 0.3, 0.2], { at: [0, 0.44, 0.52], mat: 'primary', bevel: 0.04, panel: 0 });
      b.row(Math.round(n / 2) + 1, [0.36, 0, 0], () => b.prism(arch(0.17, 0.24), 0.04, { at: [0, 0.33, 0.62], mat: 'heat', bevel: 0, panel: 0 }));
      b.box([w * 0.98, 0.05, 0.26], { at: [0, 0.6, 0.53], mat: 'gold', bevel: 0.01, panel: 0 });
      b.prism([[-0.44, 0.5], [0.44, 0.5], [0.44, 0.92], [0, 1.5], [-0.44, 0.92]], 0.62, { at: [0, 0, -0.5], mat: 'primary', bevel: 0.05, panel: 1.2 });
      b.prism(arch(0.44, 0.66), 0.05, { at: [0, 0.56, -0.82], mat: 'heat', bevel: 0, panel: 0 });
      for (const [x, y] of [[-0.11, 0.3], [0.11, 0.3], [0, 0.3]] as const) b.box([0.035, 0.6, 0.05], { at: [x, 0.56 + y, -0.85], mat: 'dark', bevel: 0, panel: 0 });
      b.mirror(() => {
        const x = w / 2 + 0.05;
        // Flying buttress shoulders.
        b.prism([[-0.75, 0.4], [0.5, 0.4], [0.2, 0.78], [-0.05, 1.22], [-0.35, 1.22], [-0.6, 0.86]], 0.14, { axis: 'x', at: [x, 0, 0], mat: 'primary', bevel: 0.04, panel: 0 });
        windows(b, [0.5, 0.14], 4, 1, { at: [x + 0.075, 0.62, -0.18], rot: [0, 90, 0], lit: 1 });
        if (p.pinnacles) for (const z of [-0.2, -0.62]) {
          b.box([0.15, 0.24, 0.15], { at: [x, 1.28 - (z < -0.4 ? 0.3 : 0), z], mat: 'secondary', bevel: 0.02, panel: 0 });
          b.cyl(0.1, 0.46, { r2: 0.005, at: [x, 1.63 - (z < -0.4 ? 0.3 : 0), z], mat: 'gold', seg: 4, panel: 0 });
        }
      });
      trunnion(b, [0, 0.62, 0.1], { min: -80, max: -4, rest: -36, deploy: -24, label: 'Elevation' }, () => {
        b.cyl(0.18, w + 0.02, { axis: 'x', mat: 'gold', seg: 12, bevel: 0.03, panel: 0 });
        b.box([w, 0.34, 0.3], { at: [0, 0.06, 0.12], mat: 'secondary', bevel: 0.05, panel: 0 });
        for (let q = 0; q < p.ranks; q++) for (let i = 0; i < n; i++) {
          const k = Math.abs(i - (n - 1) / 2) / ((n - 1) / 2);
          // Classic organ front: tall in the middle, rising again at the towers.
          const wave = 1 - p.crown * (k < 0.75 ? k * 1.05 : 0.8 - (k - 0.75) * 1.5);
          const len = p.height * wave * (q ? 0.62 : 1), y = q ? -0.13 : 0.1, rr = r * (0.8 + 0.3 * wave) * (q ? 0.85 : 1);
          b.joint(`recoil${q}_${i}`, { at: [(i - (n - 1) / 2) * step, y, 0.2], slide: 'z', min: -0.3, max: 0, recoil: -0.12, hidden: true }, () => {
            b.lathe([[rr * 0.6, 0], [rr, 0.12], [rr, len * 0.94], [rr * 1.28, len * 0.95], [rr * 1.28, len], [rr * 0.62, len], [rr * 0.6, len * 0.8]], { axis: 'z', seg: 7, mat: q || i % 2 ? 'steel' : 'gold', panel: 0 });
            b.box([rr * 1.3, 0.05, 0.16], { at: [0, rr * 0.86, 0.32], mat: 'dark', bevel: 0, panel: 0 });
            b.cyl(rr * 0.6, 0.02, { axis: 'z', at: [0, 0, len * 0.9], mat: q ? 'dark' : 'heat', seg: 8, panel: 0 });
            if (!q) b.muzzle({ at: [0, 0, len], shot: 'shell', rate: 0.75, delay: i * 0.11, size: 1.1, color: 'energy' });
          });
        }
        b.prism([[-w / 2, 0], [w / 2, 0], [w / 2, 0.1], [0, 0.26], [-w / 2, 0.1]], 0.1, { at: [0, 0.2, p.height * 0.32], mat: 'gold', bevel: 0.02, panel: 0 });
      });
    });
  },
});
