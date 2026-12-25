import { choice, definePart, range, toggle, type PartBuilder } from '#engine';
import { horn, lerp } from '../arms/_shapes.ts';

export const whipTail = definePart({
  id: 'tail.whip',
  kind: 'tail',
  name: 'LAMPREY',
  blurb: 'Fifteen-odd links that never agree on a direction.',
  tags: ['relic', 'seraph'],
  stats: { mass: 3, firepower: 10, mobility: 8 },
  params: {
    links: range('Links', 6, 22, 15),
    length: range('Length', 2, 6.5, 4.4),
    girth: range('Girth', 0.6, 1.6, 1.3),
    curl: range('Curl', 0, 14, 8.5),
    tip: choice('Tip', ['blade', 'barb', 'lamp'], 'blade'),
    fins: toggle('Dorsal fins', true),
  },
  build(b, p) {
    const n = p.links, l = p.length / n;
    b.lathe([[0.2, 0.06], [0.3, -0.04], [0.26, -0.2], [0.18, -0.26]], { axis: 'z', seg: 12, mat: 'joint', panel: 0 });
    const link = (b: PartBuilder, i: number) => {
      const t = i / n, r = lerp(0.24, 0.07, t ** 0.8) * p.girth;
      // Side to side sway travels down the chain; the vertical curve is built in.
      b.joint(`link${i}`, {
        at: [0, 0, i ? -l : -0.14], rot: [i ? p.curl * (0.4 + t * 1.2) : -58, 0, 0], axis: 'y', min: -40, max: 40, rest: 0, deploy: Math.sin(i * 0.7) * 6,
        sway: [i ? 2 + t * 5 : 4, 0.21, -i * 0.065], hidden: i > 0, label: 'Tail swing',
      }, () => {
        if (i >= n) {
          if (p.tip === 'blade') {
            b.blade([[-0.02, -0.07, 0.07, 0.1], [0.22, -0.2, 0.13, 0.1], [0.62, -0.12, 0.1, 0.07], [1.2, 0.05, 0.06, 0.01]], { rot: [-90, 0, 90], mat: 'steel', panel: 0 });
            b.box([0.12, 0.05, 0.5], { at: [0, 0, -0.42], taper: [1, 1], mat: 'glow', bevel: 0, panel: 0 });
          } else if (p.tip === 'barb') {
            for (const a of [0, 120, 240]) b.group({ rot: [0, 0, a] }, () => horn(b, [[0, 0.02, 0], [0, 0.22, -0.18], [0, 0.18, -0.5], [0, 0.0, -0.74]], [0.07, 0.075, 0.05, 0.004], { mat: 'white', seg: 5 }));
          } else {
            b.sphere(0.17, { at: [0, 0, -0.16], mat: 'energy', panel: 0 });
            b.orb({ at: [0, 0, -0.16], r: 0.22 });
            b.radial(3, () => horn(b, [[0, 0.06, 0.04], [0, 0.26, -0.1], [0, 0.1, -0.4]], [0.05, 0.045, 0.004], { mat: 'steel', seg: 5 }), { axis: 'z' });
          }
          return;
        }
        b.sphere(r * 0.82, { mat: 'dark', panel: 0, seg: 8, rows: 6 });
        b.loft([[-0.5, 0.1], [-0.32, 0.46], [0.32, 0.46], [0.5, 0.1], [0.34, -0.42], [-0.34, -0.42]], [[-0.02, r * 1.7, r * 1.7], [-l * 0.3, r * 2.15, r * 2.1], [-l * 0.86, r * 1.5, r * 1.5]], { axis: 'z', mat: i % 4 === 3 ? 'white' : i % 2 ? 'secondary' : 'primary', panel: 0, bias: 0.2 });
        if (p.fins && i % 2 === 0) b.prism([[-0.02, r * 0.8], [-l * 0.3, r * 1.0], [-l * 0.95, r * 1.3 + 0.24 * (1 - t)], [-l * 0.8, r * 0.7]], 0.05, { axis: 'x', mat: 'white', bevel: 0.015, panel: 0 });
        link(b, i + 1);
      });
    };
    link(b, 0);
  },
});
