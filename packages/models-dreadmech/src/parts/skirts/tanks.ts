import { definePart, hose, range } from '#engine';

export const tanksSkirt = definePart({
  id: 'skirt.tanks', kind: 'skirt', name: 'DROP TANKS', blurb: 'Fuel for the lift engines. They are meant to come off, and sometimes they do.',
  tags: ['paladin', 'bulwark', 'titan'], stats: { mass: 8, thrust: 40, armor: -4 },
  params: { size: range('Size', 0.7, 1.3, 1), count: range('Tanks', 1, 2, 2, 1) },
  build(b, p) {
    const k = p.size;
    b.box([0.24, 0.34, 0.7], { at: [0.08, -0.08, 0], mat: 'joint', bevel: 0.05, panel: 0 });
    for (let i = 0; i < p.count; i++) b.group({ at: [0.34 * k, -0.56 * k, p.count > 1 ? (i ? 0.34 : -0.34) * k : 0], rot: [0, 0, 6] }, () => {
      b.lathe([[0.02, -0.92 * k], [0.2 * k, -0.78 * k], [0.29 * k, -0.5 * k], [0.29 * k, 0.4 * k], [0.18 * k, 0.6 * k], [0.02, 0.66 * k]], { seg: 14, mat: 'white', crease: 40 });
      b.cyl(0.3 * k, 0.12, { at: [0, 0.16 * k, 0], mat: 'tertiary', seg: 14, panel: 0 });
      b.cyl(0.3 * k, 0.07, { at: [0, -0.46 * k, 0], mat: 'joint', seg: 14, panel: 0 });
      hose(b, [0, 0.62 * k, 0], [-0.26, 0.7 * k, 0], [0, 0.16, 0], 0.04, 'hazard');
    });
  },
});
