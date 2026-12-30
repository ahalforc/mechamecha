import { definePart, nozzle, range, toggle, vent } from '#engine';
import { ladder, line, slab } from '../_shapes.ts';

export const boostersBack = definePart({
  id: 'back.boosters',
  kind: 'back',
  name: 'LIFT ENGINES',
  blurb: 'From a cargo rocket. They burn for a minute and then there is nothing left to burn.',
  tags: ['bulwark', 'paladin'],
  stats: { mass: 14, thrust: 130, armor: 8 },
  params: { size: range('Size', 0.75, 1.4, 1), pods: range('Bells per side', 1, 3, 2, 1), splay: range('Splay', 0, 35, 14, 1), lines: toggle('Edge lines', true) },
  build(b, p) {
    const k = p.size;
    slab(b, [1.3, 1.5, 0.7], { at: [0, 0, -0.32], mat: 'secondary', cut: 0.1 });
    vent(b, [0.7, 0.5], { at: [0, 0.3, -0.68], rot: [0, 180, 0], slats: 5 });
    ladder(b, 1.3, { at: [0, -0.68, -0.69], rot: [0, 180, 0] });
    b.mirror(() => b.group({ at: [0.72, 0.1, -0.5], rot: [0, 0, p.splay], scale: k }, () => {
      slab(b, [0.8, 2.2, 0.9], { at: [0.16, 0.0, -0.1], mat: 'primary', cut: 0.14 });
      b.prism([[-0.4, 1.0], [0.3, 1.0], [0.2, 1.5], [-0.2, 1.7]], 0.5, { axis: 'x', at: [0.16, 0, -0.14], mat: 'primary', bevel: 0.08 });
      if (p.lines) b.group({ at: [0, 0, -0.56], rot: [0, 180, 0] }, () => { line(b, [-0.46, 0.8], [-0.46, -0.6], 0, {}); line(b, [0.14, 0.8], [0.14, -0.6], 0, {}); });
      for (let i = 0; i < p.pods; i++) nozzle(b, 0.3 - i * 0.03, 0.62, { at: [0.16 + (i === 2 ? 0.3 : 0), -1.0 + (i === 2 ? 0.2 : 0), 0.1 - (i % 2) * 0.46], rot: [-78 + i * 8, 0, 0], flame: 2.6, petals: 0 });
      b.decal('arrow', [0.4, 0.4], { at: [0.57, 0.3, -0.1], rot: [0, 90, 0], mat: 'white' });
    }));
  },
});
