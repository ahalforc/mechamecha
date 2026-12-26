import { definePart, range } from '#engine';
import { mount } from './_mount.ts';

export const gate = definePart({
  id: 'emitter.gate', kind: 'emitter', name: 'GATE', blurb: 'They hold hands in a circle. What comes through the middle is light.',
  tags: ['relic', 'insect', 'gate'], stats: { firepower: 70, mass: 7, power: -48 },
  params: { radius: range('Radius', 0.5, 1.6, 1), lobes: range('Lobes', 3, 9, 6) },
  build(b, p) {
    const r = p.radius;
    mount(b, 0.4);
    b.group({ at: [0, -0.5 - r, 0.3] }, () => {
      b.torus(r, 0.14, { axis: 'z', seg: 28, tube: 6, mat: 'gold', panel: 0 });
      b.torus(r * 0.84, 0.05, { axis: 'z', seg: 28, tube: 4, mat: 'glow', panel: 0 });
      b.joint('iris', { axis: 'z', min: -180, max: 180, spin: 30, label: 'Iris' }, () => b.radial(p.lobes, () => { b.box([0.3, 0.4, 0.3], { at: [0, r, 0], mat: 'primary', bevel: 0.08 }); b.cyl(0.07, 0.3, { axis: 'z', at: [0, r, 0.26], seg: 6, mat: 'energy', panel: 0 }); }, { axis: 'z' }));
      b.orb({ r: r * 0.44, color: 'energy', swirl: 2 });
      b.halo({ at: [0, 0, 0.3], r: r * 1.3, dashes: 9, speed: -0.5 });
    });
  },
});
