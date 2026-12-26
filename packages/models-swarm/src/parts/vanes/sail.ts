import { definePart, range } from '#engine';

export const sail = definePart({
  id: 'vane.sail', kind: 'vane', name: 'FOIL SAIL', blurb: 'Gold leaf over nothing. It drinks starlight.',
  tags: ['relic', 'machine'], stats: { thrust: 8, output: 40, mass: 3 },
  params: { span: range('Span', 1.4, 4.4, 2.8, 0.1), ribs: range('Ribs', 3, 8, 5), fold: range('Fan', 20, 110, 74) },
  build(b, p) {
    b.cyl(0.18, 0.5, { seg: 10, mat: 'joint', panel: 0 });
    b.joint('sail', { axis: 'y', min: -40, max: 40, rest: 0, sway: [3, 0.13, 0], label: 'Sail' }, () => {
      const at = (i: number, k: number) => { const a = ((i / (p.ribs - 1) - 0.36) * p.fold * Math.PI) / 180, r = p.span * k * (1 - Math.abs(i / (p.ribs - 1) - 0.4) * 0.3); return [Math.cos(a) * r, Math.sin(a) * r] as const; };
      for (let i = 0; i < p.ribs; i++) { const [x, y] = at(i, 1); b.tube([[0.1, 0, 0], [x, y, 0]], 0.04, { mat: 'white', seg: 4, smooth: false, panel: 0 }); b.sphere(0.07, { at: [x, y, 0], seg: 6, rows: 4, mat: 'glow', panel: 0 }); }
      for (let i = 0; i + 1 < p.ribs; i++) b.prism([[0.16, 0.02], at(i, 0.95), at(i, 0.95).map((v, k) => (v + at(i + 1, 0.95)[k]!) * 0.46) as unknown as readonly [number, number], at(i + 1, 0.95)], 0.025, { mat: i % 2 ? 'gold' : 'trim', bevel: 0 });
    });
  },
});
