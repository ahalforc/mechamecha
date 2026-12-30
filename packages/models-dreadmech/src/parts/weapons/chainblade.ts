import { bolts, definePart, hose, range, toggle } from '#engine';
import { haft, slab, slash } from '../_shapes.ts';

export const chainblade = definePart({
  id: 'weapon.chainblade',
  kind: 'weapon',
  name: 'TIMBER',
  blurb: 'Teeth the size of doors. What it says when it starts can be heard in the next town.',
  tags: ['titan', 'bulwark', 'blade'],
  stats: { mass: 20, firepower: 66, mobility: -4 },
  params: { length: range('Bar', 3.4, 5.6, 4.4), teeth: range('Teeth', 10, 22, 16, 1), guard: toggle('Hand guard', true) },
  build(b, p) {
    const L = p.length, z0 = 1.0, len = L - z0;
    haft(b, -0.9, 0.5, 0.11);
    slab(b, [0.7, 0.9, 1.1], { at: [0, 0.04, 0.86], mat: 'primary', cut: 0.14 });
    b.cyl(0.34, 0.86, { axis: 'x', at: [0, 0.04, 0.86], mat: 'joint', seg: 14, bevel: 0.05, panel: 0 });
    b.mirror(() => { b.cyl(0.1, 0.7, { axis: 'z', at: [0.3, 0.42, 0.5], rot: [16, 0, 0], mat: 'steel', seg: 8, panel: 0 }); bolts(b, [[-1.2, 0.3], [-1.2, -0.22], [-0.52, -0.22]], 0.045, { at: [0.355, 0, 0], rot: [0, 90, 0] }); });
    hose(b, [0.2, 0.44, 0.6], [0.14, 0.3, 1.6], [0.1, 0.3, 0], 0.05);
    b.prism([[z0, 0.3], [L - 0.24, 0.26], [L, 0], [L - 0.24, -0.26], [z0, -0.3]], 0.24, { axis: 'x', mat: 'secondary', bevel: 0.05 });
    b.prism([[z0 + 0.4, 0.13], [L - 0.7, 0.1], [L - 0.7, -0.1], [z0 + 0.4, -0.13]], 0.3, { axis: 'x', mat: 'white', bevel: 0.03, panel: 0 });
    // The chain does not travel, it only shakes. At this size nobody can tell.
    b.joint('chain', { slide: 'z', min: -0.1, max: 0.1, rest: 0, sway: [0.05, 9, 0], hidden: true }, () => {
      const n = p.teeth;
      for (let i = 0; i < n; i++) for (const y of [1, -1]) {
        const z = z0 + 0.3 + ((i + (y > 0 ? 0 : 0.5)) / n) * (len - 0.55);
        b.prism([[z - 0.09, 0.26 * y], [z + 0.13, 0.26 * y], [z + 0.1 * y + 0.05, 0.48 * y]], 0.16, { axis: 'x', mat: 'steel', bevel: 0.015, panel: 0 });
      }
      b.prism([[L - 0.16, 0.2], [L + 0.2, 0.06], [L + 0.2, -0.06], [L - 0.16, -0.2]], 0.16, { axis: 'x', mat: 'steel', bevel: 0.02, panel: 0 });
    });
    if (p.guard) b.tube([[0, 0.5, 0.5], [0, 0.66, 0.1], [0, 0.54, -0.5], [0, 0.1, -0.8]], 0.06, { mat: 'joint', panel: 0 });
    slash(b, L + 0.2, 'saw');
  },
});
