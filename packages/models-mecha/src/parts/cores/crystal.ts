import { definePart, range, toggle, type PartBuilder, type V2 } from '#engine';
import { horn } from '../weapons/_kit.ts';

/** Faceted shard along Y. Emissive slots take no shading, so each facet gets its own ramp step. */
function shard(b: PartBuilder, r: number, h: number, n = 6) {
  const at = (i: number, k: number): V2 => [Math.cos((i / n) * Math.PI * 2) * r * k, Math.sin((i / n) * Math.PI * 2) * r * k];
  for (let i = 0; i < n; i++) {
    const wedge = (k: number): V2[] => [[0, 0], at(i, k), at(i + 1, k)];
    b.loft(wedge(1), [{ t: -h, s: [0.02, 0.02] }, { t: -h * 0.28, s: [1, 1] }, { t: h * 0.42, s: [0.82, 0.82] }, { t: h, s: [0.02, 0.02] }], { mat: i % 3 === 0 ? 'energy' : 'glow', bias: [0.4, -1.3, -0.3, -2, 0, -1][i % 6]!, panel: 0, crease: 0 });
  }
}

export const crystal = definePart({
  id: 'core.crystal',
  kind: 'core',
  name: 'FIRST WINTER',
  blurb: 'Glowing crystal cut from a comet. Still cold, still falling, never quite touching the cradle.',
  tags: ['seraph', 'relic'],
  stats: { mass: 1, output: 135, heat: 4 },
  params: {
    height: range('Crystal height', 0.6, 1.8, 1),
    girth: range('Crystal girth', 0.6, 1.7, 1),
    splinters: range('Splinters', 0, 6, 4),
    prongs: toggle('Prongs', true),
  },
  build(b, p) {
    b.group({ at: [0, 0, 0.14] }, () => {
      b.joint('hover', { slide: 'y', min: -0.2, max: 0.2, sway: [0.03, 0.3, 0], hidden: true }, () => {
        b.joint('turn', { axis: 'y', spin: 34, hidden: true }, () => shard(b, 0.19 * p.girth, 0.46 * p.height));
        b.flare({ at: [0, 0, 0.1], r: 0.42, color: 'energy' });
      });
      b.joint('orbit', { axis: [0.2, 1, 0], spin: -58, hidden: true }, () => {
        b.radial(p.splinters, (i) => b.group({ at: [0, (i % 2 ? 0.14 : -0.12) * p.height, 0.36 + 0.05 * p.girth], rot: [0, 0, i * 31] }, () => shard(b, 0.05, 0.12, 4)));
      });
      if (p.prongs) for (const s of [1, -1]) b.group({ scale: [1, s, 1] }, () => b.mirror(() => horn(b, [[0.2, 0.3, -0.12, 0.055], [0.3, 0.42, 0.0, 0.05], [0.24, 0.5, 0.1, 0.035], [0.1, 0.47, 0.12, 0.008]], { mat: 'white', seg: 6 })));
    });
  },
});
