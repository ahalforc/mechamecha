import { choice, definePart, range, strip, toggle } from '#engine';
import { grip, slash } from './_kit.ts';

export const greatsword = definePart({
  id: 'melee.greatsword', kind: 'melee', name: 'DOORBREAKER', blurb: 'As tall as the person who swings it, and about as easy to argue with.',
  tags: ['warden', 'templar', 'blade'], stats: { mass: 3, firepower: 44, mobility: -4 },
  params: { length: range('Blade length', 3.2, 6.8, 5.1), width: range('Blade width', 0.6, 1.7, 1), edge: choice('Edge', ['plain', 'flame', 'split'], 'plain'), hot: toggle('Hot core', true) },
  build(b, p) {
    const L = p.length, w = 0.32 * p.width, z0 = 0.62;
    grip(b, -0.9, 0.56, { band: 'gold', n: 8, r: 0.07 });
    b.prism([[-0.92, 0.1], [-1.12, 0.14], [-1.24, 0], [-1.12, -0.14], [-0.92, -0.1]], 0.14, { axis: 'x', mat: 'gold', bevel: 0.04, panel: 0 });
    for (const s of [1, -1]) b.group({ scale: [1, s, 1] }, () => b.prism([[0.46, 0], [0.5, 0.62], [0.34, 0.98], [0.62, 0.8], [0.76, 0.4], [0.86, 0]], 0.16, { axis: 'x', mat: 'gold', bevel: 0.045, panel: 0 }));
    b.group({ rot: [90, 0, 0] }, () => b.group({ rot: [0, 90, 0] }, () => {
      const st: [number, number, number, number][] = [[z0, -w * 0.8, w * 0.8, 0.14], [z0 + 0.4, -w, w, 0.15]];
      if (p.edge === 'flame') for (let i = 1; i < 14; i++) { const s = (i % 2 ? 0.1 : -0.02) * p.width; st.push([z0 + 0.4 + ((L - 1.1) * i) / 14, -w * 0.94 - s, w * 0.94 + s, 0.13 - i * 0.003]); }
      st.push([z0 + L * 0.84, -w * 0.86, w * 0.86, 0.1], [z0 + L, -0.01, 0.01, 0.006]);
      if (p.edge === 'split') b.mirror(() => b.blade([[z0 + 0.1, w * 0.2, w, 0.13], [z0 + L * 0.8, w * 0.22, w * 0.9, 0.09], [z0 + L, w * 0.24, w * 0.26, 0.01]], { mat: 'steel', bias: 0.3, panel: 0 }));
      else b.blade(st, { mat: 'steel', bias: 0.2, flat: 0.44, panel: 0 });
      b.box([w * 0.5, L * 0.66, 0.165], { at: [0, z0 + 0.3 + L * 0.33, 0], taper: [0.6, 0.6], mat: 'secondary', bevel: 0.02, panel: 0 });
      if (p.hot) for (const z of [0.088, -0.088]) strip(b, [w * 0.14, L * 0.6], { at: [0, z0 + 0.34 + L * 0.31, z], mat: 'heat' });
    }));
    slash(b, z0 + L, p.hot ? 'heat' : 'energy', 'great');
  },
});
