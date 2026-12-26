import { barrel, bolts, definePart, hub, range, strip, toggle, vent } from '#engine';
import { skin, type Section } from './_foil.ts';

export const xfoil = definePart({
  id: 'wing.xfoil',
  kind: 'wing',
  name: 'SCISSOR FOILS',
  blurb: 'Two blades on one pin. They open when the talking stops.',
  tags: ['leviathan', 'naval'],
  stats: { mass: 18, mobility: 26, firepower: 12 },
  params: { span: range('Span', 1.6, 7, 3.8), chord: range('Chord', 0.8, 3, 1.6), sweep: range('Sweep', -1.5, 3, 0.7), rest: range('Cruise angle', 0, 40, 9, 1), open: range('Attack angle', 5, 60, 30, 1), guns: toggle('Tip guns', true) },
  build(b, p) {
    const S = p.span, C = p.chord, T = 0.24 + C * 0.05;
    b.loft([[0.5, 0], [0.35, 0.4], [-0.35, 0.4], [-0.5, 0], [-0.35, -0.4], [0.35, -0.4]], [[-C * 0.7, 0.4, 0.6, 0.08, 0], [-C * 0.3, 0.72, 1.15, 0.1, 0], [C * 0.3, 0.72, 1.15, 0.1, 0], [C * 0.74, 0.3, 0.5, 0.08, 0]], { axis: 'z', mat: 'secondary', panel: 0.8 });
    hub(b, 0.4, 0.56, { at: [0.3, 0, C * 0.06], rot: [0, 90, 0] });
    bolts(b, Array.from({ length: 6 }, (_, i) => [Math.cos(i * 1.047) * 0.3, Math.sin(i * 1.047) * 0.3] as const), 0.035, { at: [0.3, 0, C * 0.06 + 0.3], mat: 'gold' });
    b.group({ at: [0.4, 0.25, -C * 0.24], rot: [0, 0, 14] }, () => vent(b, [C * 0.4, 0.26], { rot: [0, 90, 0], slats: 3, glow: 'heat' }));
    const front = (t: number) => C * 0.5 - (p.sweep + C * 0.24) * t, back = (t: number) => -C * 0.5 - (p.sweep - C * 0.2) * t;
    const bay = (t0: number, t1: number, k: number, f = 0, a = 0): Section[] => [t0, t1].map((t) => ({ x: S * t, front: front(t) - f, back: back(t) + a, thick: T * k * (1 - t * 0.42) }));
    for (const [id, s] of [['upper', 1], ['lower', -1]] as const) b.joint(id, { at: [0.3, 0, s * -0.05], axis: 'z', min: -75, max: 75, rest: s * p.rest, deploy: s * p.open, sway: [0.6, 0.12, s > 0 ? 0 : 0.5], label: s > 0 ? 'Upper foil' : 'Lower foil' }, () => {
      b.group({ at: [0, s * 0.14, 0] }, () => {
        // Skeleton first, then armour over it with a cooling gap by the gun mount.
        skin(b, bay(0, 1, 0.55, 0.06, 0.06), 'dark', { panel: 0 });
        skin(b, bay(0.02, 0.56, 1, 0, C * 0.24), 'primary');
        skin(b, bay(0.68, 0.98, 1, 0, C * 0.16), 'primary');
        skin(b, bay(0.46, 0.55, 1.12, -0.03, C * 0.16), 'hazard', { panel: 0 });
        for (const t of [0.59, 0.62, 0.65]) skin(b, bay(t, t + 0.014, 0.96, 0.04, C * 0.18), 'steel', { panel: 0 });
        skin(b, bay(0.05, 0.4, 1.36, C * 0.2, C * 0.36), 'secondary', { panel: 1 });
        // Split flaps along the trailing edge.
        for (const [t0, t1] of [[0.05, 0.5], [0.7, 0.96]] as const) skin(b, [t0, t1].map((t) => ({ x: S * t, front: back(t) + C * 0.2, back: back(t) - 0.04, thick: T * 0.55 * (1 - t * 0.42) })), 'secondary', { panel: 1.2 });
        const lead = Math.atan2(front(0) - front(1), S) * 57.3, len = Math.hypot(S, front(0) - front(1));
        b.box([len * 0.96, T * 0.26, 0.09], { at: [S / 2, 0, (front(0) + front(1)) / 2 + 0.01], rot: [0, lead, 0], mat: 'steel', bevel: 0.02, panel: 0 });
        b.box([len * 0.4, 0.045, 0.05], { at: [S * 0.27, 0, front(0.27) + 0.05], rot: [0, lead, 0], mat: 'glow', bias: -0.4, bevel: 0, panel: 0 });
        b.group({ at: [S, 0, -p.sweep - C * 0.02] }, () => {
          // Tip nacelle: capacitor behind, long gun in front.
          b.loft([[0.5, 0], [0.3, 0.45], [-0.3, 0.45], [-0.5, 0], [-0.3, -0.45], [0.3, -0.45]], [[-C * 0.62, 0.16, 0.16], [-C * 0.4, 0.34, 0.38], [C * 0.3, 0.38, 0.42], [C * 0.52, 0.24, 0.26]], { axis: 'z', mat: 'frame', panel: 0 });
          b.cyl(0.2, 0.08, { axis: 'z', at: [0, 0, -C * 0.12], seg: 10, mat: 'gold', panel: 0 });
          if (p.guns) {
            barrel(b, 0.085, 1.9, { at: [0, 0, C * 0.44], rings: 3 });
            b.muzzle({ at: [0, 0, C * 0.44 + 1.96], shot: 'bolt', rate: 2.2, delay: s > 0 ? 0 : 0.22, size: 0.9, color: 'glow' });
          }
          b.cyl(0.1, 0.06, { axis: 'z', at: [0, 0, -C * 0.62], seg: 8, mat: 'glow', panel: 0 });
          strip(b, [C * 0.34, 0.05], { at: [0.19, 0, C * 0.08], rot: [0, 90, 0] });
          b.prism([[-C * 0.5, 0], [C * 0.05, 0], [-C * 0.3, 0.42], [-C * 0.6, 0.46]], 0.05, { axis: 'x', at: [0, 0.16, 0], scale: [1, s, 1], mat: 'primary', bevel: 0.015, panel: 0 });
        });
      });
    });
  },
});
