import { definePart, range } from '#engine';

export const heatsink = definePart({
  id: 'silo.heatsink',
  kind: 'silo',
  name: 'EMBER GILLS',
  blurb: 'No missiles. Just the heat of every other gun on board, let out all at once.',
  tags: ['leviathan', 'industrial', 'alien'],
  stats: { mass: 10, cooling: 60, power: 12 },
  params: { fins: range('Fins', 4, 12, 7), width: range('Width', 0.7, 1.6, 1.1), length: range('Length', 1.2, 3, 2), rise: range('Combat rise', 0.1, 1.1, 0.5) },
  build(b, p) {
    const w = p.width, L = p.length;
    b.box([w + 0.2, 0.16, L + 0.2], { at: [0, 0.03, 0], mat: 'frame', bevel: 0.05, panel: 1.2 });
    b.box([w * 0.98, p.rise + 0.06, L * 1.08], { at: [0, -p.rise / 2, 0], mat: 'frame', bevel: 0.05, panel: 1.2 });
    b.box([w * 0.94, 0.03, L * 0.96], { at: [0, 0.115, 0], mat: 'heat', bevel: 0, panel: 0, bias: -0.8 });
    b.row(p.fins, [0, 0, L / p.fins], (i) => {
      const t = 1 - Math.abs(i / (p.fins - 1) - 0.4) * 0.7;
      b.joint(`fin${i}`, { slide: 'y', min: 0, max: 1.2, rest: 0.02, deploy: p.rise * t, hidden: true }, () => {
        b.prism([[-w * 0.47, -p.rise], [w * 0.47, -p.rise], [w * 0.47, 0.16], [w * 0.34, 0.27], [-w * 0.34, 0.27], [-w * 0.47, 0.16]], (L / p.fins) * 0.3, { rot: [-14, 0, 0], mat: i % 2 ? 'steel' : 'secondary', bevel: 0.015, panel: 0 });
        b.box([w * 0.7, 0.05, (L / p.fins) * 0.36], { at: [0, 0.0, 0], rot: [-14, 0, 0], mat: 'heat', bevel: 0, panel: 0 });
      });
    });
    b.mirror(() => b.box([0.09, 0.22, L * 1.02], { at: [w / 2 + 0.03, 0.12, 0], mat: 'primary', bevel: 0.03, panel: 1 }));
    b.motes({ at: [0, 0.3, 0], r: w * 0.7, n: 16, color: 'heat', rise: 1.4 });
  },
});
