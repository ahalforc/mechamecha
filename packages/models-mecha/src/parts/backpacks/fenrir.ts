import { PROFILE, choice, definePart, nozzle, range, strip, vent } from '#engine';

export const fenrirPack = definePart({
  id: 'backpack.fenrir',
  kind: 'backpack',
  name: 'SLIPSTREAM',
  blurb: 'A keel, two burners and two hinges. Everything it carries is there to be spread.',
  tags: ['fenrir', 'wraith'],
  stats: { mass: 4, thrust: 46, output: 14, mobility: 5 },
  params: {
    keel: range('Keel', 0.6, 1.8, 1),
    burners: range('Burners', 0.6, 1.6, 1),
    fins: range('Fins', 0, 1.8, 1),
    core: choice('Spine', ['lit', 'plain'], 'lit'),
  },
  build(b, p) {
    const h = p.keel, q = p.burners;
    b.loft(PROFILE.oct, [[-0.72 * h, 0.3, 0.24, 0, -0.1], [-0.3, 0.66, 0.42, 0, -0.18], [0.36, 0.8, 0.5, 0, -0.2], [0.62, 0.5, 0.34, 0, -0.16]], { mat: 'secondary' });
    b.prism([[0.0, 0.7], [-0.36, 0.56 + 0.2 * h], [-0.6, 0.16], [-0.46, -0.4], [-0.2, -0.96 * h], [-0.12, -0.3]], 0.2, { axis: 'x', mat: 'primary', bevel: 0.06 });
    if (p.core === 'lit') b.row(4, [0, -0.17, 0], () => strip(b, [0.12, 0.05], { at: [0, 0.06, -0.55], rot: [0, 180, 0] }));
    b.mirror((s) => {
      b.group({ at: [0.34, -0.06, -0.3], rot: [22, -12, 0] }, () => {
        b.prism([[-0.16, 0.4], [0.18, 0.34], [0.24, -0.16], [0.1, -0.44], [-0.14, -0.4]], 0.3, { mat: 'primary', bevel: 0.05, panel: 0 });
        vent(b, [0.24, 0.26], { at: [0.03, 0.06, -0.155], rot: [0, 180, 0], slats: 3, glow: 'heat' });
        nozzle(b, 0.18 * q, 0.34, { at: [0.0, -0.36, -0.02], rot: [-72, 0, 0], flame: 2.2 * q, petals: 6 });
      });
      if (p.fins > 0.05) b.joint(`fin${s}`, { at: [0.3, 0.44, -0.3], axis: 'z', min: -60, max: 30, rest: -18, deploy: -34, sway: [1, 0.2, 0], hidden: true }, () => {
        const f = p.fins;
        b.prism([[0.1, -0.08], [-0.26, 0.0], [-0.52, 0.66 * f], [-0.34, 1.16 * f], [-0.12, 0.5 * f]], 0.08, { axis: 'x', mat: 'tertiary', bevel: 0.03, panel: 0 });
        b.prism([[0.0, 0.04], [-0.2, 0.08], [-0.36, 0.56 * f], [-0.2, 0.44 * f]], 0.12, { axis: 'x', mat: 'primary', bevel: 0.02, panel: 0 });
      });
      b.cyl(0.14, 0.2, { axis: 'x', at: [0.44, 0.3, -0.24], mat: 'joint', seg: 12, bevel: 0.03, panel: 0 });
      b.socket(`wing.${s}`, { at: [0.52, 0.3, -0.26], accepts: 'wing', label: `Wing ${s}`, default: 'wing.binders' });
    });
  },
});
