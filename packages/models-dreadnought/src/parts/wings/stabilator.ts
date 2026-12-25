import { definePart, greeble, hub, piston, range, strip } from '#engine';
import { skin, type Section } from './_foil.ts';

export const stabilator = definePart({
  id: 'wing.stabilator',
  kind: 'wing',
  name: 'STABILATOR',
  blurb: 'Swept control fin that folds against the hull for transit.',
  tags: ['leviathan'],
  stats: { mass: 10, mobility: 14 },
  params: { span: range('Span', 1, 6, 2.4), chord: range('Chord', 0.8, 4, 2), sweep: range('Sweep', -1, 4, 1.6), cant: range('Cant', -80, 80, -28, 1), ribs: range('Ribs', 0, 9, 5), tab: range('Elevon', 0.15, 0.45, 0.28) },
  build(b, p) {
    const S = p.span, C = p.chord, T = 0.3 + C * 0.03;
    const front = (t: number) => C * 0.5 - (p.sweep + C * 0.3) * t, back = (t: number) => -C * 0.5 - (p.sweep - C * 0.06) * t;
    const hinge = (t: number) => back(t) + (front(t) - back(t)) * p.tab;
    /** Bay of wing from span t0 to t1, cut between two chord lines. */
    const bay = (t0: number, t1: number, f: (t: number) => number, a: (t: number) => number, k: number): Section[] => [t0, t1].map((t) => ({ x: S * t, front: f(t), back: a(t), thick: T * k * (1 - t * 0.5) }));
    b.loft([[0.5, 0], [0.36, 0.42], [-0.36, 0.42], [-0.5, 0], [-0.36, -0.42], [0.36, -0.42]], [[-C * 0.62, 0.3, 0.34, 0.06], [-C * 0.3, 0.52, 0.78, 0.06], [C * 0.34, 0.52, 0.78, 0.06], [C * 0.66, 0.24, 0.3, 0.06]], { axis: 'z', mat: 'secondary', panel: 0.8 });
    b.joint('fold', { axis: 'z', min: -90, max: 90, rest: p.cant, deploy: p.cant * 0.4, label: 'Fold', sway: [0.8, 0.12, 0] }, () => {
      hub(b, 0.27, 0.46, { rot: [0, 90, 0], at: [0.06, 0, C * 0.12] });
      hub(b, 0.2, 0.3, { rot: [0, 90, 0], at: [0.06, 0, -C * 0.3] });
      // Armoured inner bay, an open bay of ribs over machinery, then the outer panel.
      const cut = (t: number) => hinge(t) + 0.05, mid = 0.48, out = 0.75;
      skin(b, bay(0.02, 1, (t) => front(t) - 0.05, cut, 0.5), 'dark', { panel: 0 });
      skin(b, bay(0.05, mid, front, cut, 1), 'primary');
      skin(b, bay(out, 1, front, cut, 1), 'primary');
      skin(b, bay(mid - 0.02, mid + 0.02, (t) => front(t) + 0.03, (t) => cut(t) - 0.02, 1.2), 'frame', { panel: 0 });
      skin(b, bay(out - 0.02, out + 0.04, (t) => front(t) + 0.03, (t) => cut(t) - 0.02, 1.22), 'frame', { panel: 0 });
      for (let i = 0; i < p.ribs; i++) { const t = mid + ((out - mid) * (i + 0.7)) / (p.ribs + 0.4); skin(b, bay(t, t + 0.02, (q) => front(q) - 0.02, cut, 1.02), 'steel', { panel: 0 }); }
      const m = (mid + out) / 2, w = S * (out - mid) * 0.8, d = (front(m) - cut(m)) * 0.5;
      for (const s of [1, -1]) greeble(b, [w, d], { at: [S * m, s * T * 0.13, (front(m) + cut(m)) / 2], rot: [s * -90, 0, 0], unit: 0.17, height: 0.07, density: 0.7 });
      // Lit leading edge, sunk into a steel lip that runs the whole span.
      const lead = Math.atan2(front(0) - front(1), S) * 57.3, len = Math.hypot(S, front(0) - front(1)), fz = (front(0) + front(1)) / 2;
      b.box([len * 0.98, T * 0.3, 0.12], { at: [S / 2, 0, fz + 0.01], rot: [0, lead, 0], mat: 'steel', bevel: 0.03, panel: 0 });
      b.box([len * 0.86, 0.05, 0.05], { at: [S / 2, 0, fz + 0.065], rot: [0, lead, 0], mat: 'glow', bevel: 0, panel: 0 });
      // Elevon on its own hinge line, with three exposed hinge knuckles and trim tabs.
      const trail = Math.atan2(hinge(0.06) - hinge(0.96), S * 0.9) * 57.3, L = Math.hypot(S * 0.9, hinge(0.06) - hinge(0.96));
      b.joint('elevon', { at: [S * 0.06, 0, hinge(0.06)], rot: [0, trail, 0], axis: 'x', min: -32, max: 32, rest: 5, deploy: -12, sway: [5, 0.1, 0.2], label: 'Elevon' }, () => {
        const c0 = hinge(0.06) - back(0.06), c1 = hinge(0.96) - back(0.96);
        b.cyl(T * 0.24, L, { axis: 'x', at: [L / 2, 0, 0], r2: T * 0.15, seg: 8, mat: 'joint', panel: 0 });
        skin(b, [{ x: 0, front: -0.03, back: -c0, thick: T * 0.62 }, { x: L * 0.62, front: -0.03, back: -(c0 + (c1 - c0) * 0.62), thick: T * 0.46 }], 'secondary', { panel: 1 });
        skin(b, [{ x: L * 0.65, front: -0.03, back: -(c0 + (c1 - c0) * 0.65), thick: T * 0.46 }, { x: L, front: -0.03, back: -c1, thick: T * 0.34 }], 'hazard', { panel: 0 });
        for (const t of [0.12, 0.5, 0.88]) b.box([0.1, T * 0.7 * (1 - t * 0.4), 0.2], { at: [L * t, 0, 0.02], mat: 'steel', bevel: 0.02, panel: 0 });
      });
      // Tip pod with a running light, and the hull number large enough to read.
      b.group({ at: [S * 1.02, 0, (front(1) + back(1)) / 2] }, () => {
        const l = front(1) - back(1);
        b.loft([[0.5, 0], [0, 0.5], [-0.5, 0], [0, -0.5]], [[-l * 0.8, 0.04, 0.04], [-l * 0.36, 0.2, 0.26], [l * 0.36, 0.18, 0.24], [l * 0.78, 0.02, 0.02]], { axis: 'z', mat: 'white', panel: 0, crease: 10 });
        strip(b, [l * 0.5, 0.05], { at: [0.1, 0, 0], rot: [0, 90, 0] });
        b.flare({ at: [0.14, 0, l * 0.1], r: 0.36, color: 'glow', blink: 0.4 });
      });
      const nw = Math.min(S * 0.27, C * 0.44, 1.3), slope = Math.atan2(T * 0.25, S) * 57.3;
      for (const s of [1, -1]) b.decal('number', [nw, nw], { at: [S * 0.32, s * (T * 0.42 + 0.03), (front(0.32) + cut(0.32)) / 2], rot: [s * -90, 90, s * -slope] });
    });
    piston(b, [0.16, -0.3, C * 0.1], [S * 0.12 + 0.12, -0.12 - Math.max(0, -p.cant) * 0.002, C * 0.02], 0.05);
  },
});
