import { definePart, range, toggle, type V2 } from '#engine';
import { lerp, horn, type Knot } from '../_shape.ts';
import { wingRig } from './_rig.ts';

export const batWing = definePart({
  id: 'wing.bat', kind: 'wing', name: 'FUNERAL AWNING',
  blurb: 'Shade for nine blocks. It is not a kindness.',
  tags: ['saurian', 'gale'],
  stats: { mass: 10, fury: 6, speed: 26, dread: 8 },
  params: { span: range('Span', 0.7, 1.35, 1), fingers: range('Fingers', 3, 5, 4), torn: range('Torn', 0.05, 0.5, 0.2), claw: toggle('Thumb claw', true) },
  build(b, p) {
    const s = p.span, n = p.fingers;
    wingRig(b, () => {
      const wrist: V2 = [6.2 * s, 3.8 * s];
      horn(b, [[0, 0, 0, 1.0], [2.0 * s, -0.4, -0.4, 0.85], [3.6 * s, 0.2, -0.5, 0.62]], { mat: 'secondary', steps: 2 });
      horn(b, [[3.5 * s, 0.1, -0.5, 0.7], [5.0 * s, 2.0 * s, -0.4, 0.5], [wrist[0], wrist[1], 0, 0.56]], { mat: 'primary', steps: 2 });
      b.sphere(0.8, { at: [3.6 * s, 0.1, -0.5], mat: 'tertiary' });
      b.sphere(0.72, { at: [wrist[0], wrist[1], 0], mat: 'tertiary' });
      if (p.claw) horn(b, [[wrist[0], wrist[1], 0, 0.5], [wrist[0] - 0.2, wrist[1] + 1.4, 0.7, 0.36], [wrist[0] - 1.2, wrist[1] + 2.4, 1.6, 0.03]], { mat: 'white', steps: 2 });
      // Skin between the body and the last finger hangs from the arm.
      const last = -118;
      const len = (i: number) => s * (9.6 - i * 1.1);
      b.joint('wingFold', { at: [wrist[0], wrist[1], 0], axis: 'z', min: -30, max: 90, rest: 0, label: 'Wing fold' }, () => {
        const heading = (i: number) => ((36 + (last - 36) * (i / (n - 1))) * Math.PI) / 180;
        const at = (i: number, t: number): V2 => { const a = heading(i) + Math.sin(t * 2.6) * 0.16, l = len(i) * t; return [Math.cos(a) * l, Math.sin(a) * l]; };
        for (let i = 0; i < n; i++) {
          horn(b, [0, 0.34, 0.7, 1].map((t): Knot => { const [x, y] = at(i, t); return [x, y, -0.06 * i, lerp(0.42, 0.04, t)]; }), { mat: i ? 'white' : 'primary', seg: 6, steps: 2 });
          if (i === n - 1) break;
          const mid = (t: number, u: number, sag: number): V2 => { const q = at(i, t), r = at(i + 1, t), k = 1 - sag * Math.sin(Math.PI * u); return [lerp(q[0], r[0], u) * k, lerp(q[1], r[1], u) * k]; };
          for (const [t0, t1, m, sag] of [[0.05, 0.5, 'tertiary', 0.02], [0.48, 0.97, i % 2 ? 'hazard' : 'secondary', p.torn]] as const) {
            const pts: V2[] = [];
            for (let j = 0; j <= 6; j++) pts.push(mid(t0, j / 6, 0));
            for (let j = 6; j >= 0; j--) pts.push(mid(t1, j / 6, sag));
            b.prism(pts, 0.14, { at: [0, 0, -0.1 - i * 0.05], mat: m, bevel: 0.03 });
          }
        }
      });
      const e = ((last + 4) * Math.PI) / 180, tip: V2 = [wrist[0] + Math.cos(e) * len(n - 1) * 0.86, wrist[1] + Math.sin(e) * len(n - 1) * 0.86];
      b.prism([[0.2, -0.4], [2.0 * s, -0.5], [3.6 * s, 0], [5.0 * s, 1.9 * s], wrist, tip, [tip[0] * 0.55, tip[1] * 0.42], [0.3, -2.6 * s]], 0.14, { at: [0, 0, -0.34], mat: 'tertiary', bevel: 0.03, bias: -0.5 });
    });
  },
});
