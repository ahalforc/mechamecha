import { definePart, ngon, range } from '#engine';

export const pylon = definePart({
  id: 'mast.pylon',
  kind: 'mast',
  name: 'STORM PYLON',
  blurb: 'Anchors the ship shield. Smells of ozone from three decks away.',
  tags: ['leviathan', 'alien'],
  stats: { mass: 14, defense: 40, armor: 20, power: -40 },
  params: {
    height: range('Height', 1.4, 4.5, 2.7),
    plates: range('Insulators', 3, 12, 7),
    prongs: range('Crown prongs', 2, 6, 3),
    crown: range('Crown spread', 0.3, 1.2, 0.62),
    field: range('Field radius', 2, 9, 5, 0.1),
  },
  build(b, p) {
    const H = p.height, C = p.crown, core = H * 0.7;
    b.lathe([[0.56, -0.05], [0.6, 0.1], [0.42, 0.22], [0.32, 0.5]], { seg: 14, mat: 'primary', panel: 0 });
    b.radial(4, () => b.prism([[0.24, 0.1], [0.62, 0.1], [0.3, 0.9], [0.2, 0.9]], 0.1, { axis: 'x', mat: 'secondary', bevel: 0.03, panel: 0 }), { start: 45 });
    b.loft(ngon(6), [[0.3, 0.42, 0.42], [core, 0.2, 0.2]], { mat: 'joint', panel: 0 });
    // Ceramic insulator stack.
    for (let i = 0; i < p.plates; i++) {
      const t = i / Math.max(1, p.plates - 1), y = 0.56 + t * (core - 0.6), r = 0.42 - t * 0.17;
      b.lathe([[r * 0.45, y - 0.05], [r, y - 0.02], [r, y + 0.03], [r * 0.4, y + 0.1]], { seg: 12, mat: i === 1 ? 'glow' : 'white', bias: i === 1 ? -2 : -0.6, panel: 0 });
    }
    b.radial(p.prongs, (i) => {
      b.joint(`prong${i}`, { at: [0, core, 0.08], axis: 'x', min: -40, max: 40, rest: -9, deploy: 7, hidden: true }, () => {
        const up = H - core + 0.3;
        b.loft(ngon(5), [[-0.1, 0.14, 0.14], [up * 0.3, 0.15, 0.13, 0, C * 0.8], [up * 0.7, 0.1, 0.09, 0, C], [up, 0.02, 0.02, 0, C * 0.62]], { mat: 'steel', crease: 20, panel: 0 });
        b.box([0.18, 0.12, 0.18], { at: [0, up * 0.34, C * 0.82], mat: 'gold', bevel: 0.03, panel: 0 });
      });
      const a = up2(H, core), y = core + a * 0.72;
      b.arc([0, y, C * 0.95], [Math.sin((2 * Math.PI) / p.prongs) * C * 0.95, y - 0.1, Math.cos((2 * Math.PI) / p.prongs) * C * 0.95], { amp: 0.13, color: 'glow' });
    });
    b.orb({ at: [0, core + (H - core) * 0.5, 0], r: Math.min(0.26, C * 0.42), color: 'glow' });
    b.arc([0, core * 0.5, 0.24], [0, core + 0.1, 0.2], { amp: 0.1, color: 'glow' });
    b.shield({ at: [0, core + 0.3 - p.field * 0.75, 0], rot: [-90, 0, 0], r: p.field, arc: 52, deployed: true, color: 'glow' });
  },
});

const up2 = (H: number, core: number) => H - core + 0.3;
