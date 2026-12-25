import { choice, definePart, range, type V2 } from '#engine';
import { edge, sample } from '../weapons/_kit.ts';
import { saddle } from './_saddle.ts';

export const buckler = definePart({
  id: 'forearm.buckler',
  kind: 'forearm',
  name: 'MIRROR MOON',
  blurb: 'Lacquered roundel. In combat mode eight teeth come out and it starts to turn.',
  tags: ['oni', 'shield'],
  stats: { mass: 4, armor: 16, firepower: 8 },
  params: {
    radius: range('Radius', 0.5, 1.4, 0.8),
    teeth: range('Teeth', 0, 12, 8),
    face: choice('Face', ['roundel', 'petals', 'spike'], 'roundel'),
  },
  build(b, p) {
    const R = p.radius;
    saddle(b, () => {
      b.cyl(0.16, 0.3, { axis: 'x', at: [0.12, 0, 0.12], mat: 'joint', seg: 10, panel: 0 });
      b.joint('disc', { at: [0.3, 0, 0.12], axis: 'x', fireSpin: 900, label: 'Disc' }, () => {
        // Teeth hide inside the rim until deployed.
        b.radial(p.teeth, (i) => {
          b.joint(`tooth${i}`, { slide: 'y', min: -1, max: 0.4, rest: -0.34 * R, deploy: 0, hidden: true }, () => {
            edge(b, [[-0.16 * R, R * 0.9, 0.05, 0.02, 0.05], [0.02, R * 1.12, 0.09 * R, 0.09 * R, 0.07], [0.3 * R, R * 1.3, 0.004, 0.02, 0.01]], { mat: 'steel', bias: 0.4 });
          });
        }, { axis: 'x' });
        const rim: V2[] = [[R * 0.7, -0.07], [R, -0.05], [R, 0.05], [R * 0.86, 0.09]];
        b.lathe(rim, { axis: 'x', seg: 20, mat: 'gold', panel: 0 });
        b.lathe([[0.01, -0.06], [R * 0.88, -0.02], [R * 0.86, 0.06], [R * 0.5, 0.15], [0.01, 0.18]], { axis: 'x', seg: 20, mat: 'primary', panel: 0 });
        b.torus(R * 0.62, 0.05, { axis: 'x', at: [0.1, 0, 0], band: [R * 0.16, 0.07], seg: 20, mat: 'secondary', panel: 0 });
        if (p.face === 'petals') b.radial(6, () => b.prism([[-0.13 * R, R * 0.2], [0.13 * R, R * 0.2], [0.2 * R, R * 0.52], [0, R * 0.8], [-0.2 * R, R * 0.52]], 0.12, { axis: 'x', at: [0.14, 0, 0], mat: 'white', bevel: 0.03, panel: 0 }), { axis: 'x' });
        else b.radial(8, () => b.cyl(0.05, 0.08, { axis: 'x', at: [0.09, R * 0.79, 0], mat: 'steel', seg: 6, panel: 0 }), { axis: 'x', start: 22.5 });
        if (p.face === 'spike') b.cyl(R * 0.26, 0.5, { axis: 'x', at: [0.36, 0, 0], r2: 0.01, mat: 'steel', seg: 6, panel: 0 });
        b.lathe([[0.01, 0.12], [R * 0.32, 0.12], [R * 0.3, 0.22], [R * 0.16, 0.3], [0.01, 0.33]], { axis: 'x', seg: 12, mat: 'gold', panel: 0 });
        b.sphere(R * 0.12, { at: [0.31, 0, 0], mat: 'glow', seg: 8, rows: 5, panel: 0 });
      });
      for (const [a] of sample(0, () => [0])) b.box([0.16, 0.24, 0.24], { at: [0.08, 0, -0.34 + a!], mat: 'primary', bevel: 0.04, panel: 0 });
    }, { len: 0.9 });
  },
});
