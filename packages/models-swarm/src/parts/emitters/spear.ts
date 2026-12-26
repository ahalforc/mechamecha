import { definePart, range } from '#engine';
import { mount } from './_mount.ts';

export const spear = definePart({
  id: 'emitter.spear', kind: 'emitter', name: 'SPEARHEAD', blurb: 'Calls them into one long drill, and points.',
  tags: ['machine', 'insect', 'spear'], stats: { firepower: 60, mass: 6, power: -34 },
  params: { length: range('Length', 1.4, 4, 2.6, 0.1), rails: range('Rails', 2, 5, 3) },
  build(b, p) {
    const l = p.length;
    mount(b, 0.5);
    b.group({ at: [0, -0.7, 0] }, () => {
      b.box([0.6, 0.5, 1.1], { at: [0, 0, -0.1], mat: 'primary', bevel: 0.12 });
      b.radial(p.rails, () => { b.prism([[0.2, -0.05], [l * 0.7, 0], [l, 0.16], [l * 0.4, 0.3], [0.2, 0.26]], 0.1, { axis: 'x', at: [0, 0.18, 0], mat: 'white', bevel: 0.03 }); b.box([0.04, 0.05, l * 0.6], { at: [0, 0.18, l * 0.46], mat: 'glow', bevel: 0, panel: 0 }); }, { axis: 'z' });
      b.cyl(0.13, l * 0.5, { r2: 0.02, axis: 'z', at: [0, 0, l * 0.5], seg: 8, mat: 'energy', panel: 0 });
      b.halo({ at: [0, 0, l * 0.9], r: 0.5, dashes: 6, speed: 0.8 });
    });
  },
});
