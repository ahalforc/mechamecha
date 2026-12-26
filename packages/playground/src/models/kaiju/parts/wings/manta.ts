import { definePart, range, toggle } from '#engine';
import { lerp, horn } from '../_shape.ts';
import { wingRig } from './_rig.ts';

export const mantaWing = definePart({
  id: 'wing.manta', kind: 'wing', name: 'SPRING TIDE',
  blurb: 'Not made for air. The air has been informed.',
  tags: ['abyssal', 'gale'],
  stats: { mass: 8, hide: 6, speed: 20 },
  params: { span: range('Span', 0.7, 1.4, 1), chord: range('Chord', 0.7, 1.4, 1), lit: toggle('Lit rim', true) },
  build(b, p) {
    const S = 11 * p.span, C = p.chord, n = 5;
    wingRig(b, () => {
      // Five strips, each hinged on the one before, so a wave runs out to the tip.
      const edge = (t: number): readonly [number, number] => [(3.0 - t * 1.4 + Math.sin(t * 3) * 1.4) * C, (-4.4 + t * 5.6) * C * (1 - t * 0.12)];
      const strip = (i: number) => b.joint(`ripple${i}`, { at: [i ? S / n : 0, 0, 0], axis: 'y', min: -30, max: 30, rest: i ? 3 : 0, sway: [5, 0.24, -i * 0.12], hidden: true }, () => {
        const t0 = i / n, t1 = (i + 1) / n, w = S / n, [a0, c0] = edge(t0), [a1, c1] = edge(Math.min(0.98, t1));
        b.prism([[-0.15, c0], [w * 1.04, i === n - 1 ? a1 - 0.5 : c1], [w * 1.04, a1], [-0.15, a0]], 0.9 * (1 - t0) + 0.18, { mat: i % 2 ? 'secondary' : 'primary', bevel: 0.08 });
        b.prism([[0, a0 - 0.9], [w, a1 - 0.8], [w, a1 + 0.12], [0, a0 + 0.12]], 1.2 * (1 - t0) + 0.26, { mat: 'tertiary', bevel: 0.1 });
        if (p.lit) { b.tube([[0, a0 + 0.16, 0], [w, a1 + 0.16, 0]], 0.13, { mat: 'glow', seg: 5 }); b.sphere(0.3 - i * 0.03, { at: [w * 0.5, lerp(a0, c0, 0.55), 0.5 * (1 - t0) + 0.1], squash: [1, 1, 0.4], mat: 'glow', seg: 8, rows: 5 }); }
        if (i < n - 1) strip(i + 1);
        else horn(b, [[w, a1 - 0.3, 0, 0.3], [w + 1.6, a1 + 0.6, -0.2, 0.03]], { mat: 'white', seg: 5 });
      });
      strip(0);
      b.sphere(1.1, { mat: 'primary' });
    });
  },
});
