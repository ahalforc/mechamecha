import { definePart, range, toggle } from '#engine';
import { edge, horn, slash } from './_kit.ts';

export const whipblade = definePart({
  id: 'weapon.whipblade',
  kind: 'weapon',
  name: 'LEVIATHAN SPINE',
  blurb: 'A sword while calm, forty metres of vertebrae when it is not.',
  tags: ['relic', 'blade'],
  stats: { mass: 4, firepower: 33, mobility: 8 },
  params: {
    links: range('Links', 7, 18, 13),
    width: range('Blade width', 0.6, 1.7, 1),
    reach: range('Reach', 0.4, 1.6, 1),
    curl: range('Curl', -1, 1.6, 0.8),
    lash: range('Restlessness', 0, 2, 1),
    cord: toggle('Lit cord', true),
  },
  build(b, p) {
    const n = p.links, w = p.width;
    // Handle: a jawbone. Tendon grip, hooked pommel, fangs guarding the fist.
    b.cyl(0.062, 0.9, { axis: 'z', at: [0, 0, -0.05], mat: 'frame', seg: 8, panel: 0 });
    b.row(5, [0, 0, 0.15], () => b.torus(0.075, 0.025, { axis: 'z', mat: 'tertiary', tube: 4, seg: 8, panel: 0 }));
    horn(b, [[0, 0, -0.42, 0.1], [0, 0.0, -0.62, 0.13], [0, -0.1, -0.8, 0.08], [0, -0.3, -0.88, 0.01]], { mat: 'white' });
    b.sphere(0.17, { at: [0, 0, 0.42], squash: [1, 1.25, 0.8], mat: 'white', panel: 0, seg: 10, rows: 6 });
    b.mirror(() => {
      horn(b, [[0.08, 0.06, 0.38, 0.09], [0.32, 0.2, 0.34, 0.07], [0.44, 0.34, 0.56, 0.045], [0.38, 0.4, 0.86, 0.006]], { mat: 'white' });
      horn(b, [[0.08, -0.06, 0.38, 0.09], [0.3, -0.22, 0.3, 0.07], [0.4, -0.38, 0.12, 0.045], [0.32, -0.46, -0.16, 0.006]], { mat: 'white' });
      b.sphere(0.055, { at: [0.13, 0.09, 0.5], mat: 'energy', panel: 0, seg: 8, rows: 5 });
    });

    // Each link hangs from the one before, so a small ripple grows into a lash.
    const link = (i: number) => {
      if (i >= n) return;
      const t = i / (n - 1), s = (1 - t * 0.55) * w, pitch = 0.27, gap = (0.12 + 0.1 * (1 - t)) * p.reach;
      const tip = i === n - 1;
      const turn = p.curl * (15 * Math.cos(t * 4.4) - 4) * (13 / n);
      b.joint(`slide${i}`, { at: i ? [0, 0, pitch] : [0, 0, 0.56], slide: 'z', min: 0, max: 1, rest: 0, deploy: gap, hidden: true }, () => {
        if (p.cord) b.cyl(0.035 * w, 0.34, { axis: 'z', at: [0, 0, -0.1], mat: 'energy', seg: 5, panel: 0 });
        b.joint(`link${i}`, { axis: [1, 0.3, 0], min: -60, max: 60, rest: 0, deploy: turn, sway: [2.2 * p.lash, 0.55, -i * 0.09], hidden: true }, () => {
          if (tip) {
            edge(b, [[-0.02, 0, 0.1 * s, 0.1 * s, 0.1], [0.16, 0, 0.27 * s, 0.27 * s, 0.13], [0.42, 0, 0.17 * s, 0.17 * s, 0.09], [0.95, 0, 0.01, 0.01, 0.02]], { mat: 'steel', bias: 0.4, ridge: 0.5, flat: 0.15 });
          } else {
            // Barbed chevron: narrow root, swept shoulders, long overlap into the next link.
            edge(b, [[-0.03, 0, 0.09 * s, 0.09 * s, 0.1], [0.05, 0, 0.12 * s, 0.12 * s, 0.13], [0.17, 0, 0.31 * s, 0.31 * s, 0.12], [0.21, 0, 0.28 * s, 0.28 * s, 0.11], [0.38, 0, 0.1 * s, 0.1 * s, 0.08]], { mat: 'steel', bias: i % 2 ? 0.5 : 0, ridge: 0.5, flat: 0.15 });
            b.box([0.15 * Math.sqrt(s), 0.12 * s, 0.24], { at: [0, 0, 0.1], mat: 'white', bevel: 0.04, panel: 0 });
          }
          link(i + 1);
        });
      });
    };
    link(0);
    slash(b, 0.56 + n * (0.27 + 0.17 * p.reach), 'glow', 'whip');
  },
});
