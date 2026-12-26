import { definePart, ngon, range } from '#engine';
import { ring } from './_mount.ts';

export const aegisNode = definePart({
  id: 'flak.aegis',
  kind: 'flak',
  name: 'AEGIS NODE',
  blurb: 'Raises a scale of hard light over its own patch of hull. Buy the full set.',
  tags: ['cathedral', 'alien', 'leviathan'],
  stats: { mass: 2, defense: 18, armor: 8, power: -8 },
  params: { radius: range('Field radius', 1, 3.6, 1.9), arc: range('Field arc', 30, 90, 56, 1), prongs: range('Prongs', 3, 6, 3) },
  build(b, p) {
    ring(b, 0.3, p.prongs * 2);
    // Emitter column: coil stack, gilded cup, a cut crystal hanging in the claws.
    b.lathe([[0.24, 0.08], [0.16, 0.16], [0.11, 0.18], [0.11, 0.3], [0.17, 0.35], [0.15, 0.39], [0.06, 0.36]], { seg: 10, mat: 'primary', panel: 0 });
    for (const y of [0.2, 0.25]) b.torus(0.125, 0.018, { at: [0, y, 0], seg: 10, tube: 3, mat: 'gold', panel: 0 });
    b.torus(0.17, 0.016, { at: [0, 0.36, 0], seg: 10, tube: 3, mat: 'gold', panel: 0 });
    b.joint('crystal', { axis: 'y', spin: 40, hidden: true }, () => b.loft(ngon(5), [[0.38, 0.03, 0.03], [0.52, 0.19, 0.19], [0.6, 0.17, 0.17], [0.8, 0.01, 0.01]], { mat: 'glow', crease: 0, panel: 0 }));
    b.radial(p.prongs, (i) => {
      // Claws close over the crystal in transit and open when the field goes up.
      b.joint(`prong${i}`, { at: [0, 0.1, 0.24], axis: 'x', min: -30, max: 50, rest: -4, deploy: 26, hidden: true }, () => {
        b.cyl(0.05, 0.13, { axis: 'x', mat: 'joint', seg: 7, panel: 0 });
        b.prism([[-0.05, 0], [0.06, -0.02], [0.13, 0.22], [0.11, 0.42], [0.0, 0.62], [-0.15, 0.74], [-0.05, 0.56], [0.02, 0.4], [0.03, 0.22]], 0.08, { axis: 'x', mat: 'primary', bevel: 0.018, panel: 0 });
        b.prism([[0.1, 0.12], [0.16, 0.24], [0.13, 0.42], [0.08, 0.5], [0.09, 0.26]], 0.035, { axis: 'x', mat: 'white', bevel: 0.008, panel: 0 });
        b.box([0.03, 0.18, 0.02], { at: [0, 0.31, 0.014], rot: [6, 0, 0], mat: 'glow', bevel: 0, panel: 0 });
      });
    });
    b.flare({ at: [0, 0.56, 0], r: 0.32, color: 'glow' });
    b.shield({ at: [0, 0.8 - p.radius * 0.42, 0], rot: [-90, 0, 0], r: p.radius, arc: p.arc, deployed: true });
  },
});
