import { definePart, range, toggle, type V3 } from '#engine';
import { alongV3, horn } from '../arms/_shapes.ts';

export const relicPack = definePart({
  id: 'backpack.relic',
  kind: 'backpack',
  name: 'LEVIATHAN SPINE',
  blurb: "A whole spine with ribs, worn as a pack. Someone else's backbone, still conducting.",
  tags: ['relic'],
  stats: { mass: 5, thrust: 24, output: 20 },
  params: {
    vertebrae: range('Vertebrae', 5, 12, 8),
    spines: range('Dorsal spines', 0.3, 2, 1),
    arch: range('Arch', 0.4, 1.6, 1),
    ribs: range('Rib pairs', 0, 5, 4),
    reach: range('Rib reach', 0.5, 1.6, 1),
    lit: toggle('Lit marrow', true),
  },
  build(b, p) {
    const n = p.vertebrae, k = p.arch;
    // Spine curve: tucks into the waist, bows away from the back, hooks over the head.
    const curve: V3[] = [[0, -1.35, -0.12], [0, -0.6, -0.3 * k], [0, 0.3, -0.52 * k], [0, 1.2, -0.62 * k], [0, 2.05, -0.3 * k]];
    b.box([0.6, 0.9, 0.3], { at: [0, 0.05, -0.12], mat: 'frame', bevel: 0.1 });
    horn(b, curve, [0.08, 0.17, 0.2, 0.15, 0.05], { mat: 'dark', seg: 8 });
    if (p.lit) horn(b, curve.map(([x, y, z]) => [x, y, z - 0.09] as const), [0.05, 0.13, 0.15, 0.11, 0.03], { mat: 'energy', seg: 6 });
    b.mirror(() => {
      horn(b, [[0.16, -0.9, -0.1], [0.36, -0.2, -0.3], [0.42, 0.5, -0.4], [0.2, 1.1, -0.42]], [0.05, 0.17, 0.19, 0.03], { mat: 'secondary', seg: 8 });
      horn(b, [[0.32, -0.6, -0.06], [0.56, 0.1, -0.22], [0.6, 0.6, -0.28], [0.44, 0.92, -0.24]], [0.05, 0.13, 0.15, 0.04], { mat: 'primary', seg: 8 });
    });
    const vertebra = (i: number) => {
      const t = i / (n - 1), c = alongV3(curve, t), d = alongV3(curve, Math.min(1, t + 0.03)), e = alongV3(curve, Math.max(0, t - 0.03));
      const lean = Math.atan2(d[2] - e[2], d[1] - e[1]) * 57.3, s = 0.62 + 0.55 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.08));
      b.group({ at: c, rot: [lean, 0, 0], scale: s }, () => {
        b.loft([[-0.5, -0.2], [-0.24, -0.5], [0.24, -0.5], [0.5, -0.2], [0.34, 0.4], [-0.34, 0.4]], [[-0.1, 0.46, 0.46], [-0.05, 0.6, 0.6], [0.05, 0.6, 0.6], [0.1, 0.46, 0.46]], { mat: 'white', panel: 0, crease: 40 });
        b.mirror(() => horn(b, [[0.18, 0, -0.06], [0.44, 0.03, -0.12], [0.62, 0.2, -0.2]], [0.12, 0.08, 0.01], { mat: 'white', seg: 6 }));
        const L = p.spines * (0.55 + 0.75 * Math.sin(Math.PI * t));
        horn(b, [[0, 0, -0.18], [0, 0.06, -0.26 - 0.3 * L], [0, 0.42 * L, -0.3 - 0.62 * L], [0, 0.96 * L, -0.3 - 0.66 * L]], [0.14, 0.1, 0.07, 0.004], { mat: 'white', seg: 6, side: [1, 0, 0], flat: 1.3, crease: 35 });
      });
    };
    for (let i = 0; i < n; i++) vertebra(i);
    if (p.lit) b.flare({ at: [0, 0.4, -0.62 * k - 0.2], r: 0.5, color: 'energy' });
    b.mirror((s) => {
      for (let i = 0; i < p.ribs; i++) {
        // The upper pairs arch over the shoulders like a hand closing, the lower ones hug the waist.
        const y = 0.95 - i * 0.36, L = p.reach * (1.15 - i * 0.14), up = Math.max(-0.1, 1.15 - i * 0.55) * L;
        b.joint(`rib${i}${s}`, { at: [0.14, y, -0.42 * k], axis: 'y', min: -40, max: 40, rest: 0, deploy: 16, sway: [1.5, 0.28, i * 0.13], hidden: true }, () => {
          horn(b, [[0, 0, 0], [0.55 * L, 0.3 + up * 0.55, -0.18], [1.25 * L, 0.14 + up, -0.1], [1.72 * L, up * 0.7 - 0.45 * L, 0.12]], [0.1, 0.11, 0.09, 0.004], { mat: 'white', seg: 6, bias: -0.4 * i });
        });
      }
      b.sphere(0.17, { at: [0.52, 0.3, -0.46], mat: 'joint', panel: 0 });
      b.socket(`wing.${s}`, { at: [0.6, 0.34, -0.52], accepts: 'wing', label: `Wing ${s}`, default: 'wing.dragon' });
    });
    b.flame({ at: [0, -0.7, -0.44 * k], rot: [-50, 0, 0], r: 0.16, len: 1.6, color: 'energy' });
  },
});
