import { definePart, range } from '#engine';

export const plates = definePart({
  id: 'halo.plates', kind: 'halo', name: 'PSALM PLATES', blurb: 'Eight tablets, one commandment: do not touch.',
  tags: ['relic'], stats: { armor: 26, guard: 14, mass: 14, power: -14 },
  params: { count: range('Plates', 4, 12, 8), radius: range('Radius', 2, 4.4, 3, 0.1), height: range('Height', 0.8, 2.6, 1.7) },
  build(b, p) {
    b.joint('circle', { axis: 'y', min: -180, max: 180, spin: 9, label: 'Circle' }, () => b.radial(p.count, (i) => b.joint(`plate${i}`, { at: [0, 0, p.radius], slide: 'y', min: -1, max: 1, rest: 0, sway: [0.2, 0.12, i / p.count], hidden: true }, () => {
      b.box([1.05, p.height, 0.14], { mat: i % 2 ? 'white' : 'primary', bevel: 0.05 });
      b.box([0.8, p.height * 0.86, 0.05], { at: [0, 0, 0.09], mat: 'secondary', bevel: 0.02 });
      for (let k = 0; k < 5; k++) b.box([0.56 - (k % 3) * 0.1, 0.05, 0.03], { at: [0, p.height * (0.3 - k * 0.15), 0.13], mat: k % 2 ? 'gold' : 'glow', bevel: 0, panel: 0 });
    })));
  },
});
