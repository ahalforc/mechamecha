import { definePart, range, toggle } from '#engine';
import { grip, slash } from './_kit.ts';

export const mace = definePart({
  id: 'melee.mace', kind: 'melee', name: 'SECOND OPINION', blurb: 'Eight flanges and a repulsor. For when the first opinion was a sword.',
  tags: ['templar', 'archon', 'blunt'], stats: { mass: 3, firepower: 42, mobility: -2 },
  params: { haft: range('Haft', 1.6, 4, 2.7), head: range('Head', 0.7, 1.6, 1), flanges: range('Flanges', 4, 10, 7, 1), lit: toggle('Repulsor', true) },
  build(b, p) {
    const H = p.haft, k = p.head;
    b.cyl(0.055, H + 0.7, { axis: 'z', at: [0, 0, H / 2 - 0.35], mat: 'steel', seg: 8, panel: 0 });
    grip(b, -0.6, 0.42, { band: 'gold', n: 7 });
    b.cyl(0.16, 0.06, { axis: 'z', at: [0, 0, 0.48], mat: 'gold', seg: 14, bevel: 0.02, panel: 0 });
    b.sphere(0.1, { at: [0, 0, -0.72], mat: 'gold', seg: 8, rows: 6, panel: 0 });
    b.sphere(0.2 * k, { at: [0, 0, H + 0.2 * k], squash: [1, 1, 1.5], mat: p.lit ? 'heat' : 'dark', seg: 12, rows: 7, panel: 0 });
    b.radial(p.flanges, () => b.prism([[H - 0.16 * k, 0.08 * k], [H + 0.0, 0.36 * k], [H + 0.22 * k, 0.5 * k], [H + 0.5 * k, 0.32 * k], [H + 0.62 * k, 0.08 * k]], 0.07, { axis: 'x', mat: 'primary', bevel: 0.025, panel: 0 }), { axis: 'z' });
    for (const z of [H - 0.18 * k, H + 0.62 * k]) b.cyl(0.13 * k, 0.1, { axis: 'z', at: [0, 0, z], mat: 'gold', seg: 12, bevel: 0.03, panel: 0 });
    b.cyl(0.1 * k, 0.3 * k, { r2: 0.005, axis: 'z', at: [0, 0, H + 0.8 * k], mat: 'gold', seg: 8, panel: 0 });
    if (p.lit) b.flare({ at: [0, 0, H + 0.2 * k], r: 0.5 * k, color: 'heat', deployed: true });
    slash(b, H + 0.9 * k, 'heat', 'great');
  },
});
