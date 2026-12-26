import { definePart, range } from '#engine';
import { type Cut, edge, grip, sample, slash } from './_kit.ts';

export const chain = definePart({
  id: 'melee.chain', kind: 'melee', name: 'ROSARY', blurb: 'A blade in eleven pieces on one cable. There is a prayer for every piece.',
  tags: ['moroi', 'archon', 'warden', 'blade'], stats: { mass: 1, firepower: 35, mobility: 3 },
  params: { links: range('Links', 6, 16, 11, 1), size: range('Link size', 0.7, 1.4, 1), slack: range('Slack', 0, 14, 6, 1) },
  build(b, p) {
    const n = p.links, h = 0.36 * p.size, z0 = 0.5;
    grip(b, -0.4, 0.38, { band: 'gold', n: 5 });
    b.box([0.12, 0.6, 0.11], { at: [0, 0, 0.44], mat: 'gold', bevel: 0.04, panel: 0 });
    b.sphere(0.09, { at: [0, 0, -0.48], mat: 'gold', seg: 8, rows: 5, panel: 0 });
    const link = (i: number) => {
      const s = p.size * (1 - (i / n) * 0.35);
      b.joint(i ? `link${i}` : 'lash', i ? { at: [0, 0, h], axis: 'x', min: -40, max: 40, rest: p.slack * 0.5, sway: [2.2, 0.4, -i * 0.09], hidden: true } : { at: [0, 0, z0], axis: 'x', min: -30, max: 40, rest: p.slack, label: 'Lash' }, () => {
        b.cyl(0.018, h * 1.1, { axis: 'z', at: [0, 0, h / 2], mat: 'energy', seg: 5, panel: 0 });
        const last = i === n - 1, l = last ? h * 1.9 : h * 0.86;
        edge(b, sample(4, (t): Cut => [0.03 + l * t, 0, last ? 0.13 * s * (1 - t) + 0.004 : (0.09 + 0.06 * t) * s * (t === 1 ? 0.1 : 1), last ? 0.1 * s * (1 - t) + 0.004 : 0.07 * s, 0.07 * (1 - t * 0.6)]), { mat: 'steel', bias: 0.2, spine: 0.4 });
        if (!last) link(i + 1);
      });
    };
    link(0);
    slash(b, z0 + n * h + h, 'energy', 'whip');
  },
});
