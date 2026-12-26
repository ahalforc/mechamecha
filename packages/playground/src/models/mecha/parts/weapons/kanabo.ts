import { definePart, range, toggle } from '#engine';
import { grip, horn, slash } from './_kit.ts';

export const kanabo = definePart({
  id: 'weapon.kanabo',
  kind: 'weapon',
  name: 'GATE KNOCKER',
  blurb: 'Eight-sided iron club. Subtlety was never requisitioned.',
  tags: ['oni', 'bastion', 'blunt'],
  stats: { mass: 11, firepower: 42, armor: 4, mobility: -5 },
  params: {
    length: range('Club length', 1.6, 5, 3.3),
    girth: range('Girth', 0.6, 1.7, 1),
    flare: range('Taper', 0, 1, 0.55),
    studs: range('Stud rows', 2, 9, 6),
    ember: toggle('Ember core', false),
  },
  build(b, p) {
    const L = p.length, r0 = 0.2 * p.girth, r1 = r0 * (1 + p.flare * 1.3), z0 = 0.62;
    const r = (t: number) => r0 + (r1 - r0) * t;
    b.loft([[-0.5, -0.35], [-0.35, -0.5], [0.35, -0.5], [0.5, -0.35], [0.5, 0.35], [0.35, 0.5], [-0.35, 0.5], [-0.5, 0.35]], [[-0.8, 0.16, 0.16], [0, 0.13, 0.13], [0.44, 0.17, 0.17]], { axis: 'z', mat: 'hazard', panel: 0 });
    grip(b, -0.72, 0.4, { mat: 'hazard', band: 'white', r: 0.072, n: 7 });
    b.torus(0.15, 0.055, { axis: 'x', at: [0, 0, -0.98], mat: 'gold', seg: 14, tube: 6, panel: 0 });
    b.cyl(0.26, 0.12, { axis: 'z', at: [0, 0, 0.5], mat: 'gold', seg: 8, bevel: 0.03, panel: 0 });
    // Octagonal iron body with lacquered staves.
    const oct = Array.from({ length: 8 }, (_, i) => [Math.cos(((i + 0.5) / 8) * Math.PI * 2) * 0.5, Math.sin(((i + 0.5) / 8) * Math.PI * 2) * 0.5] as const);
    b.loft(oct, [[z0 - 0.06, r0 * 1.7, r0 * 1.7], [z0 + 0.1, r(0.03) * 2, r(0.03) * 2], [z0 + L * 0.94, r(1) * 2, r(1) * 2], [z0 + L, r(1) * 1.6, r(1) * 1.6]], { axis: 'z', mat: 'secondary', bias: 0.4, panel: 0 });
    for (const t of [0.05, 0.94]) b.cyl(r(t) * 1.14, 0.16, { axis: 'z', at: [0, 0, z0 + L * t], mat: 'gold', seg: 8, bevel: 0.03, panel: 0 });
    for (let j = 0; j < p.studs; j++) {
      const t = 0.15 + (0.7 * j) / Math.max(1, p.studs - 1), q = r(t);
      b.radial(4, () => b.cyl(q * 0.42, q * 0.75, { r2: 0.01, at: [0, q * 1.22, z0 + L * t], mat: 'steel', bias: 0.4, seg: 4, panel: 0 }), { axis: 'z', start: j % 2 ? 45 : 0 });
    }
    b.radial(4, () => b.box([r0 * 0.72, 0.06, L * 0.76], { at: [0, r(0.5) * 0.93, z0 + L * 0.5], rot: [-Math.atan2(r1 - r0, L) * 57.3, 0, 0], mat: p.ember ? 'heat' : 'primary', bevel: 0.01, panel: 0 }), { axis: 'z', start: 22.5 });
    // Horned crown.
    b.cyl(r(1) * 0.7, 0.14, { axis: 'z', at: [0, 0, z0 + L + 0.04], mat: 'steel', seg: 8, bevel: 0.05, panel: 0 });
    b.radial(4, () => horn(b, [[0, r(1) * 0.8, z0 + L * 0.93, r(1) * 0.26], [0, r(1) * 1.5, z0 + L + 0.06, r(1) * 0.2], [0, r(1) * 1.6, z0 + L + 0.42 * p.girth, 0.008]], { mat: 'steel' }), { axis: 'z', start: 45 });
    slash(b, z0 + L, 'heat', 'great');
  },
});
