import { definePart, range, toggle } from '#engine';
import { gem } from './_shapes.ts';

export const crystal = definePart({
  id: 'reactor.crystal',
  kind: 'reactor',
  name: 'GEODE HEART',
  blurb: 'It was found growing. The ship was built around it.',
  tags: ['alien', 'cathedral'],
  stats: { mass: 22, output: 340, heat: 12, sensors: 10 },
  params: {
    size: range('Size', 0.7, 1.7, 1),
    shards: range('Shards', 3, 14, 9),
    reach: range('Main shard', 1, 3, 1.9),
    splay: range('Splay', 8, 50, 30, 1),
    claws: toggle('Setting claws', true),
  },
  build(b, p) {
    const k = p.size;
    b.lathe([[1.0 * k, -0.06], [1.06 * k, 0.1], [0.9 * k, 0.22], [0.74 * k, 0.26], [0.62 * k, 0.2]], { seg: 14, mat: 'primary', panel: 0.8 });
    b.torus(0.98 * k, 0.05, { at: [0, 0.2, 0], seg: 28, tube: 4, mat: 'gold', panel: 0 });
    // Rough matrix the crystals grow from.
    for (let i = 0; i < 9; i++) { const a = b.rand(0, 6.28), r = b.rand(0.2, 0.6) * k; b.sphere(b.rand(0.16, 0.3) * k, { at: [Math.cos(a) * r, 0.22, Math.sin(a) * r], squash: [1, 0.7, 1], mat: 'dark', seg: 6, rows: 4, crease: 10, bias: 2, panel: 0 }); }
    b.group({ at: [0, 0.2, 0] }, () => {
      gem(b, 0.32 * k, p.reach * k, 6, 'glow', { bias: -1.3 });
      for (let i = 0; i < p.shards; i++) {
        const inner = i < p.shards / 2, a = i * 137.5, lean = p.splay * (inner ? 0.55 : 1.15) + b.rand(-5, 5);
        const h = (inner ? b.rand(0.8, 1.25) : b.rand(0.45, 0.8)) * k * (0.6 + p.reach * 0.22);
        b.group({ rot: [0, a, 0] }, () => b.group({ at: [0, -0.02, 0.24 * k], rot: [lean, 0, 0] }, () => gem(b, (inner ? 0.17 : 0.12) * k, h, 5 + (i % 2), i % 3 === 2 ? 'glass' : 'glow', { bias: i % 3 === 2 ? 1.8 : -2 })));
      }
    });
    if (p.claws) b.radial(4, (i) => {
      b.joint(`claw${i}`, { at: [0, 0.16, 0.94 * k], axis: 'x', min: -30, max: 50, rest: -4, deploy: 22, hidden: true }, () => {
        b.prism([[-0.08, -0.1], [0.12, -0.06], [0.16, 0.5 * k], [-0.06, 1.0 * k], [-0.36 * k, 1.24 * k], [-0.16, 0.86 * k], [-0.02, 0.44 * k]], 0.13, { axis: 'x', mat: 'primary', bevel: 0.03, panel: 0 });
        b.box([0.16, 0.12, 0.12], { at: [0, 0.5 * k, 0.1], mat: 'gold', bevel: 0.02, panel: 0 });
      });
    }, { start: 45 });
    b.orb({ at: [0, 0.34 * k, 0], r: 0.3 * k, color: 'glow', swirl: 0.5 });
    b.motes({ at: [0, 0.9 * k, 0], r: 0.9 * k, n: 18, color: 'glow', rise: 0.8 });
  },
});
