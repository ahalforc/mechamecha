import { definePart, range } from '#engine';

export const harpoon = definePart({
  id: 'tool.harpoon',
  kind: 'tool',
  name: 'WHALER HARPOON',
  blurb: 'Barbed, tethered, and older than the ship it is bolted to.',
  tags: ['naval', 'cathedral', 'industrial'],
  stats: { mass: 6, firepower: 18, utility: 8 },
  params: {
    length: range('Shaft', 0.8, 2.6, 1.5),
    head: range('Head', 0.6, 1.8, 1),
    barbs: range('Barbs', 2, 5, 3),
  },
  build(b, p) {
    const L = p.length, k = p.head;
    b.cyl(0.17, 0.18, { at: [0, -0.07, 0], mat: 'joint', seg: 10, panel: 0 });
    // Cradle, winch drum and guide rails.
    b.box([0.42, 0.44, 0.36], { at: [0, -0.34, 0], mat: 'primary', bevel: 0.05, panel: 1.2 });
    b.cyl(0.22, 0.32, { axis: 'x', at: [0, -0.32, -0.32], mat: 'hazard', seg: 12, panel: 0 });
    b.mirror(() => { b.torus(0.25, 0, { axis: 'x', at: [0.18, -0.32, -0.32], seg: 14, band: [0.07, 0.05], mat: 'steel', panel: 0 }); b.cyl(0.08, 0.1, { axis: 'x', at: [0.18, -0.32, -0.32], mat: 'gold', seg: 8, panel: 0 }); b.box([0.04, 0.46, 0.07], { at: [0.18, -0.32, -0.32], rot: [30, 0, 0], mat: 'steel', bevel: 0, panel: 0 }); b.box([0.06, L * 0.62, 0.1], { at: [0.13, -0.5 - L * 0.28, 0], mat: 'frame', bevel: 0.015, panel: 0 }); });
    b.torus(0.15, 0.035, { at: [0, -0.52 - L * 0.56, 0], seg: 10, tube: 4, mat: 'gold', panel: 0 });
    b.joint('harpoon', { at: [0, -0.5, 0], slide: 'y', min: -1.4, max: 0.4, rest: 0, deploy: -0.12, recoil: -1.1, hidden: true }, () => {
      b.cyl(0.055, L, { at: [0, -L / 2, 0], mat: 'steel', seg: 7, panel: 0 });
      b.group({ at: [0, -L, 0], scale: k }, () => {
        b.loft([[0.5, 0], [0, 0.5], [-0.5, 0], [0, -0.5]], [[0.1, 0.1, 0.1], [-0.08, 0.24, 0.24], [-0.5, 0.01, 0.01]], { mat: 'white', crease: 0, panel: 0 });
        b.radial(p.barbs, () => b.prism([[0.02, -0.12], [0.1, -0.16], [0.3, 0.22], [0.06, 0.06]], 0.05, { axis: 'x', mat: 'steel', bevel: 0.01, panel: 0 }));
      });
      b.muzzle({ at: [0, -L - 0.52 * k - 0.06, 0], rot: [90, 0, 0], shot: 'bolt', rate: 0.6, size: 1.2, color: 'heat' });
    });
    b.tube([[0, -0.2, -0.5], [0.16, -0.62, -0.42], [0.02, -0.74, -0.1]], 0.024, { mat: 'dark', panel: 0 });
  },
});
