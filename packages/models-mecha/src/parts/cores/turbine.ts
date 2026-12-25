import { definePart, range, toggle, type V2 } from '#engine';
import { sample } from '../weapons/_kit.ts';

export const turbine = definePart({
  id: 'core.turbine',
  kind: 'core',
  name: 'WINDFALL',
  blurb: 'Gas turbine with a spinning fan. Keep sleeves, cables and philosophy clear.',
  tags: ['bastion', 'vulture'],
  stats: { mass: 3, output: 118, heat: 22, thrust: 6 },
  params: {
    size: range('Size', 0.7, 1.6, 1),
    blades: range('Fan blades', 5, 15, 9),
    speed: range('Idle speed', 40, 720, 240, 10),
    spinner: toggle('Striped spinner', true),
  },
  build(b, p) {
    b.group({ scale: p.size, at: [0, 0, 0.06] }, () => {
      b.pipe(0.42, 0.34, 0.2, { axis: 'z', at: [0, 0, 0.03], mat: 'steel', seg: 18, panel: 0 });
      b.torus(0.42, 0.045, { axis: 'z', at: [0, 0, 0.12], mat: 'hazard', seg: 18, tube: 5, panel: 0 });
      b.cyl(0.34, 0.04, { axis: 'z', at: [0, 0, -0.04], mat: 'energy', bias: -1.5, seg: 16, panel: 0 });
      b.radial(4, () => b.box([0.1, 0.13, 0.22], { at: [0, 0.45, 0.03], mat: 'secondary', bevel: 0.03, panel: 0 }), { axis: 'z', start: 45 });
      b.joint('fan', { axis: 'z', spin: p.speed, fireSpin: 400, hidden: true }, () => {
        const w = Math.min(0.17, 1.15 / p.blades);
        b.radial(p.blades, (i) => {
          const foil: V2[] = [[-0.5, -0.14], [0.5, -0.1], [0.5, 0.06], [-0.5, 0.14]];
          b.loft(foil, sample(3, (t) => ({ t: 0.06 + t * 0.27, s: [w * (0.55 + t * 0.55), 0.12] as V2, rot: 34 + t * 20, o: [t * t * 0.05, 0.03] as V2 })), { mat: i % 3 ? 'white' : 'primary', panel: 0 });
        }, { axis: 'z' });
        b.lathe([[0.12, -0.02], [0.13, 0.06], [0.09, 0.17], [0.01, 0.23]], { axis: 'z', seg: 10, mat: 'gold', panel: 0 });
        if (p.spinner) b.box([0.05, 0.13, 0.06], { at: [0, 0.07, 0.15], rot: [-28, 0, 0], mat: 'dark', bevel: 0, panel: 0 });
      });
    });
  },
});
