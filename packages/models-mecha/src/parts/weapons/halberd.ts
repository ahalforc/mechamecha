import { definePart, range, toggle } from '#engine';
import { edge, grip, sample, slash, type Cut } from './_kit.ts';

export const halberd = definePart({
  id: 'weapon.halberd',
  kind: 'weapon',
  name: 'GATEKEEPER',
  blurb: 'Point for the first one, axe for the second, hook for whoever tries to leave.',
  tags: ['fenrir', 'seraph', 'oni', 'blade'],
  stats: { mass: 6, firepower: 38, armor: 2 },
  params: {
    haft: range('Haft', 2.2, 5.2, 3.7),
    point: range('Point', 0.8, 2.4, 1.6),
    axe: range('Axe', 0, 1.7, 1),
    hook: range('Hook', 0, 1.6, 0.9),
    pennant: toggle('Pennant', true),
    lit: toggle('Lit edges', true),
  },
  build(b, p) {
    const H = p.haft, P = p.point, a = p.axe;
    b.cyl(0.06, H + 1.7, { axis: 'z', at: [0, 0, (H - 1.7) / 2], mat: 'secondary', seg: 8, panel: 0 });
    grip(b, -0.44, 0.44, { mat: 'dark', band: 'gold', r: 0.078 });
    b.row(3, [0, 0, 0.5], () => b.torus(0.075, 0.025, { axis: 'z', at: [0, 0, H * 0.6], mat: 'gold', seg: 10, tube: 4, panel: 0 }));
    b.lathe([[0.075, -1.6], [0.12, -1.72], [0.1, -1.86], [0.01, -2.2]], { axis: 'z', seg: 8, mat: 'steel', panel: 0 });
    // Socket and langets.
    b.loft([[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]], [[H - 0.5, 0.15, 0.15], [H - 0.2, 0.24, 0.28], [H + 0.3, 0.22, 0.26], [H + 0.5, 0.14, 0.16]], { axis: 'z', mat: 'primary', panel: 0 });
    b.mirror(() => b.box([0.04, 0.07, 1.0], { at: [0.075, 0, H - 0.8], mat: 'gold', bevel: 0.012, panel: 0 }));
    // Point.
    b.group({ at: [0, 0, H + 0.4], rot: [90, 0, 0] }, () => b.blade([[0, -0.09, 0.09, 0.12], [P * 0.24, -0.2, 0.2, 0.13], [P * 0.7, -0.1, 0.1, 0.08], [P, -0.004, 0.004, 0.01]], { mat: 'steel', panel: 0, bias: 0.4 }));
    if (p.lit) b.box([0.03, 0.05, P * 0.5], { at: [0, 0, H + 0.4 + P * 0.36], mat: 'glow', bevel: 0.01, panel: 0, scale: [2.6, 1, 1] });
    // Axe blade: a crescent hanging on two arms, on the side that leads.
    if (a > 0.05) {
      b.prism([[H - 0.16, -0.06], [H + 0.2, -0.06], [H + 0.34 * a, -0.5 * a], [H - 0.3 * a, -0.5 * a]], 0.1, { axis: 'x', mat: 'primary', bevel: 0.03, panel: 0 });
      // The path runs back toward the hand, so the sharp side is outward: mirrored edge.
      edge(b, sample(10, (t): Cut => { const f = 1 - t * 2, k = 1 - Math.abs(f) ** 2.4; return [H + 0.04 + f * 0.86 * a, -0.62 * a + 0.32 * a * f * f, 0.24 * a * k + 0.01, 0.16 * a * k + 0.01, 0.13 * k + 0.012]; }).reverse(), { mat: 'steel', bias: 0.4, ridge: 0.6, flat: 0.12, spine: 0.4 });
      if (p.lit) edge(b, sample(10, (t): Cut => { const f = (1 - t * 2) * 0.86, k = 1 - Math.abs(f) ** 2.4; return [H + 0.04 + f * 0.86 * a, -0.62 * a + 0.32 * a * f * f, 0.24 * a * k + 0.016, -0.2 * a * k, 0.04]; }).reverse(), { mat: 'glow', bias: -0.6, ridge: 0.9, spine: 1 });
    }
    if (p.hook > 0.05) edge(b, sample(7, (t): Cut => [H + 0.06 - 0.42 * p.hook * t * t, 0.08 + 0.86 * p.hook * t, 0.15 * (1 - t) + 0.004, 0.13 * (1 - t) + 0.004, 0.12 * (1 - t) + 0.01]), { mat: 'steel', ridge: 0.5, spine: 0.4 });
    if (p.pennant) b.joint('pennant', { at: [0, 0.05, H - 0.62], axis: 'x', min: -90, max: 90, rest: -10, sway: [12, 0.5, 0], hidden: true }, () => {
      b.prism([[0, 0], [-0.32, 0.02], [-0.9, -0.5], [-0.5, -0.42], [-0.5, -0.86], [-0.06, -0.3]], 0.02, { axis: 'x', mat: 'tertiary', bevel: 0, panel: 0 });
    });
    slash(b, H + 0.4 + P, p.lit ? 'glow' : 'energy', 'spear');
  },
});
