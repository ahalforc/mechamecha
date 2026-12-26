import { definePart, hose, range } from '#engine';

export const torch = definePart({
  id: 'tool.torch',
  kind: 'tool',
  name: 'ARC WELDER',
  blurb: 'Repairs hull plates at night. Looks like a storm from the shore.',
  tags: ['industrial', 'leviathan', 'naval', 'cathedral', 'alien'],
  stats: { mass: 3, utility: 18, power: -3 },
  params: {
    size: range('Size', 0.6, 1.6, 1),
    flame: range('Flame', 0.1, 1.4, 0.55),
    tanks: range('Gas tanks', 0, 4, 2),
  },
  build(b, p) {
    const k = p.size, tip = -0.86 * k;
    b.lathe([[0.15 * k, 0.02], [0.2 * k, -0.08 * k], [0.18 * k, -0.34 * k], [0.09 * k, -0.42 * k], [0.08 * k, -0.6 * k], [0.05 * k, tip]], { seg: 10, mat: 'white', crease: 40, panel: 0 });
    b.torus(0.19 * k, 0.028 * k, { at: [0, -0.22 * k, 0], seg: 12, tube: 4, mat: 'hazard', panel: 0 });
    b.lathe([[0.1 * k, -0.56 * k], [0.12 * k, -0.6 * k], [0.06 * k, tip + 0.02]], { seg: 8, mat: 'gold', panel: 0 });
    for (let i = 0; i < p.tanks; i++) b.group({ rot: [0, 90 + i * 70, 0] }, () => {
      b.cyl(0.075 * k, 0.36 * k, { at: [0, -0.18 * k, -0.27 * k], mat: i % 2 ? 'hazard' : 'steel', seg: 8, bevel: 0.03 * k, panel: 0 });
      hose(b, [0, -0.36 * k, -0.27 * k], [0, -0.56 * k, -0.07 * k], [0, -0.12 * k, -0.08 * k], 0.02 * k);
    });
    // Ground electrode the arc jumps to.
    b.prism([[0.06 * k, -0.34 * k], [0.16 * k, -0.34 * k], [0.24 * k, -0.7 * k], [0.12 * k, -1.02 * k], [0.08 * k, -0.98 * k], [0.17 * k, -0.7 * k]], 0.05 * k, { axis: 'x', mat: 'steel', bevel: 0.01, panel: 0 });
    b.beam({ at: [0, tip, 0], rot: [90, 0, 0], r: 0.028 * k, len: p.flame * k, color: 'glow' });
    b.arc([0, tip, 0], [0, -1.0 * k, 0.1 * k], { amp: 0.09 * k, color: 'energy' });
    b.flare({ at: [0, tip - 0.05, 0], r: 0.26 * k, color: 'energy' });
    b.motes({ at: [0, tip - 0.1, 0], r: 0.45 * k, n: 14, color: 'heat', rise: -1.5 });
  },
});
