import { definePart, range, toggle } from '#engine';
import { horn } from '../weapons/_kit.ts';

export const heart = definePart({
  id: 'core.heart',
  kind: 'core',
  name: 'BORROWED PULSE',
  blurb: 'A beating heart in a small rib cage. Donor unknown. It speeds up when it sees the enemy.',
  tags: ['relic'],
  stats: { mass: 2, output: 128, heat: 10, strength: 6 },
  params: {
    size: range('Size', 0.7, 1.7, 1),
    ribs: range('Ribs', 0, 4, 3),
    beat: range('Heart rate', 0.4, 2.4, 1.1),
    veins: toggle('Lit veins', true),
  },
  build(b, p) {
    b.group({ scale: p.size, at: [0, 0, 0.06] }, () => {
      // Three lobes swell out of step, which reads as one muscle clenching.
      const lobe = (id: string, at: readonly [number, number, number], dir: readonly [number, number, number], r: number, squash: readonly [number, number, number], phase: number, bias: number) =>
        b.joint(id, { at, slide: dir, min: -1, max: 1, sway: [0.035, p.beat, phase], hidden: true }, () => {
          b.sphere(r, { squash, mat: 'hazard', bias, seg: 12, rows: 7, panel: 0 });
          if (p.veins) for (const s of [1, -1]) {
            const on = (x: number, y: number) => [x * r * squash[0], y * r * squash[1], Math.sqrt(Math.max(0, 1 - x * x - y * y)) * r * squash[2]] as const;
            b.tube([on(0.1 * s, 0.7), on(0.02 * s, 0.3), on(0.38 * s, 0), on(0.3 * s, -0.4), on(0.6 * s, -0.66)], 0.016, { mat: 'heat', bias: -0.8, seg: 4 });
          }
        });
      lobe('ventricle', [0.04, -0.1, 0.06], [0.2, -0.5, 1], 0.25, [0.95, 1.2, 0.85], 0, 0);
      lobe('atriumL', [0.15, 0.15, 0.03], [1, 0.6, 0.6], 0.15, [1, 1, 0.9], 0.24, 0.6);
      lobe('atriumR', [-0.14, 0.11, 0.05], [-1, 0.4, 0.6], 0.17, [1, 1, 0.9], 0.18, 0.4);
      b.sphere(0.19, { at: [0, 0.02, 0.05], mat: 'energy', seg: 10, rows: 6, panel: 0 });
      b.orb({ r: 0.2, at: [0, 0, 0.12], color: 'hazard', swirl: 0.5 });
      // Great vessels.
      b.tube([[0.03, 0.16, 0], [0.04, 0.36, 0.05], [0.2, 0.46, 0], [0.34, 0.36, -0.12]], 0.062, { mat: 'tertiary', seg: 7 });
      b.tube([[-0.1, 0.18, 0], [-0.16, 0.36, 0], [-0.3, 0.42, -0.12]], 0.05, { mat: 'hazard', seg: 7 });
      b.tube([[0.0, -0.28, 0], [-0.1, -0.42, 0], [-0.22, -0.46, -0.14]], 0.045, { mat: 'tertiary', seg: 7 });
      // Ribs closing over it from both sides.
      b.mirror(() => {
        for (let i = 0; i < p.ribs; i++) {
          const y = 0.24 - (i * 0.5) / Math.max(1, p.ribs - 1 || 1);
          horn(b, [[0.4, y + 0.06, -0.12, 0.05], [0.46, y + 0.03, 0.06, 0.05], [0.36, y - 0.01, 0.26, 0.04], [0.16, y - 0.06, 0.35, 0.008]], { mat: 'white', seg: 6 });
        }
      });
    });
  },
});
