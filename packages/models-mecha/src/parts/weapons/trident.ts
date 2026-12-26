import { definePart, range, toggle } from '#engine';
import { edge, grip, horn, sample, slash, type Cut } from './_kit.ts';

export const trident = definePart({
  id: 'weapon.trident',
  kind: 'weapon',
  name: 'TRISHULA',
  blurb: 'Temple guardian spear. The outer prongs spread when it smells iron.',
  tags: ['oni', 'blade'],
  stats: { mass: 5, firepower: 37, armor: 4 },
  params: {
    haft: range('Haft', 1.6, 4.6, 2.7),
    prong: range('Prong length', 0.8, 2.6, 1.7),
    span: range('Span', 0.6, 1.6, 1),
    hooks: toggle('Back hooks', true),
    streamers: toggle('Streamers', true),
  },
  build(b, p) {
    const H = p.haft, P = p.prong, s = p.span;
    b.cyl(0.085, H + 1.1, { axis: 'z', at: [0, 0, (H - 1.1) / 2], mat: 'hazard', seg: 8, panel: 0 });
    grip(b, -0.5, 0.45, { r: 0.1, n: 6 });
    b.row(3, [0, 0, H * 0.27], () => b.cyl(0.14, 0.12, { axis: 'z', at: [0, 0, H * 0.58], mat: 'gold', seg: 8, bevel: 0.03, panel: 0 }));
    b.blade([[0, -0.09, 0.09, 0.14], [0.18, -0.13, 0.13, 0.12], [0.6, -0.01, 0.01, 0.01]], { at: [0, 0, -1.05], rot: [-90, 0, 0], mat: 'steel', panel: 0 });

    b.joint('headRoll', { at: [0, 0, H], axis: 'z', min: -90, max: 90, label: 'Head roll' }, () => {
      // Lacquered demon boss with brow horns.
      b.loft([[-0.5, -0.1], [-0.3, -0.5], [0.3, -0.5], [0.5, -0.1], [0.36, 0.42], [0, 0.56], [-0.36, 0.42]], [[-0.24, 0.16, 0.2], [-0.02, 0.38, 0.62 * s], [0.2, 0.34, 0.56 * s], [0.42, 0.14, 0.24]], { axis: 'z', mat: 'primary', panel: 0 });
      b.box([0.42, 0.16, 0.12], { at: [0, 0, 0.02], mat: 'gold', bevel: 0.03, panel: 0 });
      b.mirror(() => {
        b.sphere(0.07, { at: [0.17, 0, 0.16], mat: 'energy', panel: 0, seg: 8, rows: 5 });
        horn(b, [[0.12, 0.08, 0.0, 0.06], [0.3, 0.16, 0.04, 0.05], [0.42, 0.22, 0.24, 0.006]], { mat: 'gold' });
      });
      // Centre prong, waisted leaf.
      edge(b, [[0.24, 0, 0.09, 0.09, 0.14], [0.42, 0, 0.07, 0.07, 0.12], [0.42 + P * 0.42, 0, 0.17, 0.17, 0.13], [0.42 + P * 0.7, 0, 0.14, 0.14, 0.1], [0.5 + P * 1.12, 0, 0.005, 0.005, 0.01]], { mat: 'steel', bias: 0.4, ridge: 0.5, flat: 0.12 });
      b.box([0.05, 0.05, P * 0.5], { at: [0.0, 0, 0.5 + P * 0.28], scale: [3, 0.8, 1], mat: 'gold', bevel: 0, panel: 0 });
      for (const k of [1, -1] as const) {
        b.group({ scale: [1, k, 1] }, () => {
          b.joint(k > 0 ? 'prongUp' : 'prongDown', { at: [0, 0.12 * s, 0.06], axis: 'x', min: -40, max: 20, rest: 6, deploy: -12, hidden: true }, () => {
            // Sweeps out sideways, then forward like a bull's horn.
            edge(b, sample(8, (t): Cut => {
              const y = 0.52 * s * Math.sin(Math.min(1, t * 1.7) * Math.PI / 2), z = 0.06 + P * 0.98 * Math.max(0, t - 0.12) ** 1.15 / 0.86, w = 0.15 * (1 - t) ** 0.6 + 0.004;
              return [z, y, w, w, 0.13 * (1 - t * 0.8)];
            }), { mat: 'steel', bias: 0.2, ridge: 0.5, flat: 0.2 });
            if (p.hooks) horn(b, [[0, 0.3 * s, 0.1, 0.085], [0, 0.5 * s, -0.08, 0.06], [0, 0.56 * s, -0.36, 0.006]], { mat: 'steel' });
            b.cyl(0.1, 0.24, { axis: 'x', mat: 'gold', seg: 8, bevel: 0.03, panel: 0 });
          });
        });
      }
      b.arc([0, 0.5 * s, 0.55], [0, -0.5 * s, 0.55], { amp: 0.12 });
    });
    if (p.streamers) b.mirror((side) => {
      b.joint(`streamer${side}`, { at: [0.06, -0.06, H - 0.32], axis: 'x', min: -90, max: 90, rest: 18, sway: [14, 0.4, side === 'L' ? 0 : 0.3], hidden: true }, () => {
        b.box([0.05, 0.5, 0.16], { at: [0, -0.25, 0], rot: [0, 0, 6], mat: 'white', bevel: 0.01, panel: 0 });
        b.joint(`streamer${side}2`, { at: [0.05, -0.5, 0], axis: 'x', min: -90, max: 90, rest: -10, sway: [18, 0.4, side === 'L' ? 0.2 : 0.5], hidden: true }, () => {
          b.prism([[-0.08, 0.02], [0.08, 0.02], [0.1, -0.5], [0, -0.38], [-0.1, -0.54]], 0.04, { axis: 'x', mat: 'white', bevel: 0.01, panel: 0 });
        });
      });
    });
    slash(b, H + P, 'energy', 'spear');
  },
});
