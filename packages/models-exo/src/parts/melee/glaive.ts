import { definePart, range, toggle } from '#engine';
import { type Cut, edge, grip, sample, slash } from './_kit.ts';

export const glaive = definePart({
  id: 'melee.glaive', kind: 'melee', name: 'PILGRIM STAFF', blurb: 'It is a walking stick until about halfway through the sentence.',
  tags: ['gryphon', 'archon', 'strix', 'blade'], stats: { mass: 2, firepower: 38, mobility: 2 },
  params: { haft: range('Haft', 2, 4.6, 3.3), blade: range('Blade', 0.8, 2.6, 1.7), wing: range('Side blades', 0, 1.5, 0.8), lit: toggle('Lit edge', true) },
  build(b, p) {
    const H = p.haft, B = p.blade, tail = H * 0.62;
    b.cyl(0.055, H + tail, { axis: 'z', at: [0, 0, (H - tail) / 2], mat: 'white', seg: 8, panel: 0 });
    grip(b, -0.44, 0.44, { band: 'gold' });
    for (const t of [0.34, 0.6, 0.84]) b.cyl(0.085, 0.09, { axis: 'z', at: [0, 0, H * t], mat: 'gold', seg: 10, bevel: 0.02, panel: 0 });
    b.cyl(0.09, 0.4, { r2: 0.01, axis: 'z', at: [0, 0, -tail - 0.16], rot: [0, 180, 0], mat: 'gold', seg: 8, panel: 0 });
    b.cyl(0.13, 0.26, { r2: 0.09, axis: 'z', at: [0, 0, H + 0.02], mat: 'gold', seg: 10, bevel: 0.03, panel: 0 });
    b.sphere(0.1, { at: [0, 0, H + 0.2], mat: 'energy', seg: 9, rows: 6, panel: 0 });
    const curve = (t: number) => 0.24 * B * t * t;
    const path = sample(8, (t): Cut => [H + 0.2 + B * t * 0.95, curve(t) - 0.02, (0.2 + 0.1 * Math.sin(t * 2.6)) * (1 - t * 0.3), 0.09 * (1 - t * 0.4), 0.09 - t * 0.03]);
    path.push([H + 0.2 + B, curve(1) + 0.03, 0.006, 0.02, 0.01]);
    edge(b, path, { mat: 'steel', bias: 0.3, ridge: 0.66, flat: 0.1, spine: 0.5 });
    if (p.lit) edge(b, sample(8, (t): Cut => { const f = 0.05 + t * 0.85, e = (0.2 + 0.1 * Math.sin(f * 2.6)) * (1 - f * 0.3); return [H + 0.2 + B * f * 0.95, curve(f) - 0.02, e + 0.008, -e + 0.045, 0.045]; }), { mat: 'glow', bias: -0.5, ridge: 0.9, spine: 1 });
    if (p.wing > 0.05) for (const s of [1, -1]) b.group({ scale: [1, s, 1] }, () => b.prism([[H - 0.05, 0.06], [H + 0.1, 0.3 * p.wing + 0.06], [H + 0.5 * p.wing, 0.42 * p.wing + 0.06], [H + 0.26, 0.16], [H + 0.2, 0.06]], 0.07, { axis: 'x', mat: 'gold', bevel: 0.02, panel: 0 }));
    slash(b, H + 0.2 + B, p.lit ? 'glow' : 'energy', 'spear');
  },
});
