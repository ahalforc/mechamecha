import { definePart, range, toggle, type V2 } from '#engine';
import { horn } from '../arms/_shapes.ts';
import { membrane, smoothOutline } from './_membrane.ts';

export const butterflyWing = definePart({
  id: 'wing.butterfly',
  kind: 'wing',
  name: 'MOONLIGHT MORPHO',
  blurb: 'Surplus reactor output, shed as wings. Pretty from a safe distance.',
  tags: ['seraph', 'relic'],
  stats: { mass: 1, thrust: 42, power: -30, mobility: 18 },
  params: {
    span: range('Upper span', 1.4, 4, 2.9),
    lower: range('Lower wing', 0, 1.4, 0.85),
    lift: range('Lift', -30, 24, -4, 1),
    veins: range('Veins', 4, 16, 9),
    eyes: toggle('Eyespots', true),
    spars: toggle('Beam spars', true),
  },
  build(b, p) {
    const S = p.span, W = p.lower * S;
    b.joint('wingYaw', { axis: 'y', min: -50, max: 80, rest: 4, deploy: 0, sway: [9, 0.24, 0], label: 'Wing beat' }, () => {
      // Emitter: small dark hub with claws gripping the root of the light.
      b.sphere(0.17, { mat: 'joint', panel: 0 });
      b.lathe([[0.2, -0.05], [0.24, 0.02], [0.14, 0.14], [0.08, 0.16]], { at: [0.08, 0, 0], rot: [0, 0, -90], seg: 10, mat: 'secondary', panel: 0 });
      b.joint('upper', { axis: 'z', min: -40, max: 50, rest: p.lift, deploy: p.lift + 8, sway: [2.5, 0.24, 0.12], label: 'Upper wing' }, () => {
        const up: V2[] = [[0.3 * S, 0.5 * S], [0.62 * S, 0.88 * S], [0.98 * S, 0.98 * S], [1.04 * S, 0.7 * S], [0.86 * S, 0.34 * S], [0.78 * S, 0.12 * S], [0.5 * S, -0.02 * S], [0.12, -0.08]];
        membrane(b, [[0.1, 0.02], ...smoothOutline(up)], { veins: p.veins, color: 'glow' });
        membrane(b, [[0.1, 0.02], ...smoothOutline(up.map(([x, y]) => [x * 0.62 + 0.06, y * 0.62 + 0.03] as const))], { at: [0, 0, -0.07], veins: p.veins * 0.6, color: 'energy', dim: 0.42 });
        horn(b, [[0.05, 0.04, 0], [0.26 * S, 0.46 * S, 0.03], [0.6 * S, 0.88 * S, 0.02], [0.99 * S, 1.0 * S, 0]], [0.08, 0.055, 0.035, 0.004], { mat: 'white', seg: 6 });
        horn(b, [[0.1, 0.0, 0], [0.34 * S, 0.24 * S, 0.02], [0.66 * S, 0.42 * S, 0]], [0.06, 0.04, 0.004], { mat: 'secondary', seg: 5 });
        if (p.spars) b.beam({ at: [0.18, 0.12, 0.02], rot: [-42, 90, 0], r: 0.022, len: S * 0.95, color: 'energy' });
        if (p.eyes) { b.halo({ at: [0.78 * S, 0.7 * S, 0.03], r: 0.13 * S, w: 0.06, color: 'energy', speed: 0.3 }); b.flare({ at: [0.78 * S, 0.7 * S, 0.03], r: 0.12 * S, color: 'energy' }); }
      });
      if (p.lower > 0.05) b.joint('lower', { at: [0, 0, -0.1], axis: 'z', min: -50, max: 40, rest: 0, deploy: -9, sway: [2.5, 0.24, 0.3], label: 'Lower wing' }, () => {
        const lo: V2[] = [[0.3 * W, 0.0], [0.72 * W, -0.06 * W], [0.8 * W, -0.36 * W], [0.62 * W, -0.62 * W], [0.7 * W, -1.12 * W], [0.5 * W, -0.92 * W], [0.28 * W, -0.56 * W], [0.05, -0.14]];
        membrane(b, [[0.08, -0.02], ...smoothOutline(lo)], { veins: p.veins * 0.8, color: 'glow', dim: 0.9 });
        horn(b, [[0.05, -0.04, 0], [0.3 * W, -0.32 * W, 0.02], [0.5 * W, -0.66 * W, 0], [0.7 * W, -1.12 * W, 0]], [0.065, 0.04, 0.03, 0.004], { mat: 'white', seg: 6 });
      });
      b.motes({ at: [S * 0.4, 0, -0.2], r: S * 0.5, n: 14, color: 'energy', rise: -0.5 });
    });
  },
});
