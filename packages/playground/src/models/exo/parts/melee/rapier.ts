import { definePart, range, toggle } from '#engine';
import { sweep } from '../_shapes.ts';
import { grip, slash } from './_kit.ts';

export const rapier = definePart({
  id: 'melee.rapier', kind: 'melee', name: 'COURTESY', blurb: 'All point. It says good evening first.',
  tags: ['archon', 'strix', 'blade'], stats: { mass: 1, firepower: 30, mobility: 9 },
  params: { length: range('Blade length', 2.6, 5.4, 4.2), basket: range('Basket', 0, 7, 5, 1), lit: toggle('Energised', true) },
  build(b, p) {
    const L = p.length;
    grip(b, -0.36, 0.34, { band: 'gold', n: 5, r: 0.055 });
    b.sphere(0.1, { at: [0, 0, -0.44], mat: 'gold', seg: 8, rows: 6, panel: 0 });
    b.box([0.07, 0.96, 0.07], { at: [0, 0, 0.42], mat: 'gold', bevel: 0.03, panel: 0 });
    b.lathe([[0.04, 0.36], [0.16, 0.4], [0.27, 0.54], [0.24, 0.55], [0.14, 0.45], [0.04, 0.42]], { axis: 'z', seg: 18, mat: 'gold', panel: 0 });
    for (let i = 0; i < p.basket; i++) { const a = (-0.9 + (i / Math.max(1, p.basket - 1)) * 1.8) + Math.PI, x = Math.sin(a), y = Math.cos(a); sweep(b, [[x * 0.24, y * 0.24, 0.5, 0.02], [x * 0.38, y * 0.38, 0.2, 0.022], [x * 0.3, y * 0.3, -0.16, 0.02], [x * 0.06, y * 0.06, -0.4, 0.014]], { mat: 'gold', seg: 5, steps: 3 }); }
    b.group({ rot: [90, 0, 0] }, () => b.group({ rot: [0, 90, 0] }, () => b.blade([[0.44, -0.075, 0.075, 0.09], [L * 0.7, -0.05, 0.05, 0.06], [L + 0.44, 0, 0, 0.004]], { mat: 'steel', bias: 0.4, flat: 0.1, panel: 0 })));
    if (p.lit) { b.box([0.1, 0.03, L * 0.4], { at: [0, 0, 0.5 + L * 0.2], mat: 'glow', bevel: 0, panel: 0 }); b.beam({ at: [0, 0, 0.6], r: 0.04, len: L * 0.86, color: 'glow', deployed: true }); }
    slash(b, L + 0.44, p.lit ? 'glow' : 'energy', 'spear');
  },
});
