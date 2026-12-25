import { PROFILE, definePart, hose, range, strip } from '#engine';
import { charge } from '../reactors/_fx.ts';
import { NECK, onNeck, root } from './_mount.ts';

export const aegis = definePart({
  id: 'prow.aegis',
  kind: 'prow',
  name: 'PARASOL OF ATHENA',
  blurb: 'Opens like a flower and puts a second bow in front of the first.',
  tags: ['leviathan', 'alien', 'cathedral'],
  stats: { mass: 45, defense: 80, armor: 60, power: -100 },
  params: {
    boom: range('Boom', 1.2, 6, 2.2),
    petals: range('Petals', 4, 10, 6),
    petal: range('Petal length', 0.8, 3, 1.8),
    bloom: range('Combat bloom', 20, 85, 58, 1),
    field: range('Field radius', 3, 10, 6, 0.1),
    arc: range('Field arc', 25, 80, 48, 1),
    neck: NECK,
  },
  build: (b, p) => onNeck(b, p.neck, () => {
    const z = p.boom, P = p.petal, w = (Math.PI * 0.98) / p.petals;
    root(b, 0.9, 1.0);
    b.loft(PROFILE.oct, [[0.7, 0.66, 0.7], [z - 0.1, 0.5, 0.5]], { axis: 'z', mat: 'joint', panel: 0.6 });
    for (let i = 0; i < 3; i++) b.torus(0.36, 0.06, { axis: 'z', at: [0, 0, 0.95 + ((z - 1) * (i + 0.5)) / 3], seg: 16, tube: 4, mat: 'gold', panel: 0 });
    b.lathe([[0.3, z - 0.35], [0.56, z - 0.2], [0.62, z + 0.02], [0.46, z + 0.14], [0.24, z + 0.18]], { axis: 'z', seg: 16, mat: 'primary', panel: 0 });
    b.radial(p.petals, (i) => {
      hose(b, [0, 0.5, z - 0.15], [0, 0.3, z - 0.9 > 0.5 ? z - 0.9 : 0.5], [0, 0.22, 0], 0.045, 'dark');
      b.joint(`petal${i}`, { at: [0, 0.48, z], axis: 'x', min: -10, max: 100, rest: 3, deploy: p.bloom, hidden: true }, () => {
        // Petal lies along +Z when shut and cups outward when open.
        b.prism([[-w * 0.34, -0.1], [w * 0.34, -0.1], [w * 0.62, P * 0.45], [w * 0.4, P * 0.85], [0, P], [-w * 0.4, P * 0.85], [-w * 0.62, P * 0.45]], 0.09, { rot: [90, 0, 0], mat: 'primary', bevel: 0.03, panel: 0.8 });
        b.prism([[-w * 0.16, 0], [w * 0.16, 0], [w * 0.28, P * 0.45], [0, P * 0.84], [-w * 0.28, P * 0.45]], 0.15, { rot: [90, 0, 0], mat: 'white', bevel: 0.03, panel: 0 });
        strip(b, [0.05, P * 0.6], { at: [0, -0.085, P * 0.42], rot: [90, 0, 0] });
        b.box([0.12, 0.14, 0.2], { at: [0, 0.06, 0], mat: 'joint', bevel: 0.03, panel: 0 });
        b.box([0.06, 0.06, 0.1], { at: [0, 0, P + 0.02], mat: 'energy', bevel: 0, panel: 0 });
      });
    }, { axis: 'z' });
    b.cyl(0.16, P * 0.5, { r2: 0.05, axis: 'z', at: [0, 0, z + 0.14 + P * 0.25], mat: 'gold', seg: 8, panel: 0 });
    charge(b, { at: [0, 0, z + P * 0.6], r: 0.42, min: 0.2 });
    // The dome sits ahead of the petals with its open side toward the ship.
    b.shield({ at: [0, 0, z + P * 0.6 + 1.1 - p.field], r: p.field, arc: p.arc, deployed: true });
  }),
});
