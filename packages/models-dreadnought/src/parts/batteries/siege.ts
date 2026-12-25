import { definePart, greeble, hub, piston, range, toggle, windows } from '#engine';
import { trunnion, turntable } from './_mount.ts';

export const siege = definePart({
  id: 'battery.siege',
  kind: 'battery',
  name: 'OLD JUDGEMENT',
  blurb: 'One barrel, one city block. The crew sleeps inside the breech.',
  tags: ['naval', 'leviathan', 'industrial'],
  stats: { mass: 44, firepower: 80, crew: 40, power: -4 },
  params: {
    length: range('Barrel length', 1.8, 6, 3.6),
    calibre: range('Calibre', 0.7, 1.5, 1),
    baffles: range('Brake baffles', 0, 5, 3),
    weight: range('Counterweight', 0.5, 1.6, 1),
    shells: toggle('Ready shells', true),
  },
  build(b, p) {
    const L = p.length, r = 0.21 * p.calibre;
    turntable(b, 0.95, () => {
      // Gantry carriage with stepped cheeks.
      b.box([1.3, 0.2, 2.3], { at: [0, 0.38, -0.25], mat: 'secondary', bevel: 0.05, panel: 1 });
      b.mirror(() => {
        b.prism([[-1.3, 0.42], [0.86, 0.42], [0.78, 0.6], [0.34, 0.72], [0.22, 1.24], [-0.2, 1.3], [-0.42, 0.86], [-1.3, 0.74]], 0.2, { axis: 'x', at: [0.36 + r * 0.6, 0, 0], mat: 'primary', bevel: 0.06, panel: 1.2 });
        windows(b, [0.6, 0.1], 5, 1, { at: [0.47 + r * 0.6, 0.62, -0.75], rot: [0, 90, 0], lit: 0.9 });
        b.box([0.3, 0.05, 2.1], { at: [0.58 + r * 0.6, 0.5, -0.25], mat: 'joint', bevel: 0.01, panel: 0 });
        b.row(6, [0, 0, 0.38], () => b.box([0.03, 0.18, 0.03], { at: [0.7 + r * 0.6, 0.6, -0.25], mat: 'steel', bevel: 0, panel: 0 }));
      });
      greeble(b, [0.5, 0.66], { at: [0, 0.48, -0.95], rot: [-90, 0, 0], unit: 0.16, height: 0.2, density: 0.9, lights: 0.15 });
      if (p.shells) b.row(4, [0.21, 0, 0], () => { b.cyl(0.085, 0.42, { at: [0, 0.68, -1.3], mat: 'gold', seg: 8, panel: 0 }); b.cyl(0.085, 0.2, { r2: 0.01, at: [0, 0.99, -1.3], mat: 'hazard', seg: 8, panel: 0 }); });
      trunnion(b, [0, 1.02, 0], { min: -62, max: 3, rest: -5, deploy: -13 }, () => {
        hub(b, 0.24, 0.9 + r * 1.2);
        b.mirror(() => piston(b, [0.2, r * 1.9, -0.55], [0.16, r * 1.45, L * 0.36], 0.075, { mat: 'white' }));
        b.box([r * 3.2, r * 3.4, 0.9], { at: [0, 0, -0.1], mat: 'secondary', bevel: 0.08, panel: 1 });
        b.joint('recoil', { slide: 'z', min: -1, max: 0, recoil: -0.85, hidden: true }, () => {
          // Breech and counterweight swing out behind the trunnions.
          b.box([r * 2.6, r * 2.8, 0.7], { at: [0, 0, -0.75], mat: 'frame', bevel: 0.07, panel: 0 });
          b.prism([[-r * 2.2 * p.weight, -r], [r * 2.2 * p.weight, -r], [r * 1.6 * p.weight, r * 2.2], [-r * 1.6 * p.weight, r * 2.2]], 0.34 * p.weight, { at: [0, -r * 0.4, -1.1], mat: 'joint', bevel: 0.06, panel: 0 });
          b.lathe([[r * 0.5, 0.2], [r * 1.55, 0.2], [r * 1.5, L * 0.3], [r * 1.18, L * 0.34], [r * 1.1, L * 0.62], [r * 0.9, L * 0.66], [r * 0.82, L * 0.86], [r * 0.5, L * 0.86]], { axis: 'z', closed: true, seg: 14, mat: 'steel', crease: 28, panel: 0.6 });
          for (const k of [0.34, 0.63]) b.torus(r * (k < 0.5 ? 1.42 : 1.12), 0, { axis: 'z', at: [0, 0, L * k], seg: 14, band: [r * 0.34, 0.12], mat: 'gold', panel: 0 });
          const n = p.baffles, len = L * 0.16;
          b.pipe(r * 0.96, r * 0.55, len, { axis: 'z', at: [0, 0, L * 0.92], mat: 'frame', seg: 12, panel: 0 });
          for (let i = 0; i < n; i++) b.prism([[-r * 2.3, -r * 0.7], [-r * 1.2, -r * 1.25], [r * 1.2, -r * 1.25], [r * 2.3, -r * 0.7], [r * 2.3, r * 0.7], [r * 1.2, r * 1.25], [-r * 1.2, r * 1.25], [-r * 2.3, r * 0.7]], (len / n) * 0.55, { at: [0, 0, L * 0.85 + (len * (i + 0.5)) / n], mat: i % 2 ? 'hazard' : 'joint', bevel: 0.02, panel: 0 });
          b.pipe(r * 1.02, r * 0.66, 0.16, { axis: 'z', at: [0, 0, L * 1.01 + 0.04], mat: 'steel', seg: 14, panel: 0 });
          b.cyl(r * 0.68, 0.02, { axis: 'z', at: [0, 0, L * 1.01 + 0.02], mat: 'dark', bias: -1, seg: 12, panel: 0 });
          b.muzzle({ at: [0, 0, L * 1.02 + 0.16], shot: 'shell', rate: 0.42, size: 5 * p.calibre, color: 'heat' });
        });
      });
    }, 16);
  },
});
