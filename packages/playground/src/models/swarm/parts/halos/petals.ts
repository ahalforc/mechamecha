import { definePart, range } from '#engine';

export const petals = definePart({
  id: 'halo.petals', kind: 'halo', name: 'PETALS', blurb: 'Closes at night and under fire.',
  tags: ['insect', 'machine'], stats: { armor: 34, mass: 16, guard: 4, power: -6 },
  params: { count: range('Petals', 4, 9, 6), length: range('Length', 1.4, 4, 2.6, 0.1), open: range('Bloom', 0, 80, 40) },
  build(b, p) {
    const l = p.length;
    b.torus(1.5, 0.12, { axis: 'z', at: [0, 0, -1.4], seg: 24, tube: 5, mat: 'joint', panel: 0 });
    b.joint('open', { slide: 'z', min: 0, max: 90, rest: p.open, label: 'Bloom' }, () => {});
    b.radial(p.count, (i) => b.group({ at: [0, 1.5, -1.4] }, () => b.joint(`petal${i}`, { axis: 'x', min: -90, max: 90, follow: ['open', -1], hidden: true }, () => {
      b.prism([[-0.34, 0], [-0.62, l * 0.4], [-0.4, l * 0.8], [0, l], [0.4, l * 0.8], [0.62, l * 0.4], [0.34, 0]], 0.14, { at: [0, 0, l * 0.0], rot: [70, 0, 0], mat: i % 2 ? 'primary' : 'tertiary', bevel: 0.05 });
      b.box([0.06, l * 0.7, 0.05], { at: [0, l * 0.16, l * 0.4], rot: [70, 0, 0], mat: 'glow', bevel: 0, panel: 0 });
    })), { axis: 'z' });
  },
});
