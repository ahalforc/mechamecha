import { definePart, ngon, range } from '#engine';

export const gridReactor = definePart({
  id: 'reactor.grid', kind: 'reactor', name: 'FUEL GRID', blurb: 'Seven small reactors that check each other. Four have to agree before anything happens.',
  tags: ['bulwark'], stats: { output: 190, mass: 7 },
  params: { size: range('Size', 0.7, 1.3, 1), lit: range('Lit cells', 1, 7, 5, 1) },
  build(b, p) {
    b.group({ scale: p.size }, () => {
      b.prism(ngon(6).map(([x, y]) => [x * 0.8, y * 0.8] as const), 0.16, { mat: 'secondary', bevel: 0.04, panel: 0 });
      for (let i = 0; i < 7; i++) {
        const a = (i / 6) * Math.PI * 2, r = i < 6 ? 0.21 : 0;
        b.prism(ngon(6).map(([x, y]) => [x * 0.18, y * 0.18] as const), 0.08, { at: [Math.cos(a) * r, Math.sin(a) * r, 0.08], mat: (i + 1) % 7 < p.lit ? 'glow' : 'dark', bevel: 0.015, panel: 0 });
      }
      b.flare({ at: [0, 0, 0.16], r: 0.4 });
    });
  },
});
