import { definePart, range } from '#engine';

export const furnaceReactor = definePart({
  id: 'reactor.furnace', kind: 'reactor', name: 'BLAST FURNACE', blurb: 'Behind the bars it is as hot as the inside of a star, and somebody has to shovel.',
  tags: ['titan', 'citadel'], stats: { output: 170, mass: 8 },
  params: { size: range('Size', 0.8, 1.35, 1), bars: range('Bars', 2, 6, 4, 1) },
  build(b, p) {
    b.group({ scale: p.size }, () => {
      b.pipe(0.36, 0.28, 0.2, { axis: 'z', mat: 'steel', seg: 18, panel: 0 });
      b.cyl(0.28, 0.06, { axis: 'z', at: [0, 0, -0.02], mat: 'heat', seg: 16, panel: 0 });
      b.row(p.bars, [0.5 / p.bars, 0, 0], () => b.box([0.05, 0.54, 0.06], { at: [0, 0, 0.07], mat: 'dark', bevel: 0.01, panel: 0 }));
      b.radial(8, () => b.cyl(0.03, 0.05, { axis: 'z', at: [0, 0.32, 0.11], mat: 'joint', seg: 6, panel: 0 }), { axis: 'z' });
      b.flare({ at: [0, 0, 0.14], r: 0.5, color: 'heat' });
      b.motes({ at: [0, 0.1, 0.3], r: 0.5, n: 12, color: 'heat', rise: 0.8 });
    });
  },
});
