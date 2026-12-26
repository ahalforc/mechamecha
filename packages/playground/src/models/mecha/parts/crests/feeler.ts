import { definePart, range, toggle } from '#engine';
import { sweep } from '../torsos/_shapes.ts';

export const feeler = definePart({
  id: 'crest.feeler',
  kind: 'crest',
  name: 'FEELERS',
  blurb: 'Jointed whips that keep tasting the air after the pilot lets go.',
  tags: ['relic', 'vulture'],
  stats: { mass: 0.4, sensors: 14 },
  params: {
    length: range('Length', 0.8, 3.6, 2.1),
    segments: range('Joints', 3, 8, 6, 1),
    curl: range('Curl', -30, 34, 15, 1),
    splay: range('Splay', 0, 80, 34, 1),
    lit: toggle('Lit tips', true),
  },
  build(b, p) {
    const n = p.segments, l = p.length / n;
    b.sphere(0.1, { mat: 'joint', seg: 8, rows: 6, panel: 0 });
    sweep(b, [[-0.06, -0.06, 0.02, 0.09], [0.06, 0.04, 0, 0.1], [0.12, 0.16, -0.03, 0.06]], { mat: 'primary', seg: 7 });
    // A chain of small bends: each one trails the last, so the whip rolls.
    const link = (i: number) => {
      const t = i / n, r = 0.058 * (1 - t * 0.72), q = 0.058 * (1 - (t + 1 / n) * 0.72);
      sweep(b, [[0, -0.02, 0, r], [0, l * 0.5, 0, r * 0.72], [0, l, 0, q * 1.05]], { mat: i % 2 ? 'secondary' : 'white', seg: 6, steps: 2 });
      b.sphere(r * 1.45, { mat: 'joint', seg: 6, rows: 4, panel: 0 });
      if (i === n - 1) {
        b.blade([[l - 0.02, -0.05, 0.05, 0.05], [l + 0.08, -0.07, 0.07, 0.05], [l + 0.3, -0.004, 0.004, 0.01]], { mat: p.lit ? 'glow' : 'steel', panel: 0 });
        if (p.lit) b.flare({ at: [0, l + 0.1, 0], r: 0.16 });
        return;
      }
      b.joint(`whip${i + 1}`, { at: [0, l, 0], axis: [1, 0, 0.35], min: -70, max: 70, rest: -p.curl * (0.6 + t), sway: [5 + i * 1.4, 0.28, -i * 0.13], hidden: i > 0, label: 'Whip curl' }, () => link(i + 1));
    };
    b.joint('whip0', { at: [0.1, 0.12, -0.02], axis: 'x', min: -80, max: 60, rest: -14, sway: [4, 0.28, 0], label: 'Whip root' }, () => b.group({ rot: [0, 0, -p.splay] }, () => link(0)));
  },
});
