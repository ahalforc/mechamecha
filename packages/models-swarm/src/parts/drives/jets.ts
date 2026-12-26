import { definePart, range } from '#engine';

export const jets = definePart({
  id: 'drive.jets', kind: 'drive', name: 'SPIRACLES', blurb: 'It breathes in through the front and screams out of the back.',
  tags: ['insect'], stats: { thrust: 150, mass: 10, power: -24 },
  params: { pairs: range('Pairs', 1, 4, 2), length: range('Length', 0.8, 2.6, 1.6, 0.1), flare: range('Splay', 0, 50, 22) },
  build(b, p) {
    b.sphere(0.6, { squash: [1.2, 0.9, 1], seg: 14, rows: 8, mat: 'secondary' });
    b.mirror(() => {
      for (let i = 0; i < p.pairs; i++) b.group({ at: [0.3 + i * 0.12, 0.3 - i * 0.42, -0.2], rot: [i * 14 - 8, 180 - p.flare - i * 9, 0] }, () => {
        const l = p.length * (1 - i * 0.16);
        b.lathe([[0.2, 0], [0.32, l * 0.25], [0.25, l * 0.6], [0.36, l], [0.28, l], [0.16, l * 0.6]], { axis: 'z', seg: 12, mat: i % 2 ? 'tertiary' : 'primary', crease: 40, panel: 0 });
        for (const t of [0.3, 0.5, 0.7]) b.torus(0.3, 0.04, { axis: 'z', at: [0, 0, l * t], seg: 12, tube: 4, mat: 'gold', panel: 0 });
        b.cyl(0.2, 0.04, { axis: 'z', at: [0, 0, l * 0.86], seg: 10, mat: 'heat', panel: 0 });
        b.flame({ at: [0, 0, l * 0.9], rot: [0, 180, 0], r: 0.24, len: 2.8 });
      });
    });
  },
});
