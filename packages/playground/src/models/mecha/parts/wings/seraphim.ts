import { definePart, range, toggle, type PartBuilder, type Slot } from '#engine';
import { horn, lerp } from '../arms/_shapes.ts';

/** One plate feather along +Y: slab vane, gilt quill, notched tip. */
function quill(b: PartBuilder, L: number, w: number, mat: Slot, o: { rachis?: boolean; bias?: number } = {}) {
  b.prism([[-w * 0.3, 0], [w * 0.3, 0], [w * 0.62, L * 0.2], [w * 0.56, L * 0.72], [w * 0.2, L], [w * 0.02, L * 0.92], [-w * 0.18, L * 0.95], [-w * 0.42, L * 0.7], [-w * 0.46, L * 0.2]], 0.06, { mat, bevel: 0.022, panel: 0, ...(o.bias !== undefined ? { bias: o.bias } : {}) });
  if (o.rachis) b.box([w * 0.12, L * 0.82, 0.1], { at: [w * 0.05, L * 0.45, 0], taper: [0.3, 0.7], mat: 'gold', bevel: 0.01, panel: 0 });
}

export const seraphimWing = definePart({
  id: 'wing.seraphim',
  kind: 'wing',
  name: 'EMPYREAN',
  blurb: 'Three ranks of plate feathers on one arm. Folded, a cloak. Open, a verdict.',
  tags: ['seraph', 'oni'],
  stats: { mass: 7, thrust: 40, armor: 10, mobility: 10 },
  params: {
    span: range('Span', 0.7, 1.4, 1),
    primaries: range('Primaries', 4, 9, 7),
    secondaries: range('Secondaries', 2, 8, 5),
    fold: range('Fold at rest', 0, 1, 0.45),
    quills: toggle('Gilt quills', true),
    light: toggle('Lit arm', true),
  },
  build(b, p) {
    const S = p.span, f = p.fold;
    b.joint('wingYaw', { axis: 'y', min: -40, max: 80, rest: 4 + f * 10, deploy: 2, sway: [1.6, 0.14, 0], label: 'Wing sweep' }, () => {
      b.sphere(0.22, { mat: 'joint', panel: 0 });
      b.joint('armLift', { axis: 'z', min: -50, max: 80, rest: 44, deploy: 34, sway: [1.4, 0.16, 0.1], label: 'Wing arm' }, () => {
        const A = 1.05 * S;
        horn(b, [[0, 0, 0], [A * 0.5, 0.08, 0], [A, 0, 0]], [0.17, 0.13, 0.16], { mat: 'white', seg: 8 });
        // Coverts over the upper arm.
        for (let i = 0; i < 3; i++) b.group({ at: [A * (0.16 + i * 0.3), 0.03, 0.13 - i * 0.012], rot: [0, 0, -138 - i * 6] }, () => quill(b, 0.78 * S, 0.36, i % 2 ? 'secondary' : 'primary'));
        b.joint('wrist', { at: [A, 0, 0], axis: 'z', min: -120, max: 60, rest: lerp(8, 34, f), deploy: 2, label: 'Wing wrist' }, () => {
          const B = 0.95 * S;
          horn(b, [[0, 0, 0], [B * 0.5, 0.09, 0], [B, 0, 0]], [0.16, 0.12, 0.13], { mat: 'white', seg: 8 });
          b.prism([[-0.12, 0.02], [0.1, 0.24], [B * 0.7, 0.22], [B + 0.3, 0.02], [B * 0.8, -0.08], [0, -0.12]], 0.3, { mat: 'primary', bevel: 0.07, circuit: 0.8 });
          if (p.light) b.box([B * 0.7, 0.05, 0.34], { at: [B * 0.5, 0.1, 0], mat: 'glow', bevel: 0.01, panel: 0 });
          const n = p.primaries, m = p.secondaries;
          // Primaries fan from the tip of the arm.
          for (let i = 0; i < n; i++) {
            const t = i / (n - 1), L = S * lerp(3.0, 1.9, t ** 1.2);
            const open = lerp(34, -78, t), shut = lerp(-52, -98, t);
            b.joint(`primary${i}`, { at: [B * lerp(1, 0.62, t), 0.02, -0.03 - i * 0.04], axis: 'z', min: -180, max: 120, rest: lerp(open, shut, f), deploy: open + 6, sway: [1.1, 0.2, i * 0.07], hidden: true }, () => {
              b.group({ rot: [0, 0, -90] }, () => quill(b, L, 0.44, i % 2 ? 'white' : 'white', { rachis: p.quills, bias: i % 2 ? -0.7 : 0.1 }));
            });
          }
          for (let i = 0; i < m; i++) {
            const t = m > 1 ? i / (m - 1) : 0, L = S * lerp(1.75, 1.35, t);
            b.joint(`secondary${i}`, { at: [lerp(B * 0.62, -A * 0.6, t), -0.02, -0.02 + 0.02 * (i % 2) + 0.03], axis: 'z', min: -180, max: 60, rest: lerp(lerp(-74, -112, t), lerp(-98, -118, t), f), deploy: lerp(-70, -116, t), sway: [1.2, 0.2, 0.4 + i * 0.07], hidden: true }, () => {
              b.group({ rot: [0, 0, -90] }, () => quill(b, L, 0.42, i % 2 ? 'primary' : 'secondary', { rachis: p.quills }));
            });
          }
          // Front rank.
          for (let i = 0; i < 4; i++) b.group({ at: [B * (0.98 - i * 0.29), 0.02, 0.15 - i * 0.012], rot: [0, 0, -112 - i * 14] }, () => quill(b, (0.98 - i * 0.07) * S, 0.38, i % 2 ? 'secondary' : 'tertiary'));
        });
      });
    });
  },
});
