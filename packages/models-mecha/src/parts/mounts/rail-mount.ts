import { bolts, definePart, hose, hub, range, toggle } from '#engine';
import { edge } from '../weapons/_kit.ts';
import { swivel } from './_turret.ts';

export const railMount = definePart({
  id: 'mount.railgun',
  kind: 'mount',
  name: 'TUNING FORK',
  blurb: 'Shoulder railgun: two bare rails and a flywheel. Hums a flat E before every shot.',
  tags: ['vulture', 'seraph', 'gun'],
  stats: { mass: 6, firepower: 42, power: -28 },
  params: {
    length: range('Rail length', 1.2, 4, 2.4),
    gap: range('Rail spacing', 0.1, 0.45, 0.2),
    height: range('Rail height', 0.6, 1.8, 1),
    clamps: range('Clamps', 1, 5, 3),
    flywheel: toggle('Flywheel', true),
  },
  build(b, p) {
    const L = p.length, g = p.gap, h = 0.17 * p.height;
    swivel(b, 0.3, () => {
      b.box([0.3, 0.3, 0.34], { at: [0, 0.06, 0], mat: 'joint', bevel: 0.05, panel: 0 });
      b.joint('elevation', { at: [0, 0.26, 0], axis: 'x', min: -80, max: 20, rest: -34, deploy: 0, aim: 'pitch', label: 'Elevation' }, () => {
        hub(b, 0.17, 0.5, { cap: 'gold' });
        b.prism([[-0.7, -0.14], [-0.6, 0.2], [0.1, 0.26], [0.42, 0.1], [0.42, -0.16], [-0.2, -0.24]], 0.42, { axis: 'x', mat: 'tertiary', bevel: 0.06 });
        b.box([0.3, 0.14, 0.5], { at: [0, 0.27, -0.24], mat: 'secondary', bevel: 0.04 });
        if (p.flywheel) b.group({ at: [0, 0.02, -0.62] }, () => {
          b.torus(0.32, 0.075, { axis: 'x', mat: 'hazard', seg: 16, tube: 5, panel: 0 });
          b.joint('flywheel', { axis: 'x', spin: 160, fireSpin: 900, hidden: true }, () => {
            b.radial(3, () => b.box([0.08, 0.6, 0.09], { mat: 'steel', bevel: 0.02, panel: 0 }), { axis: 'x', arc: 120 });
            b.cyl(0.1, 0.3, { axis: 'x', mat: 'gold', seg: 8, bevel: 0.02, panel: 0 });
          });
        });
        b.joint('recoil', { slide: 'z', min: -0.8, max: 0.1, rest: 0, recoil: -0.5, hidden: true }, () => {
          b.cyl(0.025, L * 0.8, { axis: 'z', at: [0, 0, 0.4 + L * 0.42], mat: 'glow', bias: -0.8, seg: 5, panel: 0 });
          b.mirror((s) => {
            b.joint(`rail${s}`, { slide: 'x', min: 0, max: 0.5, rest: 0.05, deploy: g, label: `Rail ${s}` }, () => {
              // Tall blade-like rails with an upswept toe.
              edge(b, [[0.2, 0, h * 0.7, h * 0.7, 0.1], [0.5, 0, h * 1.1, h * 1.1, 0.11], [L * 0.8, 0, h, h * 0.9, 0.09], [L + 0.1, h * 0.1, h * 0.8, h * 0.9, 0.08], [L + 0.55, h * 0.9, 0.01, 0.02, 0.02]], { mat: 'steel', flat: 0.7, spine: 0.8, bias: 0.3 });
              b.prism([[0.24, -h * 0.5], [0.3, h * 1.25], [L * 0.4, h * 1.1], [L * 0.5, -h * 0.4]], 0.09, { axis: 'x', at: [0.07, 0, 0], mat: 'primary', bevel: 0.025 });
              for (let i = 0; i < p.clamps; i++) {
                const z = 0.5 + ((L - 0.6) * (i + 0.5)) / p.clamps;
                b.box([0.14, h * 2.5, 0.12], { at: [0.03, 0, z], mat: i % 2 ? 'hazard' : 'gold', bevel: 0.03, panel: 0 });
              }
              bolts(b, [[-0.42, 0], [-0.62, 0]], 0.04, { at: [0.12, 0, 0], rot: [0, 90, 0], mat: 'gold' });
            });
          });
          b.arc([0, h * 0.6, 0.6], [0, h * 0.4, L], { amp: 0.14 });
          b.muzzle({ at: [0, 0, L + 0.4], shot: 'beam', rate: 0.6, size: 0.6, color: 'glow' });
        });
        hose(b, [0.2, 0.1, -0.5], [0.24, -0.06, 0.3], [0.22, -0.1, 0], 0.035, 'hazard');
      });
    }, { r: 0.24, foot: 'frame', ring: 'hazard' });
  },
});
