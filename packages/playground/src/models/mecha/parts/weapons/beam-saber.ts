import { PROFILE, choice, definePart, range, toggle } from '#engine';
import { slash } from './_kit.ts';

export const beamSaber = definePart({
  id: 'weapon.beam-saber',
  kind: 'weapon',
  name: 'LUMEN',
  blurb: 'Weighs nothing past the hilt. Ignites when the unit goes hot.',
  tags: ['seraph', 'beam', 'blade'],
  stats: { mass: 1, firepower: 36, power: -22, heat: 10, mobility: 4 },
  params: {
    length: range('Beam length', 1.5, 7, 4.4),
    girth: range('Beam width', 0.5, 1.6, 1),
    style: choice('Emitter', ['single', 'crossguard', 'forked', 'staff'], 'crossguard'),
    petals: range('Petals', 3, 6, 4),
    lit: toggle('Always lit', false),
  },
  build(b, p) {
    const r = 0.075 * p.girth, deployed = !p.lit;
    // Hilt: long ceramic body with dark waist where the fist closes.
    b.cyl(0.07, 0.66, { axis: 'z', mat: 'dark', seg: 8, panel: 0 });
    b.row(4, [0, 0, 0.15], () => b.torus(0.085, 0.022, { axis: 'z', mat: 'joint', tube: 4, seg: 8, panel: 0 }));
    b.loft(PROFILE.oct, [[0.3, 0.2, 0.22], [0.42, 0.34, 0.36], [0.72, 0.3, 0.32], [0.84, 0.2, 0.2]], { axis: 'z', mat: 'white', panel: 0 });
    b.cyl(0.13, 0.2, { axis: 'z', at: [0, 0, 0.86], mat: 'frame', seg: 10, panel: 0 });
    b.box([0.1, 0.12, 0.3], { at: [0, 0.19, 0.55], mat: 'secondary', bevel: 0.03, panel: 0 });
    b.box([0.05, 0.05, 0.2], { at: [0, 0.255, 0.55], mat: 'glow', bevel: 0, panel: 0 });
    b.loft(PROFILE.oct, [[-0.98, 0.1, 0.12], [-0.86, 0.24, 0.28], [-0.5, 0.2, 0.24], [-0.36, 0.26, 0.28], [-0.3, 0.16, 0.16]], { axis: 'z', mat: 'white', panel: 0 });
    b.torus(0.14, 0.035, { axis: 'z', at: [0, 0, -0.68], mat: 'gold', tube: 5, seg: 12, panel: 0 });
    b.cyl(0.075, 0.08, { axis: 'z', at: [0, 0, 0.98], mat: 'energy', seg: 8, panel: 0 });
    // Emitter petals open around the root of the beam.
    b.radial(p.petals, (i) => {
      b.joint(`petal${i}`, { at: [0, 0.12, 0.78], axis: 'x', min: -40, max: 10, rest: 3, deploy: -20, hidden: true }, () => {
        b.prism([[-0.12, -0.02], [0.02, 0.1], [0.34, 0.09], [0.66, -0.02], [0.3, -0.03]], 0.17, { axis: 'x', mat: i % 2 ? 'secondary' : 'primary', bevel: 0.03, panel: 0 });
        b.prism([[0.06, 0.08], [0.32, 0.08], [0.46, 0.05], [0.32, 0.12], [0.08, 0.13]], 0.05, { axis: 'x', mat: 'gold', bevel: 0.005, panel: 0 });
      });
    }, { axis: 'z', start: 45 });

    if (p.style === 'forked') {
      for (const s of [1, -1]) b.beam({ at: [0, 0.09 * s, 1.0], rot: [-3 * s, 0, 0], r: r * 0.75, len: p.length, deployed });
      b.arc([0, 0.12, 1.5], [0, -0.12, 1.5], { amp: 0.1 });
    } else b.beam({ at: [0, 0, 1.0], r, len: p.length, deployed });
    if (p.style === 'staff') b.beam({ at: [0, 0, -0.95], rot: [180, 0, 0], r: r * 0.9, len: p.length * 0.6, deployed });
    if (p.style === 'crossguard') {
      b.mirror(() => {
        b.group({ at: [0.14, 0, 0.5], rot: [0, 58, 0] }, () => {
          b.cyl(0.075, 0.3, { axis: 'z', at: [0, 0, 0.1], mat: 'secondary', seg: 8, bevel: 0.02, panel: 0 });
          b.beam({ at: [0, 0, 0.26], r: r * 0.6, len: 0.55 + r * 2, deployed });
        });
      });
    }
    slash(b, 1 + p.length);
  },
});
