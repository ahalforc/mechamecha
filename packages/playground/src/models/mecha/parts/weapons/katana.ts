import { choice, definePart, range, toggle } from '#engine';
import { edge, sample, slash, type Cut } from './_kit.ts';

export const katana = definePart({
  id: 'weapon.katana',
  kind: 'weapon',
  name: 'KUMOKIRI',
  blurb: 'Folded monomolecular blade with a tempered line that still runs hot.',
  tags: ['oni', 'blade'],
  stats: { mass: 3, firepower: 32, mobility: 6 },
  params: {
    length: range('Blade length', 2.6, 7, 4.8),
    curve: range('Curve', 0, 1.6, 0.75),
    width: range('Blade width', 0.6, 1.8, 1),
    guard: choice('Guard', ['round', 'lobed', 'cross'], 'lobed'),
    temper: toggle('Hot temper line', true),
    tassel: toggle('Tassel', true),
  },
  build(b, p) {
    const L = p.length, w = p.width, z0 = 0.52;
    // Wrapped grip: pale ray skin showing through dark diamonds.
    b.loft([[-0.5, -0.35], [-0.25, -0.5], [0.25, -0.5], [0.5, -0.35], [0.5, 0.35], [0.25, 0.5], [-0.25, 0.5], [-0.5, 0.35]], [[-0.86, 0.14, 0.2, 0, -0.04], [-0.3, 0.12, 0.16, 0, -0.01], [0.42, 0.14, 0.19]], { axis: 'z', mat: 'white', panel: 0 });
    b.group({ at: [0, -0.01, -0.22] }, () => b.row(7, [0, 0, 0.17], (i) => b.box([0.17, 0.225, 0.075], { rot: [i % 2 ? 28 : -28, 0, 0], mat: 'secondary', bevel: 0.01, panel: 0 })));
    b.box([0.19, 0.25, 0.14], { at: [0, -0.04, -0.9], mat: 'gold', bevel: 0.04, panel: 0 });
    // Guard.
    if (p.guard === 'cross') {
      b.box([0.16, 0.95, 0.12], { at: [0, 0, 0.45], mat: 'gold', bevel: 0.04, panel: 0 });
      b.box([0.62, 0.16, 0.1], { at: [0, 0, 0.45], mat: 'gold', bevel: 0.03, panel: 0 });
    } else {
      if (p.guard === 'round') b.cyl(0.34, 0.09, { axis: 'z', at: [0, 0, 0.45], mat: 'gold', seg: 16, bevel: 0.025, panel: 0 });
      else b.radial(4, () => b.cyl(0.2, 0.1, { axis: 'z', at: [0.17, 0.17, 0.45], mat: 'gold', seg: 12, bevel: 0.025, panel: 0 }), { axis: 'z' });
      b.cyl(0.22, 0.13, { axis: 'z', at: [0, 0, 0.45], mat: 'dark', seg: 12, panel: 0 });
    }
    b.box([0.13, 0.27 * w, 0.2], { at: [0, -0.03, z0 + 0.06], mat: 'gold', bevel: 0.03, panel: 0 });
    // Blade: the spine side dips, so the cutting edge bows outward.
    const n = 9;
    const at = (t: number): readonly [number, number] => [z0 + L * t, p.curve * t * t];
    const path = sample(n, (t, i): Cut => {
      const [z, y] = at(t * 0.93), k = 1 - t * 0.22;
      return i === n ? [z, y, 0.17 * w * k, 0.12 * w * k, 0.085] : [z, y, 0.19 * w * k, 0.12 * w * k, 0.12 - t * 0.03];
    });
    const [tz, ty] = at(1);
    path.push([tz + 0.02, ty + 0.05 * w, 0.01, 0.045 * w, 0.02]);
    edge(b, path, { mat: 'steel', bias: 0.3, ridge: 0.72, flat: 0.12, spine: 0.6 });
    // Temper line along the edge, wavy like clay-hardened steel.
    const line = sample(22, (t, i): Cut => {
      const [z, y] = at(0.03 + t * 0.88), k = 1 - t * 0.2;
      return [z, y, 0.194 * w * k, (-0.085 + (i % 2 ? 0.03 : 0)) * w * k, 0.062 - t * 0.012];
    });
    edge(b, line, { mat: p.temper ? 'heat' : 'white', bias: p.temper ? -0.6 : 0.6, ridge: 0.9, flat: 0.1, spine: 1 });
    if (p.tassel) {
      b.joint('tassel', { at: [0, -0.1, -0.96], axis: 'x', min: -90, max: 90, rest: 16, sway: [12, 0.45, 0], hidden: true }, () => {
        b.cyl(0.03, 0.42, { at: [0, -0.21, 0], mat: 'hazard', seg: 5, panel: 0 });
        b.sphere(0.075, { at: [0, -0.42, 0], mat: 'gold', seg: 8, rows: 5, panel: 0 });
        b.joint('tassel2', { at: [0, -0.46, 0], axis: 'x', min: -90, max: 90, rest: -6, sway: [16, 0.45, 0.2], hidden: true }, () => {
          b.cyl(0.05, 0.5, { r2: 0.05, at: [0, -0.25, 0], mat: 'hazard', seg: 6, panel: 0 });
          b.cyl(0.1, 0.16, { r2: 0.05, at: [0, -0.5, 0], mat: 'hazard', seg: 6, panel: 0, bias: 0.6 });
        });
      });
    }
    slash(b, z0 + L, p.temper ? 'heat' : 'energy', 'katana');
  },
});
