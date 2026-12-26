import { definePart, range } from '#engine';

export const pods = definePart({
  id: 'fab.pods', kind: 'fab', name: 'EGG CLUTCH', blurb: 'Warm. Do not lean on it.',
  tags: ['insect', 'relic'], stats: { regrow: 20, guard: 6, mass: 7, power: -8 },
  params: { eggs: range('Eggs', 3, 9, 6), size: range('Size', 0.24, 0.6, 0.4) },
  build(b, p) {
    b.sphere(0.4, { at: [0.1, 0, 0], squash: [0.7, 1.2, 1.4], seg: 12, rows: 7, mat: 'secondary' });
    for (let i = 0; i < p.eggs; i++) {
      const a = i * 2.4, r = 0.2 + Math.sqrt(i / p.eggs) * 0.8, y = Math.sin(a) * r * 0.8, z = Math.cos(a) * r, s = p.size * (1.1 - i * 0.05);
      b.joint(`egg${i}`, { at: [0.5 - r * 0.24, y, z], axis: 'x', min: -20, max: 20, sway: [5, 0.7, (i * 0.37) % 1], hidden: true }, () => {
        b.sphere(s, { squash: [0.9, 1.25, 0.9], seg: 10, rows: 7, mat: i % 3 ? 'glow' : 'energy', bias: -1, panel: 0 });
        b.sphere(s * 1.03, { squash: [0.6, 1.24, 0.94], at: [-0.12, 0, 0], seg: 10, rows: 7, mat: 'white', panel: 0 });
        b.tube([[-0.1, -s, 0], [-0.3, -s * 0.6, 0.1], [-0.4, 0, 0]], 0.05, { mat: 'hazard', seg: 4, panel: 0 });
      });
    }
  },
});
