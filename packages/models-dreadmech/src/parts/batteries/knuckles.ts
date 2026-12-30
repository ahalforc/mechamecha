import { definePart, range, toggle } from '#engine';
import { slab, slash } from '../_shapes.ts';

export const knuckles = definePart({
  id: 'battery.knuckles',
  kind: 'battery',
  name: 'BREAKWATER',
  blurb: 'Three spikes along the forearm that reach past the fist. For doors, mostly.',
  tags: ['titan', 'paladin', 'blunt'],
  stats: { mass: 8, armor: 8, firepower: 40 },
  params: { length: range('Reach', 1.4, 2.8, 2), spikes: range('Spikes', 1, 3, 3, 1), hot: toggle('Heated', false) },
  build(b, p) {
    b.group({ at: [0.14, 0, 0], rot: [90, 0, 0] }, () => {
      slab(b, [0.36, 1.0, 1.3], { at: [0, 0, 0.1], mat: 'primary', cut: 0.14 });
      for (let i = 0; i < p.spikes; i++) {
        const y = (i - (p.spikes - 1) / 2) * 0.34;
        b.prism([[-0.4, y - 0.12], [0.7, y - 0.13], [0.7 + p.length, y], [0.7, y + 0.13], [-0.4, y + 0.12]], 0.26, { axis: 'x', at: [0.12, 0, 0], mat: 'steel', bevel: 0.06, panel: 0 });
        if (p.hot) b.box([0.04, 0.05, p.length * 0.7], { at: [0.26, y, 0.6 + p.length * 0.4], mat: 'heat', bevel: 0, panel: 0 });
      }
      b.box([0.44, 1.1, 0.16], { at: [0.02, 0, 0.62], mat: 'secondary', bevel: 0.04, panel: 0 });
      slash(b, 0.7 + p.length, 'crush');
    });
  },
});
