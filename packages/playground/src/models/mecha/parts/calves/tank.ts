import { definePart, range, strip, toggle } from '#engine';

export const tankCalf = definePart({
  id: 'calf.tank',
  kind: 'calf',
  name: 'DROP TANK',
  blurb: 'Twenty more minutes of burn, strapped where shrapnel likes to land.',
  tags: ['bastion', 'vulture'],
  stats: { mass: 3, output: 18, thrust: 8 },
  params: {
    length: range('Length', 0.8, 1.7, 1.2),
    girth: range('Girth', 0.7, 1.4, 1),
    twin: toggle('Twin tanks', false),
    tilt: range('Tilt', -10, 30, 9, 1),
  },
  build(b, p) {
    const L = p.length, r = 0.27 * p.girth * (p.twin ? 0.78 : 1), z = -0.2 - r;
    b.box([0.34, 0.2, 0.3], { at: [0, 0.32, -0.1], mat: 'joint', bevel: 0.04, panel: 0 });
    b.box([0.3, 0.16, 0.3], { at: [0, -0.24, -0.1], mat: 'joint', bevel: 0.04, panel: 0 });
    for (const x of p.twin ? [-r * 1.12, r * 1.12] : [0]) b.group({ at: [x, 0, z], rot: [p.tilt, 0, 0] }, () => {
      b.lathe([[0.01, -L * 0.86], [r * 0.5, -L * 0.72], [r * 0.94, -L * 0.42], [r, L * 0.1], [r * 0.9, L * 0.46], [r * 0.5, L * 0.72], [0.01, L * 0.84]], { seg: 14, mat: 'white' });
      b.cyl(r * 1.05, L * 0.17, { at: [0, L * 0.08, 0], seg: 14, mat: 'hazard', panel: 0 });
      for (const y of [0.32, -0.24]) b.cyl(r * 1.09, 0.08, { at: [0, y, 0], seg: 14, mat: 'dark', panel: 0 });
      b.cyl(r * 0.99, L * 0.14, { at: [0, -L * 0.36, 0], r2: r * 1.02, seg: 14, mat: 'secondary', panel: 0 });
      b.radial(3, () => b.prism([[r * 0.6, -L * 0.5], [r, -L * 0.42], [r * 1.9, -L * 0.94], [r * 1.7, -L], [r * 0.4, -L * 0.72]], 0.05, { mat: 'tertiary', bevel: 0.015, panel: 0 }), { start: 90 });
      b.cyl(0.05, 0.1, { at: [0, L * 0.8, 0], seg: 6, mat: 'gold', panel: 0 });
    });
    strip(b, [0.16, 0.04], { at: [0, 0.44, -0.12], mat: 'light' });
  },
});
