import { choice, definePart, range, toggle } from '#engine';
import { slash } from './_kit.ts';

export const longsword = definePart({
  id: 'weapon.longsword',
  kind: 'weapon',
  name: 'AZOTH',
  blurb: 'Conductive greatsword. The fuller carries reactor current.',
  tags: ['seraph', 'blade'],
  stats: { mass: 4, firepower: 34, power: -12 },
  params: {
    length: range('Blade length', 2, 7, 4.4),
    width: range('Blade width', 0.6, 2, 1),
    edge: choice('Edge', ['straight', 'cleaver', 'notched'], 'straight'),
    lit: toggle('Energised', true),
  },
  build(b, p) {
    const L = p.length, w = 0.2 * p.width;
    b.cyl(0.055, 1.0, { axis: 'z', at: [0, 0, -0.05], mat: 'dark', panel: 0, seg: 8 });
    b.row(5, [0, 0, 0.16], () => b.torus(0.06, 0.016, { axis: 'z', mat: 'gold', tube: 4, seg: 8, panel: 0 }));
    b.cyl(0.1, 0.16, { axis: 'z', at: [0, 0, -0.6], mat: 'gold', bevel: 0.03, seg: 8, panel: 0 });
    // Guard.
    b.prism([[-0.3 - w, 0.46], [0, 0.36], [0.24 + w, 0.4], [0.32 + w, 0.62], [0.1, 0.72], [-0.12, 0.72], [-0.42 - w, 0.7]], 0.16, { axis: 'x', rot: [90, 0, 0], at: [0, 0, 0], mat: 'secondary', bevel: 0.04, panel: 0 });
    b.group({ rot: [90, 0, 0] }, () => {
      const cut = p.edge === 'cleaver' ? 1.9 : 1;
      const st: [number, number, number, number][] = [[0.6, -w * 0.9, w * 0.9, 0.11], [0.9, -w, w, 0.12], [L * 0.6, -w * 0.92, w * cut * 0.9, 0.1], [L * 0.9 + 0.4, -w * 0.8, w * cut * 0.86, 0.07], [L + 0.6, -w * 0.6, -w * 0.5, 0.01]];
      b.group({ rot: [0, 90, 0] }, () => {
        b.blade(st, { mat: 'steel', panel: 0, flat: 0.3, bias: 0.4 });
        if (p.edge === 'notched') b.row(6, [0, L * 0.1, 0], () => b.blade([[-0.02, w * 0.7, w * 0.9, 0.05], [0.16, w * 0.8, w * 1.8, 0.03], [0.2, w * 0.8, w * 0.9, 0.01]], { at: [0, L * 0.55, 0], mat: 'steel', panel: 0 }));
        b.box([w * 0.34, L * 0.72, 0.135], { at: [0, 0.75 + L * 0.36, 0], taper: [0.6, 0.6], mat: p.lit ? 'glow' : 'frame', panel: 0, bevel: 0 });
      });
      if (p.lit) b.beam({ at: [0, 0.8, 0], rot: [-90, 0, 0], r: w * 0.5, len: L * 0.8, color: 'glow', deployed: true });
    });
    slash(b, L + 0.6, 'glow');
  },
});
