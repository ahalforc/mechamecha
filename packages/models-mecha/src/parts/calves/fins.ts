import { definePart, hub, range, toggle } from '#engine';

export const finCalf = definePart({
  id: 'calf.fins',
  kind: 'calf',
  name: 'HEEL VANES',
  blurb: 'Swept vanes that snap open in a dive.',
  tags: ['seraph', 'oni', 'relic', 'blade'],
  stats: { mass: 1, mobility: 10, thrust: 4 },
  params: {
    count: range('Vanes', 1, 5, 3),
    length: range('Length', 0.7, 2.2, 1.6),
    spread: range('Spread', 0, 40, 14, 1),
    toe: range('Toe out', 0, 50, 24, 1),
    lit: toggle('Trailing light', true),
  },
  build(b, p) {
    b.box([0.26, 0.86, 0.22], { at: [0, 0.04, 0], mat: 'frame', bevel: 0.05, taper: [0.8, 0.8] });
    b.prism([[-0.2, 0.36], [0.2, 0.36], [0.12, 0.66], [-0.12, 0.66]], 0.14, { at: [0, 0.04, -0.02], mat: 'primary', bevel: 0.04 });
    for (let i = 0; i < p.count; i++) {
      const L = p.length * (1 - i * 0.14);
      // Vane points back and up from its root, toed out so it shows from the front.
      b.joint(`vane${i}`, { at: [0, 0.3 - i * 0.24, -0.06], rot: [0, -p.toe, 0], axis: 'x', min: -120, max: 80, rest: 46 - i * p.spread, deploy: 62 - i * (p.spread * 1.9 + 6), sway: [1.2, 0.33, i * 0.2], hidden: i > 0, label: 'Vane angle' }, () => {
        b.prism([[0.04, -0.13], [0.05, 0.12], [-L * 0.3, 0.2], [-L * 1.06, 0.1], [-L * 0.84, 0.0], [-L * 0.4, -0.16]], 0.13, { axis: 'x', mat: i % 2 ? 'secondary' : 'primary', bevel: 0.045 });
        b.prism([[-L * 0.1, -0.07], [-L * 0.14, 0.12], [-L * 0.6, 0.13], [-L * 0.46, -0.07]], 0.18, { axis: 'x', mat: 'white', bevel: 0.03, panel: 0 });
        if (p.lit) b.box([0.06, 0.06, L * 0.4], { at: [0, -0.08, -L * 0.62], rot: [Math.atan2(0.16, L * 0.44) * 57.3, 0, 0], mat: 'glow', bevel: 0, panel: 0 });
        hub(b, 0.1, 0.24, { cap: 'gold' });
      });
    }
  },
});
