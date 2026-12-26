import { choice, definePart, range, toggle, type Decal, type V2 } from '#engine';
import { horn } from '../weapons/_kit.ts';

export const banner = definePart({
  id: 'mount.banner',
  kind: 'mount',
  name: 'HOUSE COLOURS',
  blurb: 'Small war flag on a shoulder pole. The kevlar is there because everyone shoots at it first.',
  tags: ['oni'],
  stats: { mass: 1, armor: 2, mobility: 1 },
  params: {
    pole: range('Pole height', 1.4, 4, 2.6),
    drop: range('Banner drop', 0.6, 3, 1.9),
    width: range('Banner width', 0.4, 1.2, 0.72),
    wind: range('Wind', 0, 2, 1),
    mark: choice('Mark', ['mask', 'scales', 'kanji', 'emblem', 'number'], 'mask'),
    split: toggle('Swallowtail', true),
  },
  build(b, p) {
    const H = p.pole, w = p.width, n = 6, seg = p.drop / n, z = 0.1;
    // Socket boot and lacquered pole, leaning back a little.
    b.box([0.4, 0.22, 0.46], { at: [0, 0.05, 0], taper: [0.7, 0.7], mat: 'primary', bevel: 0.05, panel: 0 });
    b.cyl(0.14, 0.34, { at: [0, 0.24, 0], r2: 0.1, mat: 'gold', seg: 8, bevel: 0.03, panel: 0 });
    b.joint('lean', { at: [0, 0.2, 0], axis: 'x', min: -50, max: 30, rest: -9, sway: [1.4 * p.wind, 0.21, 0], label: 'Pole lean' }, () => {
      b.cyl(0.05, H, { at: [0, H / 2, 0], mat: 'frame', bias: 0.6, seg: 6, panel: 0 });
      for (const t of [0.3, 0.62]) b.cyl(0.075, 0.08, { at: [0, H * t, 0], mat: 'gold', seg: 6, panel: 0 });
      // Crescent finial.
      b.sphere(0.09, { at: [0, H + 0.06, 0], mat: 'gold', seg: 8, rows: 6, panel: 0 });
      b.mirror(() => horn(b, [[0, H + 0.1, 0, 0.07], [0.2, H + 0.16, 0, 0.065], [0.32, H + 0.38, 0, 0.045], [0.28, H + 0.66, 0, 0.006]], { mat: 'gold', flat: 0.7 }));
      // Cross arm reaches outward so the cloth hangs clear of the head.
      b.box([w + 0.24, 0.07, 0.08], { at: [w * 0.5, H - 0.1, z], mat: 'gold', bevel: 0.02, panel: 0 });
      b.sphere(0.06, { at: [w + 0.12, H - 0.1, z], mat: 'hazard', seg: 8, rows: 5, panel: 0 });
      const strip = (i: number) => {
        if (i >= n) return;
        b.joint(`cloth${i}`, { at: [i ? 0 : w / 2 + 0.09, i ? -seg : H - 0.14, i ? 0 : z], axis: [1, 0.12, 0.04], min: -70, max: 70, rest: i ? 0 : 11, sway: [(i ? 6 : 4) * p.wind, 0.42, -i * 0.13], hidden: true }, () => {
          const last = i === n - 1;
          if (last && p.split) b.mirror(() => b.prism([[0, 0.02], [w / 2, 0.02], [w / 2, -seg * 1.5], [w * 0.34, -seg * 1.2], [0, -seg * 0.4]], 0.035, { at: [0, 0, 0], mat: 'hazard', bevel: 0, panel: 0 }));
          else b.box([w, seg + 0.03, 0.035], { at: [0, -seg / 2, 0], mat: i === 0 ? 'white' : 'hazard', bias: (i % 2) * 0.3, bevel: 0, panel: 0 });
          if (!last) b.mirror(() => b.box([0.05, seg + 0.02, 0.05], { at: [w / 2 - 0.02, -seg / 2, 0], mat: 'white', bevel: 0, panel: 0 }));
          strip(i + 1);
          // Marking rides on the third strip, large enough to overlap its neighbours.
          if (i !== 2) return;
          const sew = (pts: V2[], x = 0, y = 0) => b.prism(pts.map(([u, v]) => [u * w * 0.4 + x, v * w * 0.4 - seg * 0.35 + y]), 0.07, { mat: 'white', bevel: 0, panel: 0 });
          if (p.mark === 'mask') b.mirror(() => {
            // Horned mask: a few big flat shapes survive at any distance. The cloth shows through as eyes and grin.
            sew([[0.3, 0.34], [0.62, 0.42], [0.98, 0.78], [0.92, 1.3], [0.78, 0.86], [0.56, 0.66]]);
            sew([[0, 0.42], [0.22, 0.42], [0.8, 0.3], [0.86, 0.12], [0.1, -0.06], [0, 0.06]]);
            sew([[0, -0.06], [0.12, -0.2], [0.66, -0.12], [0.84, 0.0], [0.7, -0.48], [0, -0.44]]);
            sew([[0, -0.6], [0.26, -0.6], [0.3, -0.92], [0.38, -0.62], [0.6, -0.64], [0.4, -1.12], [0, -1.24]]);
          });
          // Overlapping fish scales, three, two and one.
          else if (p.mark === 'scales') for (const [n, y] of [[3, 0.5], [2, -0.08], [1, -0.66]] as const) for (let c = 0; c < n; c++) sew([[-0.28, 0.24], [0.28, 0.24], [0.28, -0.06], [0.16, -0.24], [0, -0.32], [-0.16, -0.24], [-0.28, -0.06]], (c - (n - 1) / 2) * w * 0.27, y * w * 0.4);
          else for (const f of [0, 180]) b.group({ rot: [0, f, 0] }, () => b.decal(p.mark as Decal, [w * 0.86, w * 0.86], { at: [0, -seg / 2, 0.05], mat: 'white' }));
        });
      };
      strip(0);
    });
  },
});
