import { definePart, range, toggle, type V3 } from '#engine';
import { hand } from './_hand.ts';
import { armRig } from './_rig.ts';
import { horn } from './_shapes.ts';

export const relicArm = definePart({
  id: 'arm.relic',
  kind: 'arm',
  name: 'REVENANT',
  blurb: 'Two forearm bones, a caged nerve and far too much reach.',
  tags: ['relic'],
  stats: { mass: 4, armor: 6, mobility: 12, strength: 14, firepower: 8 },
  params: {
    length: range('Length', 0.8, 1.35, 1),
    ribs: range('Forearm ribs', 0, 7, 3),
    muscle: range('Muscle', 0.5, 1.6, 1),
    spur: range('Elbow spur', 0, 1.6, 0.9),
    nerve: toggle('Lit nerve', true),
  },
  build(b, p) {
    const up = 1.72 * p.length, low = 1.95 * p.length, m = p.muscle;
    armRig(b, {
      up,
      pauldron: 'pauldron.relic',
      shoulder: () => {
        b.sphere(0.27, { mat: 'white', panel: 0 });
        horn(b, [[-0.1, 0.24, 0.1], [0.18, 0.2, 0.22], [0.36, -0.08, 0.2], [0.34, -0.42, 0.06]], [0.04, 0.12, 0.13, 0.02], { mat: 'secondary', flat: 0.7 });
        horn(b, [[-0.1, 0.24, -0.1], [0.18, 0.2, -0.22], [0.36, -0.08, -0.2], [0.34, -0.42, -0.06]], [0.04, 0.12, 0.13, 0.02], { mat: 'secondary', flat: 0.7 });
      },
      upper: () => {
        horn(b, [[0, -0.05, 0], [0.03, -0.5, 0.03], [0.02, -up * 0.7, -0.01], [0, -up, 0]], [0.2, 0.12, 0.1, 0.17], { mat: 'white', seg: 8 });
        // Muscle bundles spiral round the bone and pinch into tendons.
        horn(b, [[0.12, -0.2, 0.1], [0.22, -0.6, 0.2], [0.12, -up * 0.75, 0.14], [0.04, -up + 0.06, 0.12]], [0.07, 0.19 * m, 0.1 * m, 0.03], { mat: 'primary', flat: 0.8 });
        horn(b, [[0.1, -0.2, -0.12], [0.16, -0.66, -0.2], [0.1, -up * 0.78, -0.15], [0.02, -up + 0.04, -0.12]], [0.07, 0.2 * m, 0.09 * m, 0.03], { mat: 'secondary', flat: 0.8 });
        horn(b, [[-0.08, -0.24, 0.02], [-0.15, -0.6, 0.06], [-0.1, -up * 0.8, 0]], [0.06, 0.14 * m, 0.02], { mat: 'secondary' });
        horn(b, [[0.24, -0.5, 0], [0.32, -0.86, -0.02], [0.16, -up + 0.1, 0]], [0.03, 0.1 * m, 0.03], { mat: 'primary', bias: 0.5 });
      },
      fore: () => {
        b.sphere(0.2, { mat: 'white', panel: 0, squash: [1.25, 1, 1] });
        b.cyl(0.1, 0.56, { axis: 'x', mat: 'gold', seg: 8, bevel: 0.03, panel: 0 });
        if (p.spur > 0.05) horn(b, [[0, 0, -0.08], [0, 0.14 * p.spur, -0.36 * p.spur], [0, 0.52 * p.spur, -0.6 * p.spur]], [0.14, 0.09, 0.004], { mat: 'white', seg: 6 });
        // Radius and ulna bow apart around the nerve.
        horn(b, [[0.1, -0.06, 0.02], [0.24, -0.55, 0.1], [0.18, -low * 0.72, 0.08], [0.07, -low + 0.04, 0.02]], [0.12, 0.085, 0.07, 0.1], { mat: 'white', seg: 7 });
        horn(b, [[-0.08, -0.06, -0.04], [-0.16, -0.55, -0.08], [-0.12, -low * 0.72, -0.07], [-0.05, -low + 0.04, -0.02]], [0.12, 0.075, 0.06, 0.09], { mat: 'white', seg: 7, bias: -0.4 });
        horn(b, [[0.02, -0.12, -0.12], [0.06, -0.5, -0.24], [0.02, -low * 0.62, -0.16], [0, -low + 0.12, -0.05]], [0.05, 0.17 * m, 0.08 * m, 0.02], { mat: 'primary', flat: 0.8 });
        if (p.nerve) {
          b.tube([[0.02, -0.18, 0.02], [0.05, -0.6, 0.04], [0.02, -low * 0.7, 0.02], [0.01, -low + 0.12, 0]], 0.05, { mat: 'energy', panel: 0, seg: 5 });
          b.flare({ at: [0.05, -0.62, 0.08], r: 0.3, color: 'energy' });
        } else b.tube([[0.02, -0.18, 0.02], [0.05, -0.6, 0.04], [0.01, -low + 0.12, 0]], 0.05, { mat: 'dark', panel: 0, seg: 5 });
        // Rib cage: open toward the front so the nerve shows between the bars.
        for (let i = 0; i < p.ribs; i++) {
          const t = p.ribs > 1 ? i / (p.ribs - 1) : 0.4, y = -0.34 - t * (low * 0.55), R = 0.42 - t * 0.13;
          const at = (deg: number, k: number, dy: number): V3 => [Math.cos(deg * 0.01745) * R * k + 0.02, y + dy, Math.sin(deg * 0.01745) * R * k];
          horn(b, [at(200, 0.8, 0.1), at(268, 1, 0.12), at(330, 1.05, 0.04), at(385, 1.05, -0.07), at(436, 0.98, -0.2)], [0.04, 0.09, 0.1, 0.08, 0.004], { mat: 'primary', seg: 5, steps: 3, bias: 0.4 });
        }
        b.sphere(0.13, { at: [0, -low + 0.04, 0], mat: 'joint', panel: 0, squash: [1.2, 0.7, 1.2] });
        b.socket('forearm', { at: [0.42, -0.74, 0], accepts: 'forearm', label: 'Forearm mount' });
        b.group({ at: [0, -low, 0] }, () => hand(b, { size: 1.22, claw: true, plate: 'white' }));
      },
    });
  },
});
