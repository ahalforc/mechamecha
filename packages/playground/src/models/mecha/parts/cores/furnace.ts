import { bolts, choice, definePart, range, toggle, type V2 } from '#engine';

export const furnace = definePart({
  id: 'core.furnace',
  kind: 'core',
  name: 'BOILER ROOM',
  blurb: 'Open furnace behind a grille. Burns anything. The bars are to keep the crew out.',
  tags: ['bastion', 'vulture', 'oni'],
  stats: { mass: 5, output: 112, heat: 40, armor: 4 },
  params: {
    width: range('Width', 0.7, 1.6, 1),
    height: range('Height', 0.7, 1.6, 1),
    bars: range('Bars', 2, 7, 4),
    mouth: choice('Mouth', ['arch', 'round', 'fangs'], 'arch'),
    chimney: toggle('Chimneys', true),
  },
  build(b, p) {
    const w = 0.36 * p.width, h = 0.34 * p.height;
    const arch: V2[] = [[-w, -h], [w, -h], [w, h * 0.3], [w * 0.62, h * 0.86], [0, h * 1.05], [-w * 0.62, h * 0.86], [-w, h * 0.3]];
    const round: V2[] = Array.from({ length: 12 }, (_, i) => [Math.cos(((i + 0.5) / 12) * Math.PI * 2) * w * 1.05, Math.sin(((i + 0.5) / 12) * Math.PI * 2) * h * 1.05] as const);
    const mouth = p.mouth === 'round' ? round : arch;
    const big = mouth.map(([x, y]) => [x * 1.34, y * 1.32] as const);
    b.prism(big, 0.18, { at: [0, 0, 0.0], mat: 'frame', bias: 0.6, bevel: 0.05, panel: 0 });
    b.prism(mouth.map(([x, y]) => [x * 1.12, y * 1.12] as const), 0.06, { at: [0, 0, 0.09], mat: 'hazard', bevel: 0.015, panel: 0 });
    b.prism(mouth, 0.06, { at: [0, 0, 0.115], mat: 'heat', bias: -0.6, bevel: 0.01, panel: 0 });
    b.prism(mouth.map(([x, y]) => [x * 0.6, y * 0.55 - h * 0.3] as const), 0.05, { at: [0, 0, 0.13], mat: 'heat', bias: 1.2, bevel: 0.01, panel: 0 });
    // Bars stand proud so they stay dark against the fire.
    if (p.mouth === 'fangs') {
      for (let i = 0; i < p.bars; i++) {
        const x = -w * 0.8 + (1.6 * w * (i + 0.5)) / p.bars, k = (0.72 * w) / p.bars;
        b.prism([[x - k, h * 1.0], [x + k, h * 1.0], [x, h * 0.02]], 0.09, { at: [0, 0, 0.19], mat: 'white', bevel: 0.015, panel: 0 });
        b.prism([[x - k, -h * 1.02], [x + k, -h * 1.02], [x + k * 0.2, -h * 0.22]], 0.09, { at: [0, 0, 0.19], mat: 'white', bevel: 0.015, panel: 0 });
      }
    } else {
      for (let i = 0; i < p.bars; i++) {
        const x = -w + (2 * w * (i + 0.5)) / p.bars, y = h * (1.06 - 0.5 * (x / w) ** 2);
        b.box([Math.min(0.075, w * 0.7 / p.bars), y + h, 0.07], { at: [x, (y - h) / 2, 0.19], mat: 'frame', bevel: 0.015, panel: 0 });
      }
      b.box([w * 2.1, 0.065, 0.08], { at: [0, -h * 0.1, 0.2], mat: 'frame', bevel: 0.015, panel: 0 });
    }
    bolts(b, [[-w * 1.2, -h * 1.12], [w * 1.2, -h * 1.12], [-w * 1.18, h * 0.3], [w * 1.18, h * 0.3]], 0.04, { at: [0, 0, 0.1], mat: 'gold' });
    if (p.chimney) b.mirror(() => {
      b.tube([[w * 1.24, -h * 0.4, 0.0], [w * 1.62, -h * 0.1, 0.04], [w * 1.62, h * 0.9, 0.04]], 0.06, { mat: 'joint', seg: 7 });
      b.cyl(0.08, 0.1, { at: [w * 1.62, h * 0.98, 0.04], mat: 'gold', seg: 8, bevel: 0.02, panel: 0 });
    });
    b.motes({ at: [0, 0, 0.3], r: 0.34, n: 16, color: 'heat', rise: 1.6 });
  },
});
