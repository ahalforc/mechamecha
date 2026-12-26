import { bolts, definePart, greeble, hose, range, strip } from '#engine';
import { trunnion, turntable } from './_mount.ts';

export const rail = definePart({
  id: 'battery.rail',
  kind: 'battery',
  name: 'SPLIT RAIL',
  blurb: 'The rails part like a beak and the slug never touches either one.',
  tags: ['naval', 'industrial', 'leviathan'],
  stats: { mass: 26, firepower: 62, power: -30 },
  params: {
    length: range('Rail length', 1.6, 5.5, 3.4),
    girth: range('Rail girth', 0.7, 1.6, 1),
    gape: range('Combat gape', 2, 12, 6),
    yokes: range('Yokes', 1, 7, 4),
    banks: range('Capacitor banks', 1, 4, 3),
  },
  build(b, p) {
    const L = p.length, g = p.girth;
    turntable(b, 0.76, () => {
      b.prism([[-1.05, 0.3], [0.7, 0.3], [0.78, 0.42], [0.3, 0.56], [-1.05, 0.62]], 1.24, { axis: 'x', mat: 'primary', bevel: 0.07, panel: 1.2 });
      // Capacitor banks saddle the breech.
      b.mirror(() => {
        b.row(p.banks, [0, 0.17, -0.1], (i) => {
          b.cyl(0.13, 0.95, { axis: 'z', at: [0.5, 0.78, -0.42], mat: i % 2 ? 'steel' : 'white', seg: 9, bevel: 0.04, panel: 0 });
          b.torus(0.135, 0.025, { axis: 'z', at: [0.5, 0.78, -0.18], seg: 10, tube: 4, mat: 'gold', panel: 0 });
          b.box([0.06, 0.06, 0.05], { at: [0.5, 0.78, 0.07], mat: 'glow', bevel: 0, panel: 0 });
        });
        b.prism([[-0.9, 0.5], [0.15, 0.5], [0.3, 0.62], [0.08, 1.1], [-0.2, 1.22], [-0.9, 1.1]], 0.1, { axis: 'x', at: [0.3, 0, 0], mat: 'secondary', bevel: 0.03, panel: 0 });
        hose(b, [0.44, 0.66, 0.1], [0.14, 0.74, 0.5], [0.14, 0.08, 0.06], 0.045);
        bolts(b, [[0, 0], [0.34, 0], [0.68, 0]], 0.035, { at: [0.63, 0.42, 0.2], rot: [0, 90, 0] });
      });
      greeble(b, [0.44, 0.5], { at: [0, 0.6, -0.76], rot: [-90, 0, 0], unit: 0.14, height: 0.2, density: 0.9 });
      trunnion(b, [0, 0.86, 0.02], { min: -60, max: 4, rest: -2, deploy: -7 }, () => {
        b.box([0.42, 0.44 * g, 0.9], { at: [0, 0, -0.1], mat: 'frame', bevel: 0.07, panel: 1.5 });
        b.cyl(0.2, 0.62, { axis: 'x', mat: 'joint', seg: 12, bevel: 0.03, panel: 0 });
        b.joint('recoil', { slide: 'z', min: -0.6, max: 0, recoil: -0.5, hidden: true }, () => {
          for (const s of [1, -1] as const) {
            b.joint(s > 0 ? 'railTop' : 'railLow', { at: [0, 0.09 * s, 0.3], axis: 'x', min: -14, max: 14, rest: 0, deploy: -s * p.gape, label: s > 0 ? 'Upper rail' : 'Lower rail' }, () => {
              const o = 0.02 * s, h = 0.24 * g * s;
              b.prism([[0, o], [L, o], [L + 0.1 * s + 0.06, h * 0.32], [L * 0.86, h * 0.72], [L * 0.3, h], [0, h]], 0.26 * g, { axis: 'x', mat: 'steel', bevel: 0.04, panel: 0.8 });
              b.prism([[0.05, h * 0.5], [L * 0.66, h * 0.5], [L * 0.6, h * 1.12], [0.1, h * 1.3]], 0.17 * g, { axis: 'x', mat: 'primary', bevel: 0.03, panel: 1 });
              strip(b, [0.1 * g, L * 0.92], { at: [0, 0.012 * s, L * 0.5], rot: [90, 0, 0] });
              for (let i = 0; i < p.yokes; i++) {
                const z = L * (0.16 + (0.74 * i) / Math.max(1, p.yokes - 1));
                b.box([0.44 * g, 0.12 * g, 0.13], { at: [0, h * 0.74, z], mat: 'frame', bevel: 0.025, panel: 0 });
                b.mirror(() => b.box([0.07 * g, 0.24 * g, 0.1], { at: [0.18 * g, h * 0.5, z], mat: 'gold', bevel: 0, panel: 0 }));
              }
            });
          }
          b.beam({ at: [0, 0, 0.4], r: 0.05 * g, len: L * 0.86, deployed: true });
          b.muzzle({ at: [0, 0, L + 0.35], shot: 'bolt', rate: 0.6, size: 3 * g });
        });
      });
    });
  },
});
