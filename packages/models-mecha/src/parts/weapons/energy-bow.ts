import { definePart, range, toggle } from '#engine';
import { edge, grip, type Cut } from './_kit.ts';

export const energyBow = definePart({
  id: 'weapon.energy-bow',
  kind: 'weapon',
  name: 'HELIACAL',
  blurb: 'Dawn-pattern bow. Limbs of light, string of light, arrow of the same.',
  tags: ['seraph', 'beam', 'gun'],
  stats: { mass: 3, firepower: 38, power: -20, mobility: 6 },
  params: {
    limb: range('Limb length', 0.8, 2.4, 1.4),
    beam: range('Beam reach', 0.4, 2.4, 1.5),
    recurve: range('Recurve', -10, 50, 26, 1),
    blades: toggle('Bladed riser', true),
    lit: toggle('Always lit', false),
  },
  build(b, p) {
    const deployed = !p.lit, L = p.limb, B = p.beam;
    grip(b, -0.3, 0.36, { band: 'white', n: 4 });
    b.sphere(0.1, { at: [0, 0, -0.34], mat: 'gold', seg: 8, rows: 5, panel: 0 });
    // Riser: swept ceramic yoke in front of the fist.
    for (const s of [1, -1] as const) b.group({ scale: [1, s, 1] }, () => {
      b.prism([[0.3, 0], [0.34, 0.2], [0.18, 0.52], [0.24, 0.86], [0.46, 0.8], [0.56, 0.42], [0.74, 0.16], [0.86, 0]], 0.24, { axis: 'x', mat: 'primary', bevel: 0.05, circuit: 0.8 });
      b.prism([[0.42, 0.04], [0.42, 0.34], [0.34, 0.68], [0.42, 0.68], [0.52, 0.36], [0.68, 0.06]], 0.32, { axis: 'x', mat: 'secondary', bevel: 0.03, panel: 0 });
      if (p.blades) edge(b, [[0.8, 0.02, 0.05, 0.05, 0.08], [0.86, 0.3, 0.16, 0.06, 0.09], [0.78, 0.7, 0.12, 0.08, 0.07], [0.6, 1.1, 0.01, 0.02, 0.02]], { mat: 'steel', ridge: 0.6, spine: 0.4 });

      b.joint(s > 0 ? 'limbUp' : 'limbDown', { at: [0, 0.78, 0.36], axis: 'x', min: -10, max: 80, rest: 58, deploy: 0, label: s > 0 ? 'Upper limb' : 'Lower limb' }, () => {
        b.cyl(0.13, 0.34, { axis: 'x', mat: 'gold', seg: 10, bevel: 0.03, panel: 0 });
        const cut = (t: number, w: number, k: number): Cut => [Math.sin(t * 2.4) * 0.2 * L, t * L, w * 1.2, w, k];
        edge(b, [cut(0, 0.1, 0.12), cut(0.16, 0.16, 0.16), cut(0.45, 0.13, 0.13), cut(0.8, 0.09, 0.1), cut(1, 0.06, 0.08)], { mat: 'white', ridge: 0.5, flat: 0.3, spine: 0.4 });
        edge(b, [cut(0.12, 0.06, 0.2), cut(0.45, 0.05, 0.18), cut(0.78, 0.03, 0.13)], { mat: 'glow', ridge: 0.5, flat: 0.6 });
        b.group({ at: [0, L, Math.sin(2.4) * 0.2 * L], rot: [-90 - p.recurve, 0, 0] }, () => {
          b.cyl(0.085, 0.22, { axis: 'z', mat: 'secondary', seg: 8, bevel: 0.02, panel: 0 });
          b.beam({ at: [0, 0, 0.12], r: 0.055, len: B, deployed });
        });
      });
      // String runs from the drawn nock to where the beam tip ends up.
      const a = (p.recurve * Math.PI) / 180;
      const ty = 0.78 + L + (0.12 + B) * Math.cos(a), tz = 0.36 + Math.sin(2.4) * 0.2 * L - (0.12 + B) * Math.sin(a), nz = Math.min(tz - 0.3, -0.75);
      b.beam({ at: [0, 0, nz], rot: [(-Math.atan2(ty, tz - nz) * 180) / Math.PI, 0, 0], r: 0.014, len: Math.hypot(ty, tz - nz), color: 'glow', deployed });
      if (s > 0) {
        b.joint('arrow', { slide: 'z', min: -1, max: 4, rest: 0, recoil: 2.4, hidden: true }, () => {
          b.beam({ at: [0, 0, nz], r: 0.04, len: 2.3 - nz, deployed });
          b.beam({ at: [0, 0, 0.75], r: 0.085, len: 1.4, deployed });
        });
      }
    });
    b.box([0.4, 0.2, 0.16], { at: [0, 0, 0.62], mat: 'white', bevel: 0.05, panel: 0 });
    b.muzzle({ at: [0, 0, 1.4], shot: 'bolt', rate: 1.2, size: 1.8 });
  },
});
