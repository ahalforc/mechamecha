import { definePart, greeble, hub, piston, range, toggle } from '#engine';
import { legRig } from '../_rig.ts';
import { ladder, ports, rail, slab } from '../_shapes.ts';

export const citadelLeg = definePart({
  id: 'leg.citadel',
  kind: 'leg',
  name: 'CITADEL',
  blurb: 'Each foot is the bow of a ship, and each shin has a gatehouse. Mind the step.',
  tags: ['citadel'],
  stats: { mass: 36, armor: 44, mobility: -6 },
  params: { length: range('Length', 0.85, 1.15, 0.96), bulk: range('Bulk', 0.85, 1.25, 1), rows: range('Rows of plates', 2, 5, 3, 1), prow: range('Prow', 0.5, 1.5, 1), crew: toggle('Gangways', true) },
  build(b, p) {
    const up = 1.8 * p.length, low = 2.1 * p.length, k = p.bulk, n = p.rows;
    legRig(b, {
      up, low, spread: 9, turnout: 10,
      hip: () => b.cyl(0.56 * k, 0.84 * k, { axis: 'x', mat: 'joint', seg: 18, bevel: 0.08, panel: 0 }),
      thigh: () => {
        b.cyl(0.48 * k, up, { at: [0, -up / 2, 0], mat: 'frame', seg: 14, panel: 0 });
        const h = (up - 0.46) / n;
        for (let r = 0; r < n; r++) {
          const y = 0.1 - (r + 0.5) * h;
          slab(b, [1.2 * k, h * 0.96, 0.3], { at: [0.04, y, 0.56 * k], rot: [-4, 0, 0], mat: r % 2 ? 'white' : 'primary', cut: 0.07, bias: b.rand(-0.4, 0.4) });
          slab(b, [0.28, h * 0.96, 1.06 * k], { at: [0.58 * k, y, 0], rot: [0, 0, 4], mat: 'primary', cut: 0.07, bias: b.rand(-0.4, 0.4) });
        }
        greeble(b, [0.8 * k, up - 0.8], { at: [0, -up / 2, -0.48 * k], rot: [0, 180, 0], unit: 0.2, height: 0.14, lights: 0.1 });
        piston(b, [-0.3 * k, -0.6, 0.3], [-0.34 * k, -up - 0.2, 0.36], 0.11);
      },
      shin: () => {
        hub(b, 0.5 * k, 1.1 * k, { cap: 'secondary' });
        b.socket('knee', { at: [0, 0.04, 0.56 * k], accepts: 'knee', label: 'Knee mount' });
        b.box([1.0 * k, low - 0.4, 1.06 * k], { at: [0, -low / 2, 0], mat: 'frame', bevel: 0.1 });
        const h = (low - 0.7) / n;
        for (let r = 0; r < n; r++) {
          const y = -0.36 - (r + 0.5) * h, s = 1 + r * 0.05;
          for (const x of [-1, 1]) slab(b, [0.24, h * 0.98, 1.2 * k * s], { at: [0.54 * k * s * x, y, 0], rot: [0, 0, 3 * x], mat: (r + (x > 0 ? 1 : 0)) % 2 ? 'white' : 'primary', cut: 0.06, bias: b.rand(-0.4, 0.4) });
          slab(b, [0.94 * k * s, h * 0.98, 0.22], { at: [0, y, -0.56 * k * s], mat: 'primary', cut: 0.06, bias: b.rand(-0.4, 0.4) });
        }
        // Gatehouse: a round bastion in front, full of windows.
        b.cyl(0.52 * k, low - 0.9, { at: [0, -low / 2 - 0.1, 0.42 * k], mat: 'primary', seg: 12, bevel: 0.08 });
        b.cyl(0.58 * k, 0.12, { at: [0, -0.46, 0.42 * k], mat: 'white', seg: 12, bevel: 0.03, panel: 0 });
        for (let i = 0; i < 3; i++) for (const a of [-36, 0, 36]) b.group({ at: [0, -0.74 - i * 0.3, 0.42 * k], rot: [0, a, 0] }, () => b.box([0.1, 0.17, 0.04], { at: [0, 0, 0.515 * k], mat: (i * 3 + a) % 4 ? 'light' : 'dark', bevel: 0.01, panel: 0 }));
        if (p.crew) b.group({ at: [0, -0.4, 0.42 * k] }, () => rail(b, Array.from({ length: 7 }, (_, i) => { const a = ((i - 3) / 6) * Math.PI; return [Math.sin(a) * 0.55 * k, 0, Math.cos(a) * 0.55 * k] as const; }), {}));
        ladder(b, low - 0.8, { at: [0.2, -low + 0.3, -0.68 * k], rot: [0, 180, 0] });
      },
      foot: () => {
        b.sphere(0.4 * k, { mat: 'joint', panel: 0 });
        // A bow: keel in the middle, flare on both sides.
        b.mirror(() => {
          b.prism([[0, -0.86], [0.86 * k, -0.78], [0.9 * k, 0.3], [0.62 * k, 0.86], [0, 1.0 + 0.36 * p.prow]], 0.5, { axis: 'y', at: [0, -0.34, 0], mat: 'primary', bevel: 0.1 });
          b.prism([[0.0, -0.4], [0.66 * k, -0.4], [0.7 * k, 0.2], [0.42 * k, 0.6], [0.0, 0.7 + 0.2 * p.prow]], 0.24, { axis: 'y', at: [0, -0.04, 0], mat: 'white', bevel: 0.06 });
          b.group({ at: [0.78 * k, -0.32, 0.56], rot: [0, 27, 0] }, () => { b.cyl(0.07, 0.05, { axis: 'x', mat: 'dark', seg: 10, panel: 0 }); });
          ports(b, 0.6, 5, { at: [0.905 * k, -0.28, -0.2], rot: [0, 90, 0], h: 0.07 });
        });
        b.prism([[0.7, -0.6], [1.06 + 0.4 * p.prow, -0.6], [1.16 + 0.42 * p.prow, 0.12], [0.96 + 0.3 * p.prow, 0.16], [0.6, -0.1]], 0.16, { axis: 'x', mat: 'steel', bevel: 0.04 });
        b.box([1.6 * k, 0.1, 1.5], { at: [0, -0.6, -0.08], mat: 'dark', bevel: 0.03, panel: 0 });
      },
    });
  },
});
