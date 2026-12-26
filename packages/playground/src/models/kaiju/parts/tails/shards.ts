import { definePart, range, toggle } from '#engine';
import { horn, flesh, chain } from '../_shape.ts';

export const shardTail = definePart({
  id: 'tail.shards', kind: 'tail', name: 'BROKEN SENTENCE',
  blurb: 'The pieces do not touch. They have simply agreed to follow.',
  tags: ['umbral', 'sweep', 'barrage'],
  stats: { mass: 3, fury: 22, speed: 10, dread: 10 },
  params: { length: range('Length', 10, 26, 17, 0.5), shards: range('Shards', 5, 12, 9), size: range('Shard size', 0.6, 1.5, 1), light: toggle('Lit thread', true) },
  build(b, p) {
    const s = p.size;
    flesh(b, () => chain(b, {
      links: p.shards, length: p.length, r: [1.2 * s, 1.35 * s, 1.0 * s, 0.7 * s, 0.4 * s], lift: [-20, -10, 6, 24, 34], sway: 7,
      draw: (i, _t, r, l) => {
        b.blade([[0, -0.05, 0.05, 0.05], [l * 0.3, -r, r, r * 0.6], [l * 0.88, -0.05, 0.05, 0.04]], { at: [0, 0, -l * 0.08], rot: [-90, 0, i % 2 ? 40 : -40], mat: i % 2 ? 'primary' : 'white' });
        if (p.light) b.box([0.12, 0.12, l * 1.05], { at: [0, 0, -l * 0.5], mat: 'glow', bevel: 0 });
        b.mirror(() => horn(b, [[r * 0.3, 0, -l * 0.3, r * 0.2], [r * 1.5, 0.5, -l * 0.7, 0.02]], { mat: 'trim', seg: 5 }));
      },
      tip: (r) => { b.blade([[0, -r * 0.6, r * 0.6, 0.4], [1.2 * s, -r * 1.6, r * 1.6, 0.3], [4.6 * s, -0.03, 0.03, 0.03]], { rot: [-90, 0, 0], mat: 'steel' }); b.flare({ at: [0, 0, -3 * s], r: 1.6, color: 'energy' }); b.muzzle({ at: [0, 0.4, -4 * s], rot: [-30, 180, 0], shot: 'homing', rate: 0.9, size: 1.4 }); },
    }));
  },
});
