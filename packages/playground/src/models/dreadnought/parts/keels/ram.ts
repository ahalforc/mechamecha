import { bolts, definePart, greeble, hub, piston, range, strip, type V2 } from '#engine';

export const ram = definePart({
  id: 'keel.ram',
  kind: 'keel',
  name: 'ANCHOR BLADE',
  blurb: 'Drops, bites, and turns the whole ship around it. Also cuts cruisers.',
  tags: ['leviathan', 'naval', 'cathedral'],
  stats: { mass: 52, armor: 30, firepower: 18, mobility: 12 },
  params: { depth: range('Depth', 1.2, 5, 2.8), reach: range('Forward reach', 1, 8, 4.2), width: range('Blade width', 0.6, 2, 1.1), hook: range('Hook', 0, 1.6, 0.7) },
  build(b, p) {
    const D = p.depth, F = p.reach, w = p.width;
    b.box([1.1, 0.5, 2.6], { at: [0, -0.1, 0], mat: 'frame', bevel: 0.1 });
    b.mirror(() => { b.prism([[1.2, -0.1], [0.5, -0.95], [-0.8, -0.95], [-1.3, -0.1]], 0.18, { axis: 'x', at: [0.42, 0, 0], mat: 'primary', bevel: 0.05, panel: 0.8 }); greeble(b, [1.6, 0.3], { at: [0.55, -0.18, 0], rot: [0, 90, 0], unit: 0.2, height: 0.14 }); });
    hub(b, 0.34, 1.0, { at: [0, -0.66, 0] });
    b.joint('swing', { at: [0, -0.66, 0], axis: 'x', min: -20, max: 78, rest: 0, deploy: 24, sway: [0.6, 0.06, 0], label: 'Swing' }, () => {
      // Curve swept from the hinge, down, then forward to the point.
      const q = (t: number): V2 => { const u = 1 - t; return [u * u * -0.2 + 2 * u * t * (-0.9 - p.hook) + t * t * F, u * u * 0.1 + 2 * u * t * (-D * 1.08) + t * t * (-D * (0.86 - p.hook * 0.22))]; };
      const n = 12, wide = (t: number) => w * (0.62 + 0.5 * Math.sin(t * Math.PI * 0.8)) * (1 - t ** 4) + 0.02;
      const side = (o: number, t0 = 0, t1 = 1): V2[] => Array.from({ length: n + 1 }, (_, i) => { const t = t0 + ((t1 - t0) * i) / n, a = q(Math.max(0, t - 0.02)), c = q(Math.min(1, t + 0.02)), l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, e = q(t); return [e[0] + ((c[1] - a[1]) / l) * wide(t) * o, e[1] - ((c[0] - a[0]) / l) * wide(t) * o] as V2; });
      const band = (o0: number, o1: number, t0 = 0, t1 = 1): V2[] => [...side(o0, t0, t1), ...side(o1, t0, t1).reverse()];
      b.prism(band(-0.5, 0.34), 0.42, { axis: 'x', mat: 'primary', bevel: 0.1, panel: 0.6 });
      b.prism(band(0.3, 0.52), 0.16, { axis: 'x', mat: 'steel', bevel: 0.05, panel: 0 });
      b.prism(band(0.48, 0.62, 0.12, 0.99), 0.05, { axis: 'x', mat: 'white', bevel: 0.01, panel: 0 });
      b.prism(band(0.61, 0.66, 0.16, 0.97), 0.06, { axis: 'x', mat: 'glow', bias: -0.9, bevel: 0, panel: 0 });
      b.prism(band(-0.36, 0.1, 0.12, 0.72), 0.56, { axis: 'x', mat: 'secondary', bevel: 0.05, panel: 0.8 });
      b.mirror(() => {
        for (const t of [0.2, 0.34, 0.48, 0.62]) { const e = q(t); bolts(b, [[0, 0]], 0.09, { at: [0.29, e[1], e[0]], rot: [0, 90, 0], mat: 'gold' }); b.box([0.04, 0.07, 0.12], { at: [0.3, e[1] + 0.02, e[0] + w * 0.14], mat: 'light', bias: -0.6, bevel: 0, panel: 0 }); }
        const e = q(0.8); strip(b, [0.7, 0.05], { at: [0.215, e[1], e[0]], rot: [0, 90, 0] });
      });
      // Shank stock, the crossbar that makes it an anchor.
      const s = q(0.3);
      b.box([2.4, 0.22, 0.3], { at: [0, s[1] + 0.1, s[0] - 0.1], mat: 'frame', bevel: 0.06, panel: 0 });
      b.mirror(() => { b.box([0.3, 0.34, 0.42], { at: [1.2, s[1] + 0.1, s[0] - 0.1], mat: 'hazard', bevel: 0.05, panel: 0 }); });
      b.flare({ at: [0, q(1)[1], q(1)[0] + 0.1], r: 0.35, color: 'glow', blink: 0.4 });
    });
    b.mirror(() => piston(b, [0.3, -0.2, -1.1], [0.3, -1.2, -0.62], 0.08));
  },
});
