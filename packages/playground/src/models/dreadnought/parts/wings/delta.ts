import { definePart, range, strip, vent, type V2 } from '#engine';

export const delta = definePart({
  id: 'wing.delta',
  kind: 'wing',
  name: 'GRAND DELTA',
  blurb: 'Built for one atmosphere on one planet. It looks good on all the others.',
  tags: ['leviathan', 'naval'],
  stats: { mass: 26, mobility: 22, armor: 14 },
  params: { span: range('Span', 1.6, 8, 4.4), root: range('Root chord', 2.5, 9, 5.6), tip: range('Tip chord', 0.2, 2.5, 0.9), sweep: range('Sweep', 0.4, 1, 0.78), cant: range('Cant', -60, 60, -6, 1), winglet: range('Winglet', 0, 2.4, 0.9) },
  build(b, p) {
    const S = p.span, C = p.root, T = p.tip, back = (t: number) => -C * 0.5 + (1 - p.sweep) * (C - T) * t * 0.6, front = (t: number) => C * 0.5 - (C - T - (1 - p.sweep) * (C - T) * 0.6) * t;
    const slab = (t0: number, t1: number, inF: number, inB: number): V2[] => [[S * t0, front(t0) - inF], [S * t1, front(t1) - inF], [S * t1, back(t1) + inB], [S * t0, back(t0) + inB]];
    b.joint('fold', { axis: 'z', min: -80, max: 80, rest: p.cant, deploy: p.cant * 0.5, label: 'Fold', sway: [0.5, 0.1, 0] }, () => {
      b.box([0.5, 0.5, C * 0.8], { at: [0.1, 0, 0], mat: 'frame', bevel: 0.1 });
      // Core, then armour in three spanwise courses with gaps that show machinery.
      b.prism(slab(0, 1, 0.1, 0.1), 0.16, { axis: 'y', mat: 'frame', bevel: 0.04, panel: 0 });
      b.prism(slab(0.04, 0.4, 0, 0.55), 0.42, { axis: 'y', mat: 'primary', bevel: 0.14, panel: 0.55 });
      b.prism(slab(0.43, 0.76, 0, 0.5), 0.32, { axis: 'y', mat: 'primary', bevel: 0.11, panel: 0.55 });
      b.prism(slab(0.79, 1.01, 0, 0.1), 0.24, { axis: 'y', mat: 'secondary', bevel: 0.08, panel: 0.8 });
      b.prism([[S * 0.02, front(0.02) + 0.07], [S * 1.01, front(1.01) + 0.07], [S * 1.01, front(1.01) - 0.1], [S * 0.02, front(0.02) - 0.16]], 0.2, { axis: 'y', mat: 'white', bevel: 0.05, panel: 0 });
      // Trailing flaps.
      ([['flapIn', 0.06, 0.4], ['flapOut', 0.44, 0.76]] as const).forEach(([id, t0, t1], i) => {
        const z0 = back(t0) + 0.5, z1 = back(t1) + 0.46;
        b.joint(id, { at: [S * t0, 0, z0], rot: [0, (Math.atan2(z0 - z1, S * (t1 - t0)) * 180) / Math.PI, 0], axis: 'x', min: -30, max: 30, rest: 4, sway: [5, 0.1, i * 0.4], label: i ? 'Outer flap' : 'Inner flap' }, () => {
          const w = Math.hypot(S * (t1 - t0), z1 - z0);
          b.box([w * 0.96, 0.16, 0.62], { at: [w / 2, 0, -0.33], mat: 'secondary', bevel: 0.05, panel: 0.8 });
          b.box([w * 0.9, 0.05, 0.05], { at: [w / 2, 0, -0.66], mat: 'trim', bevel: 0, panel: 0 });
        });
      });
      vent(b, [Math.min(1, S * 0.2), 0.5], { at: [S * 0.2, 0.22, C * 0.06], rot: [-90, 0, 0], slats: 4, glow: 'heat' });
      const badge = Math.min(1.2, S * 0.28, (front(0.58) - back(0.58)) * 0.42);
      b.decal('emblem', [badge, badge], { at: [S * 0.56, 0.17, (front(0.58) + back(0.58)) / 2], rot: [-90, 0, 0] });
      b.decal('stripes', [S * 0.16, 0.3], { at: [S * 0.9, 0.13, (front(0.9) + back(0.9)) / 2], rot: [-90, 0, 0], mat: 'hazard' });
      b.group({ at: [S, 0, 0] }, () => {
        const z = (front(1) + back(1)) / 2;
        b.box([0.2, 0.26, T + 0.4], { at: [0.06, 0, z], mat: 'secondary', bevel: 0.07, panel: 0 });
        strip(b, [T * 0.8, 0.05], { at: [0.18, 0, z], rot: [0, 90, 0] });
        if (p.winglet > 0.1) b.prism([[z + T * 0.4, 0], [z - T * 0.3 - p.winglet * 0.5, p.winglet], [z - T * 0.8 - p.winglet * 0.6, p.winglet], [z - T * 0.5, 0]], 0.12, { axis: 'x', at: [0.06, 0, 0], rot: [0, 0, -10], mat: 'primary', bevel: 0.03, panel: 0.8 });
        b.flare({ at: [0.2, 0, z], r: 0.35, color: 'glow', blink: 0.4 });
      });
      b.socket('gun', { at: [S * 0.42, 0.18, C * 0.0], accepts: ['battery', 'flak'], label: 'Wing gun', scale: 0.6, group: 'batteries' });
    });
  },
});
