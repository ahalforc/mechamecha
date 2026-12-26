import { PROFILE, definePart, nozzle, range, strip, vent } from '#engine';

export const seraphPack = definePart({
  id: 'backpack.seraph',
  kind: 'backpack',
  name: 'VECTOR SPINE',
  blurb: 'Compact thruster spine with twin wing hardpoints.',
  tags: ['seraph'],
  stats: { mass: 6, thrust: 40, power: -10 },
  params: { nozzles: range('Main nozzles', 1, 3, 2), size: range('Size', 0.7, 1.5, 1) },
  build(b, p) {
    b.group({ scale: p.size }, () => {
      b.loft(PROFILE.plate, [[-0.75, 0.5, 0.34, 0, -0.22], [-0.1, 0.92, 0.5, 0, -0.26], [0.5, 0.86, 0.5, 0, -0.26], [0.78, 0.5, 0.26, 0, -0.17]], { mat: 'secondary', circuit: 0.8, panel: 1.2 });
      // Spine: overlapping scutes, each over a lit gap.
      b.box([0.3, 1.24, 0.2], { at: [0, 0.06, -0.5], mat: 'dark', taper: [0.8, 0.7], bevel: 0.03, panel: 0 });
      for (let i = 0; i < 3; i++) {
        const y = 0.5 - i * 0.4, w = 0.2 - i * 0.02;
        b.prism([[-w, 0.17], [w, 0.17], [w + 0.05, 0.02], [w * 0.7, -0.15], [0, -0.21], [-w * 0.7, -0.15], [-w - 0.05, 0.02]], 0.2, { at: [0, y, -0.57 + i * 0.015], rot: [9, 0, 0], mat: i === 1 ? 'white' : 'primary', bevel: 0.05, panel: 0 });
        if (i < 2) b.box([0.26, 0.05, 0.1], { at: [0, y - 0.24, -0.585], mat: 'glow', bevel: 0.01, panel: 0 });
      }
      b.decal('emblem', [0.2, 0.2], { at: [0, 0.1, -0.665], rot: [9, 180, 0], mat: 'secondary' });
      b.mirror(() => {
        // Intake cheeks either side of the spine.
        b.prism([[0.0, 0.42], [0.2, 0.36], [0.26, -0.1], [0.12, -0.5], [0.0, -0.34]], 0.16, { at: [0.2, 0.12, -0.5], rot: [0, 24, 0], mat: 'primary', bevel: 0.05, panel: 0.7 });
        vent(b, [0.13, 0.3], { at: [0.33, 0.16, -0.62], rot: [0, 156, 0], slats: 4 });
        b.group({ at: [0.2, 0.12, -0.5], rot: [0, 24, 0] }, () => strip(b, [0.03, 0.17], { at: [0.085, -0.3, -0.078], rot: [0, 0, -14], bias: -0.8 }));
      });
      // Yoke the main nozzles swing on.
      b.cyl(0.1, 0.36 + p.nozzles * 0.4, { axis: 'x', at: [0, -0.44, -0.36], mat: 'joint', seg: 10, bevel: 0.03, panel: 0 });
      b.row(p.nozzles, [0.46, 0, 0], () => {
        b.box([0.3, 0.2, 0.3], { at: [0, -0.42, -0.38], rot: [-42, 0, 0], mat: 'primary', bevel: 0.05, taper: [0.8, 0.8], panel: 0 });
        nozzle(b, 0.19, 0.42, { at: [0, -0.5, -0.46], rot: [-42, 0, 0], flame: 2.4, petals: 6 });
      });
      b.mirror((s) => {
        // Wing hardpoint: tapered boom with a collar.
        b.loft(PROFILE.plate, [[0.3, 0.3, 0.46, -0.28, 0.24], [0.56, 0.3, 0.36, -0.34, 0.28], [0.66, 0.24, 0.28, -0.36, 0.3]], { axis: 'x', mat: 'primary', panel: 0 });
        b.cyl(0.15, 0.08, { axis: 'x', at: [0.64, 0.3, -0.36], mat: 'gold', seg: 12, bevel: 0.02, panel: 0 });
        b.socket(`wing.${s}`, { at: [0.66, 0.3, -0.36], accepts: 'wing', label: `Wing ${s}`, default: 'wing.feather' });
      });
    });
  },
});
