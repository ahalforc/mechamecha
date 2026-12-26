import { definePart, range, toggle, type V2 } from '#engine';
import { horn, lerp } from '../arms/_shapes.ts';

export const dragonWing = definePart({
  id: 'wing.dragon',
  kind: 'wing',
  name: 'WYVERN',
  blurb: 'Five long fingers and a hide of overlapping plate. It folds when it sulks.',
  tags: ['relic', 'oni'],
  stats: { mass: 5, thrust: 18, mobility: 12, armor: 8 },
  params: {
    span: range('Finger length', 1.4, 3.6, 2.6),
    fingers: range('Fingers', 3, 6, 5),
    arm: range('Arm length', 0.6, 1.5, 1),
    hide: range('Membrane', 0, 1, 0.9),
    claw: toggle('Thumb claw', true),
  },
  build(b, p) {
    const n = p.fingers, A = p.arm;
    b.joint('wingYaw', { axis: 'y', min: -40, max: 80, rest: 6, deploy: 2, sway: [2, 0.15, 0], label: 'Wing sweep' }, () => {
      b.sphere(0.2, { mat: 'joint', panel: 0 });
      b.joint('wingRoll', { axis: 'z', min: -70, max: 60, rest: -6, deploy: 6, sway: [2, 0.19, 0.1], label: 'Wing lift' }, () => {
        // Humerus, elbow, forearm.
        const wrist: V2 = [1.12 * A, 0.92 * A];
        horn(b, [[0, 0, 0], [0.4 * A, 0.12 * A, -0.06], [0.66 * A, 0.14 * A, -0.06]], [0.15, 0.1, 0.13], { mat: 'white', seg: 8 });
        horn(b, [[0.05, -0.1, -0.04], [0.34 * A, -0.1, -0.1], [0.62 * A, 0.02, -0.08]], [0.06, 0.13, 0.03], { mat: 'secondary', seg: 7 });
        horn(b, [[0.62 * A, 0.1 * A, -0.06], [0.98 * A, 0.5 * A, -0.04], [wrist[0], wrist[1], 0]], [0.13, 0.085, 0.13], { mat: 'white', seg: 8 });
        horn(b, [[0.7 * A, 0.06 * A, -0.1], [0.98 * A, 0.36 * A, -0.12], [wrist[0], wrist[1] - 0.1, -0.04]], [0.05, 0.12, 0.03], { mat: 'primary', seg: 7 });
        horn(b, [[0.62 * A, 0.06 * A, -0.1], [0.68 * A, -0.1, -0.3], [0.6 * A, -0.44, -0.46]], [0.09, 0.06, 0.004], { mat: 'white', seg: 6 });
        b.sphere(0.15, { at: [wrist[0], wrist[1], 0], mat: 'gold', panel: 0, seg: 10, rows: 6 });
        if (p.claw) horn(b, [[wrist[0], wrist[1], 0], [wrist[0] - 0.02, wrist[1] + 0.42, 0.14], [wrist[0] - 0.3, wrist[1] + 0.76, 0.3]], [0.1, 0.08, 0.004], { mat: 'white', seg: 6, crease: 35 });
        const len = (i: number) => p.span * [1, 1.02, 0.92, 0.78, 0.66, 0.56][i]!;
        const rest = (i: number) => 66 - i * (104 / n), open = (i: number) => 84 - i * (172 / n);
        for (let i = 0; i < n; i++) {
          const L = len(i), next = len(Math.min(n - 1, i + 1)) * (i === n - 1 ? 0.8 : 1), gap = 172 / n * 1.04;
          b.joint(`finger${i}`, { at: [wrist[0], wrist[1], -0.045 * i], axis: 'z', min: -160, max: 130, rest: rest(i), deploy: open(i), sway: [1.3, 0.22, i * 0.1], hidden: i > 0, label: 'Lead finger' }, () => {
            // Bone lies along +X, arched so the tips hook down.
            horn(b, [[0, 0, 0], [L * 0.36, 0.1 * L, 0], [L * 0.74, 0.08 * L, 0], [L, -0.06 * L, 0]], [0.09, 0.065, 0.045, 0.005], { mat: 'white', seg: 6, crease: 40 });
            b.sphere(0.075, { at: [L * 0.4, 0.105 * L, 0], mat: 'gold', panel: 0, seg: 8, rows: 5 });
            if (p.hide < 0.05) return;
            // Membrane in three plates per bay, each lapping under the last.
            const own = (t: number): V2 => [L * t, L * 0.36 * t * (1 - t) - 0.06 * L * t * t];
            const far = (t: number): V2 => { const a = -gap * Math.PI / 180, q: V2 = [next * t, next * 0.36 * t * (1 - t) - 0.06 * next * t * t]; return [q[0] * Math.cos(a) - q[1] * Math.sin(a), q[0] * Math.sin(a) + q[1] * Math.cos(a)]; };
            const mix = (t: number, u: number, sag: number): V2 => { const a = own(t), c = far(t), s = 1 - sag * Math.sin(Math.PI * u); return [lerp(a[0], c[0], u) * s, lerp(a[1], c[1], u) * s]; };
            const bays: [number, number][] = [[0.1, 0.42], [0.4, 0.7], [0.68, 0.98]];
            bays.forEach(([t0, t1], k) => {
              const k1 = t0 + (t1 - t0) * (k === 2 ? p.hide : 1);
              const pts: V2[] = [];
              for (let j = 0; j <= 6; j++) pts.push(mix(t0, j / 6, 0.08));
              for (let j = 6; j >= 0; j--) pts.push(mix(k1, j / 6, k === 2 ? 0.27 : 0.1));
              b.prism(pts, 0.03, { at: [0, 0, -0.03 - k * 0.012], mat: k === 1 ? 'secondary' : 'tertiary', bias: k === 0 ? -0.8 : k === 2 ? 0.2 : 0, bevel: 0.008, panel: 0.6 });
            });
          });
        }
      });
    });
  },
});
