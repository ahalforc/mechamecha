import { definePart, range, toggle, vent } from '#engine';
import { elevate, turret } from '../_rig.ts';
import { line, slab } from '../_shapes.ts';

export const railTurret = definePart({
  id: 'turret.railgun',
  kind: 'turret',
  name: 'HORIZON',
  blurb: 'Two rails and a very large capacitor. The target is usually beyond the curve of the planet.',
  tags: ['bulwark', 'gun'],
  stats: { mass: 15, firepower: 64, mobility: -3, power: -60 },
  params: { length: range('Rails', 2, 4.6, 3.2), coils: range('Coils', 2, 7, 4, 1), rest: range('Resting elevation', 0, 60, 20, 1), lines: toggle('Edge lines', true) },
  build(b, p) {
    const L = p.length;
    turret(b, { r: 0.42 }, () => {
      b.mirror(() => b.prism([[-0.4, 0.04], [0.36, 0.04], [0.2, 0.5], [-0.1, 0.6]], 0.12, { axis: 'x', at: [0.36, 0, 0], mat: 'secondary', bevel: 0.04 }));
      elevate(b, [0, 0.46, 0], -p.rest, () => {
        slab(b, [0.56, 0.52, 1.5], { at: [0, 0, -0.3], mat: 'primary', cut: 0.1 });
        vent(b, [0.36, 0.3], { at: [0, 0, -1.06], rot: [0, 180, 0], slats: 4, glow: 'glow' });
        b.joint('recoil', { slide: 'z', min: -0.8, max: 0.1, rest: 0, recoil: -0.4, hidden: true }, () => {
          for (const s of [1, -1]) b.prism([[0.3, 0.05], [0.5, 0.2], [L * 0.8, 0.17], [L + 0.3, 0.08], [L + 0.3, 0.05]], 0.24, { axis: 'x', at: [0, 0.02 * s, 0], rot: [0, 0, s > 0 ? 0 : 180], mat: 'steel', bevel: 0.03, panel: 0.5 });
          b.box([0.08, 0.06, L], { at: [0, 0, 0.3 + L / 2], mat: 'energy', bevel: 0, panel: 0 });
          b.row(p.coils, [0, 0, (L * 0.8) / p.coils], () => b.box([0.36, 0.5, 0.14], { at: [0, 0, 0.36 + L * 0.44], mat: 'secondary', bevel: 0.04, panel: 0 }));
          b.muzzle({ at: [0, 0, L + 0.4], shot: 'beam', rate: 0.4, size: 3, color: 'energy' });
        });
        if (p.lines) b.mirror(() => b.group({ at: [0.285, 0, 0], rot: [0, 90, 0] }, () => line(b, [0.9, 0.12], [-0.3, 0.12], 0, {})));
      });
    });
  },
});
