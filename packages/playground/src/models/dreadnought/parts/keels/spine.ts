import { definePart, greeble, range, toggle, type Slot } from '#engine';
import { container, truss } from '../hulls/_kit.ts';

const PAINT: readonly Slot[] = ['primary', 'tertiary', 'hazard', 'white', 'secondary', 'primary', 'gold'];

export const spine = definePart({
  id: 'keel.spine',
  kind: 'keel',
  name: 'FREIGHT SPINE',
  blurb: 'Bolt on a kilometre of cargo and pretend the handling is unchanged.',
  tags: ['industrial'],
  stats: { mass: 70, armor: 10 },
  params: { bays: range('Bays', 1, 8, 4), rows: range('Rows', 1, 4, 2), tiers: range('Tiers', 1, 4, 2), load: range('Load', 0.3, 1, 0.86), claws: toggle('Lashing claws', true) },
  build(b, p) {
    const cl = 1.7, cw = 0.72, ch = 0.66, bay = cl + 0.28, L = p.bays * bay, W = p.rows * cw;
    b.box([1.3, 0.34, Math.min(L, 6) * 0.8], { at: [0, -0.06, 0], mat: 'frame', bevel: 0.07 });
    greeble(b, [Math.min(L, 6) * 0.7, 0.24], { at: [0.65, -0.08, 0], rot: [0, 90, 0], unit: 0.18, height: 0.14 });
    truss(b, -L / 2, L / 2, [0.7, 0.5], { at: [0, -0.5, 0], r: 0.055, bays: p.bays * 2 });
    b.cyl(0.13, L, { axis: 'z', at: [0, -0.5, 0], seg: 8, mat: 'gold', panel: 0 });
    for (let i = 0; i < p.bays; i++) {
      const z = (i - (p.bays - 1) / 2) * bay;
      b.box([W + 0.12, 0.1, cl], { at: [0, -0.82, z], mat: 'frame', bevel: 0, panel: 0 });
      let deep = 0;
      for (let c = 0; c < p.rows; c++) {
        const n = Math.max(1, Math.round(p.tiers * Math.min(1, b.rand(p.load * 0.8, p.load + 0.3))));
        deep = Math.max(deep, n);
        for (let t = 0; t < n; t++) container(b, cw * 0.93, ch * 0.93, cl, PAINT[Math.floor(b.rng() * PAINT.length)]!, { at: [(c - (p.rows - 1) / 2) * cw, -0.88 - ch * (t + 0.5), z] });
      }
      if (p.claws) b.mirror(() => {
        const y = -0.88 - deep * ch;
        for (const s of [0.3, -0.3]) { b.box([0.09, deep * ch + 0.2, 0.14], { at: [W / 2 + 0.06, (y - 0.84) / 2, z + s * cl], mat: 'joint', bevel: 0, panel: 0 }); b.box([0.3, 0.09, 0.14], { at: [W / 2 - 0.05, y - 0.05, z + s * cl], mat: 'hazard', bevel: 0, panel: 0 }); b.box([0.05, 0.08, 0.16], { at: [W / 2 + 0.11, -0.9, z + s * cl], mat: 'light', bevel: 0, panel: 0 }); }
        b.tube([[0.36, -0.3, z], [W / 2 + 0.04, -0.84, z]], 0.045, { mat: 'joint', smooth: false, seg: 4, panel: 0 });
      });
    }
    for (const s of [1, -1]) {
      b.box([0.9, 0.7, 0.26], { at: [0, -0.5, s * (L / 2 + 0.06)], mat: 'primary', bevel: 0.06, panel: 0 });
      b.decal('warning', [0.44, 0.44], { at: [0, -0.5, s * (L / 2 + 0.2)], rot: [0, s > 0 ? 0 : 180, 0], mat: 'hazard' });
      b.flare({ at: [0, -0.95, s * (L / 2 + 0.2)], r: 0.3, color: 'hazard', blink: 0.8 });
    }
  },
});
