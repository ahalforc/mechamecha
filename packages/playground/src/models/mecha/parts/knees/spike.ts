import { choice, definePart, range } from '#engine';
import { horn } from '../arms/_shapes.ts';

export const spikeKnee = definePart({
  id: 'knee.spike',
  kind: 'knee',
  name: 'RAM SPUR',
  blurb: 'For conversations at very short range.',
  tags: ['oni', 'relic', 'blade'],
  stats: { mass: 0.6, firepower: 6, armor: 2 },
  params: {
    length: range('Length', 0.4, 1.6, 0.9),
    curl: range('Upward curl', -0.4, 1.4, 0.7),
    count: choice('Spikes', ['one', 'two', 'three'], 'one'),
  },
  build(b, p) {
    b.prism([[-0.2, 0.26], [0, 0.36], [0.2, 0.26], [0.26, 0.02], [0.12, -0.3], [-0.12, -0.3], [-0.26, 0.02]], 0.14, { mat: 'secondary', bevel: 0.04 });
    b.cyl(0.17, 0.1, { axis: 'z', at: [0, 0.03, 0.09], seg: 10, mat: 'gold', bevel: 0.02, panel: 0 });
    const L = p.length, c = p.curl;
    const one = (x: number, y: number, k: number) => horn(b, [[x, y, 0.06], [x * 1.4, y + 0.06 * c * L, 0.36 * L * k], [x * 1.7, y + 0.42 * c * L * k, 0.72 * L * k], [x * 1.7, y + 0.98 * c * L * k, 0.86 * L * k]], [0.14 * k, 0.12 * k, 0.075 * k, 0.003], { mat: 'white', seg: 6, crease: 35 });
    if (p.count !== 'two') one(0, 0.05, 1);
    if (p.count !== 'one') { one(0.13, p.count === 'two' ? 0.06 : -0.12, 0.8); one(-0.13, p.count === 'two' ? 0.06 : -0.12, 0.8); }
  },
});
