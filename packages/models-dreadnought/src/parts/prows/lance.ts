import { definePart, lens, range } from '#engine';

export const lance = definePart({
  id: 'prow.lance',
  kind: 'prow',
  name: 'LANCE OF BABEL',
  blurb: 'Axial particle lance. Bring the ship about to aim it.',
  tags: ['leviathan'],
  stats: { mass: 40, firepower: 160, power: -110 },
  params: { length: range('Length', 1, 8, 3.2), coils: range('Coils', 2, 10, 5), bore: range('Bore', 0.6, 1.6, 1) },
  build(b, p) {
    const L = p.length, r = 0.3 * p.bore;
    b.pipe(r * 1.25, r * 0.7, L, { axis: 'z', at: [0, 0, L / 2], mat: 'joint', seg: 12 });
    b.row(p.coils, [0, 0, (L * 0.8) / p.coils], () => { b.torus(r * 1.4, r * 0.24, { axis: 'z', at: [0, 0, L * 0.5], mat: 'gold', tube: 5, panel: 0 }); b.box([r * 3.4, r * 0.7, 0.16], { at: [0, 0, L * 0.5], mat: 'frame', bevel: 0.03, panel: 0 }); });
    b.radial(3, () => b.prism([[L * 0.72, r * 1.1], [L * 1.18, r * 0.9], [L * 1.1, r * 1.6], [L * 0.7, r * 1.9]], 0.12, { axis: 'x', mat: 'white', bevel: 0.03, panel: 0 }), { axis: 'z' });
    lens(b, r, { at: [0, 0, L * 1.0] });
    b.beam({ at: [0, 0, 0.2], r: r * 0.35, len: L, deployed: true });
    b.orb({ at: [0, 0, L * 1.1], r: r * 1.1 });
    b.muzzle({ at: [0, 0, L * 1.1], shot: 'beam', rate: 0.75, size: 4.2 * p.bore });
  },
});
