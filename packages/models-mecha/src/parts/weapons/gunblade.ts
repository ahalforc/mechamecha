import { barrel, definePart, range, strip, toggle } from '#engine';
import { edge, gunLoop, slash, type Cut } from './_kit.ts';

export const gunblade = definePart({
  id: 'weapon.gunblade',
  kind: 'weapon',
  name: 'LAST WORD',
  blurb: 'A pistol that lost an argument with a sword and got married to it.',
  tags: ['wraith', 'fenrir', 'blade', 'gun'],
  stats: { mass: 3, firepower: 34, mobility: 5, power: -4 },
  params: {
    blade: range('Blade length', 1.6, 4.6, 3),
    width: range('Blade width', 0.6, 1.5, 1),
    barrel: range('Barrel length', 0.6, 1.8, 1),
    drum: toggle('Cylinder', true),
    lit: toggle('Lit edge', true),
  },
  build(b, p) {
    const L = p.blade, w = p.width, z0 = 0.5, B = 1.2 * p.barrel;
    gunLoop(b, { drop: 0.3, z0: -0.34, z1: 0.3 });
    // Receiver above the fist line, barrel out of the top of it.
    b.prism([[0.3, -0.36], [0.3, 0.14], [0.52, 0.3], [1.3, 0.24], [1.46, 0.06], [1.3, -0.3]], 0.22, { axis: 'x', mat: 'primary', bevel: 0.05, panel: 0 });
    b.prism([[0.4, 0.2], [0.56, 0.34], [1.24, 0.29], [1.3, 0.2]], 0.14, { axis: 'x', mat: 'white', bevel: 0.025, panel: 0 });
    b.group({ at: [0, 0.15, 1.36] }, () => { barrel(b, 0.075, B, { mat: 'dark', rings: 2, seg: 10 }); });
    b.muzzle({ at: [0, 0.15, 1.44 + B], shot: 'bolt', rate: 4, size: 0.2, color: 'energy' });
    if (p.drum) b.joint('cylinder', { at: [0, -0.06, 0.86], axis: 'z', fireSpin: 420, hidden: true }, () => {
      b.cyl(0.17, 0.36, { axis: 'z', mat: 'steel', seg: 12, bevel: 0.03, panel: 0 });
      b.radial(6, () => b.cyl(0.042, 0.4, { axis: 'z', at: [0, 0.105, 0], mat: 'gold', seg: 6, panel: 0 }), { axis: 'z' });
    });
    // Blade under the barrel, the edge down and forward.
    const st: Cut[] = [[z0 + 0.5, -0.3, 0.05, 0.12, 0.1], [z0 + 0.8, -0.28, 0.24 * w, 0.16, 0.12], [z0 + 0.8 + (L - 0.8) * 0.6, -0.2, 0.25 * w, 0.15 * w, 0.11], [z0 + L - 0.34, -0.14, 0.18 * w, 0.12 * w, 0.08], [z0 + L, 0.0, 0.01, 0.02, 0.015]];
    edge(b, st, { mat: 'steel', bias: 0.4, ridge: 0.64, flat: 0.1, spine: 0.5 });
    if (p.lit) edge(b, st.slice(1, 4).map(([z, y, e, , t]): Cut => [z, y, e + 0.012, -e + 0.055, t * 0.5]), { mat: 'glow', bias: -0.6, ridge: 0.9, spine: 1 });
    b.mirror(() => strip(b, [0.5, 0.035], { at: [0.115, 0.02, 1.0], rot: [0, 90, 0] }));
    b.prism([[0.3, -0.34], [1.36, -0.24], [1.6, -0.36], [0.66, -0.52]], 0.16, { axis: 'x', mat: 'secondary', bevel: 0.03, panel: 0 });
    slash(b, z0 + L, p.lit ? 'glow' : 'energy', 'sword');
  },
});
