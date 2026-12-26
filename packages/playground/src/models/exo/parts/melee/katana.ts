import { definePart, range, toggle } from '#engine';
import { type Cut, edge, sample, slash } from './_kit.ts';

export const katana = definePart({
  id: 'melee.katana', kind: 'melee', name: 'LAST SNOW', blurb: 'Folded so many times that the smith lost count and started again.',
  tags: ['strix', 'moroi', 'blade'], stats: { mass: 1, firepower: 32, mobility: 6 },
  params: { length: range('Blade length', 2.4, 5.4, 3.9), curve: range('Curve', 0, 1.2, 0.6), width: range('Blade width', 0.6, 1.6, 1), temper: toggle('Hot edge', true) },
  build(b, p) {
    const L = p.length, w = p.width, z0 = 0.46;
    b.loft([[-0.5, -0.35], [-0.25, -0.5], [0.25, -0.5], [0.5, -0.35], [0.5, 0.35], [0.25, 0.5], [-0.25, 0.5], [-0.5, 0.35]], [[-0.78, 0.12, 0.17, 0, -0.03], [-0.2, 0.1, 0.14], [0.38, 0.12, 0.16]], { axis: 'z', mat: 'white', panel: 0 });
    b.group({ at: [0, -0.01, -0.2] }, () => b.row(7, [0, 0, 0.15], (i) => b.box([0.145, 0.19, 0.06], { rot: [i % 2 ? 28 : -28, 0, 0], mat: 'secondary', bevel: 0.01, panel: 0 })));
    b.box([0.16, 0.21, 0.1], { at: [0, -0.03, -0.8], mat: 'gold', bevel: 0.03, panel: 0 });
    b.cyl(0.27, 0.07, { axis: 'z', at: [0, 0, 0.41], mat: 'gold', seg: 6, bevel: 0.02, panel: 0 });
    b.cyl(0.18, 0.1, { axis: 'z', at: [0, 0, 0.41], mat: 'dark', seg: 12, panel: 0 });
    const at = (t: number): readonly [number, number] => [z0 + L * t, p.curve * t * t];
    const path = sample(9, (t): Cut => { const [z, y] = at(t * 0.94), k = 1 - t * 0.2; return [z, y, 0.15 * w * k, 0.09 * w * k, 0.1 - t * 0.03]; });
    path.push([at(1)[0], at(1)[1] + 0.04 * w, 0.008, 0.035 * w, 0.015]);
    edge(b, path, { mat: 'steel', bias: 0.3, ridge: 0.7, flat: 0.12, spine: 0.6 });
    edge(b, sample(18, (t, i): Cut => { const [z, y] = at(0.03 + t * 0.88), k = 1 - t * 0.2; return [z, y, 0.154 * w * k, (-0.075 + (i % 2 ? 0.022 : 0)) * w * k, 0.055]; }), { mat: p.temper ? 'glow' : 'white', bias: p.temper ? -0.5 : 0.6, ridge: 0.9, flat: 0.1, spine: 1 });
    slash(b, z0 + L, p.temper ? 'glow' : 'energy', 'katana');
  },
});
