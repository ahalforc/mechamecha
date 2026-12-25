import { choice, definePart, range, toggle } from '#engine';

export const shieldKnee = definePart({
  id: 'knee.shield',
  kind: 'knee',
  name: 'GENOUILLERE',
  blurb: 'Small shield, large opinion. Carries the unit crest.',
  tags: ['bastion', 'seraph', 'oni'],
  stats: { mass: 1.2, armor: 8 },
  params: {
    height: range('Height', 0.7, 1.6, 1.05),
    width: range('Width', 0.7, 1.5, 1),
    wings: toggle('Side guards', true),
    mark: choice('Mark', ['emblem', 'number', 'warning'], 'emblem'),
  },
  build(b, p) {
    const h = p.height, w = p.width;
    b.box([0.24, 0.24, 0.16], { at: [0, 0.02, 0.04], mat: 'joint', bevel: 0.03, panel: 0 });
    b.group({ at: [0, 0.06, 0.13], rot: [-10, 0, 0] }, () => {
      b.prism([[-0.26 * w, 0.4 * h], [0, 0.56 * h], [0.26 * w, 0.4 * h], [0.4 * w, 0.08 * h], [0.22 * w, -0.46 * h], [0, -0.72 * h], [-0.22 * w, -0.46 * h], [-0.4 * w, 0.08 * h]], 0.13, { mat: 'primary', bevel: 0.05 });
      b.prism([[-0.17 * w, 0.28 * h], [0, 0.4 * h], [0.17 * w, 0.28 * h], [0.27 * w, 0.05 * h], [0.14 * w, -0.32 * h], [0, -0.48 * h], [-0.14 * w, -0.32 * h], [-0.27 * w, 0.05 * h]], 0.2, { mat: 'white', bevel: 0.03, panel: 0 });
      b.decal(p.mark, [0.32 * w, 0.34 * h], { at: [0, 0.03 * h, 0.106], mat: 'secondary' });
      b.prism([[-0.05, -0.44 * h], [0.05, -0.44 * h], [0, -0.7 * h]], 0.2, { mat: 'gold', bevel: 0.01, panel: 0 });
    });
    if (p.wings) b.mirror(() => b.prism([[0.24 * w, 0.24 * h], [0.52 * w, 0.5 * h], [0.5 * w, 0.0], [0.34 * w, -0.34 * h], [0.24 * w, -0.2 * h]], 0.09, { at: [0, 0.02, 0.02], rot: [0, 26, 0], mat: 'secondary', bevel: 0.03 }));
  },
});
