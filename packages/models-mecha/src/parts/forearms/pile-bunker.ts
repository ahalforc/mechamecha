import { bolts, choice, definePart, range, vent } from '#engine';
import { saddle } from './_saddle.ts';

export const pileBunker = definePart({
  id: 'forearm.pile-bunker',
  kind: 'forearm',
  name: 'HEARTSTAKE',
  blurb: 'Six cartridges, one tungsten stake, zero range.',
  tags: ['bastion', 'oni', 'blunt'],
  stats: { mass: 7, firepower: 34, heat: 8, mobility: -3 },
  params: {
    stake: range('Stake length', 0.8, 2.8, 1.7),
    girth: range('Stake girth', 0.7, 1.6, 1),
    thrust: range('Stroke', 0.4, 2.2, 1.4),
    tip: choice('Tip', ['spike', 'chisel', 'crown'], 'spike'),
  },
  build(b, p) {
    const r = 0.13 * p.girth, x = 0.34;
    saddle(b, () => {
      // Breech and sleeve.
      b.prism([[-0.78, -0.26], [-0.86, 0.1], [-0.5, 0.36], [0.1, 0.32], [0.3, 0.12], [0.3, -0.24], [-0.1, -0.34]], 0.52, { axis: 'x', at: [x - 0.02, 0, 0], mat: 'primary', bevel: 0.08 });
      b.cyl(r + 0.13, 0.62, { axis: 'z', at: [x, 0, 0.46], mat: 'secondary', seg: 10, bevel: 0.04 });
      b.cyl(r + 0.17, 0.12, { axis: 'z', at: [x, 0, 0.72], mat: 'hazard', seg: 10, bevel: 0.03, panel: 0 });
      vent(b, [0.36, 0.22], { at: [x, 0.35, -0.2], rot: [-90, 0, 0], slats: 3, glow: 'heat' });
      bolts(b, [[0.1, 0.12], [0.1, -0.14], [0.56, 0.1]], 0.05, { at: [x + 0.25, 0, 0], rot: [0, 90, 0], mat: 'steel' });
      // Cartridge cylinder turns while firing.
      b.joint('chamber', { at: [x + 0.26, -0.02, -0.36], axis: 'z', fireSpin: 160, hidden: true }, () => {
        b.cyl(0.2, 0.34, { axis: 'z', mat: 'joint', seg: 12, bevel: 0.03, panel: 0 });
        b.radial(6, () => b.cyl(0.05, 0.42, { axis: 'z', at: [0, 0.13, 0], mat: 'gold', seg: 6, panel: 0 }), { axis: 'z' });
      });
      b.joint('stake', { at: [x, 0, 0.5], slide: 'z', min: -0.6, max: 2.4, rest: 0, deploy: -0.25, recoil: p.thrust, label: 'Stake' }, () => {
        const L = p.stake;
        // Long tail so the shaft still fills the sleeve at full stroke.
        b.cyl(r, L * 0.8 + 1.0, { axis: 'z', at: [0, 0, L * 0.4 - 0.5], mat: 'steel', seg: 8, panel: 0 });
        b.row(3, [0, 0, L * 0.2], () => b.cyl(r * 1.16, 0.07, { axis: 'z', at: [0, 0, L * 0.5], mat: 'joint', seg: 8, panel: 0 }));
        if (p.tip === 'spike') b.lathe([[r, L * 0.78], [r * 1.7, L * 0.84], [r * 1.3, L * 0.96], [0.01, L + 0.42]], { axis: 'z', seg: 6, mat: 'steel', bias: 0.5, panel: 0 });
        if (p.tip === 'chisel') b.prism([[L * 0.72, -r], [L * 0.8, -r * 1.9], [L + 0.3, -r * 1.5], [L + 0.12, r * 1.6], [L * 0.8, r * 1.5], [L * 0.72, r]], r * 1.7, { axis: 'x', mat: 'steel', bias: 0.5, bevel: 0.04, panel: 0 });
        if (p.tip === 'crown') {
          b.cyl(r * 1.8, 0.24, { axis: 'z', at: [0, 0, L * 0.86], mat: 'steel', seg: 8, bevel: 0.05, panel: 0 });
          b.radial(5, () => b.cyl(r * 0.6, 0.4, { axis: 'z', at: [0, r * 1.15, L * 0.86 + 0.28], r2: 0.01, mat: 'gold', seg: 5, panel: 0 }), { axis: 'z' });
        }
      });
      b.muzzle({ at: [x, 0, 0.7], shot: 'slash', len: 0.4 + p.stake, rate: 1.2, color: 'heat', style: 'fist' });
      b.muzzle({ at: [x, 0, 0.85 + p.stake], shot: 'pulse', rate: 1.2, size: 0.8, color: 'heat' });
    }, { len: 1.1, wide: 0.42 });
  },
});
