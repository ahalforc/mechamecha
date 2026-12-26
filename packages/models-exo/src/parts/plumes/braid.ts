import { definePart, range, toggle } from '#engine';

export const braidPlume = definePart({
  id: 'plume.braid', kind: 'plume', name: 'WAR BRAID', blurb: 'One ring for every fight that was won. The end has been cut off twice to make room.',
  tags: ['warden', 'strix', 'moroi'], stats: { mobility: 2 },
  params: { length: range('Length', 0.8, 3.4, 2.1), thick: range('Thickness', 0.6, 1.6, 1), rings: toggle('Rings', true), blade: toggle('Blade at the end', true) },
  build(b, p) {
    const n = 8, h = p.length / n, k = 0.085 * p.thick;
    b.sphere(0.11, { mat: 'gold', seg: 10, rows: 6, panel: 0 });
    const link = (i: number) => {
      const o = i ? { at: [0, -h, 0] as const, axis: 'x' as const, min: -60, max: 60, follow: ['braid', 0.14] as [string, number], rest: 0 } : { at: [0, -0.02, -0.06] as const, axis: 'x' as const, min: -20, max: 110, rest: 34, label: 'Braid' };
      b.joint(i ? `braid${i}` : 'braid', { ...o, sway: [2 + i * 0.7, 0.29, -i * 0.1], hidden: !!i } as Parameters<typeof b.joint>[1], () => {
        const s = 1 - i * 0.05;
        b.mirror(() => b.sphere(k * s, { at: [k * 0.45, -h * 0.5, 0], squash: [1, (h * 0.62) / (k * s), 1], rot: [0, 0, i % 2 ? 18 : -18], mat: 'tertiary', seg: 8, rows: 5, panel: 0 }));
        if (p.rings && i % 2) b.torus(k * s * 1.3, 0.024, { at: [0, -h * 0.04, 0], mat: 'gold', seg: 12, tube: 4, panel: 0 });
        if (i < n - 1) link(i + 1);
        else if (p.blade) b.group({ at: [0, -h, 0], rot: [180, 0, 0] }, () => b.blade([[0, -0.03, 0.03, 0.03], [0.12, -0.09, 0.05, 0.04], [0.5, 0.0, 0.01, 0.006]], { mat: 'steel', panel: 0 }));
      });
    };
    link(0);
  },
});
