import { choice, definePart, range, symmetric, type V2 } from '#engine';
import { shell } from '../_shapes.ts';
import { crown, neck } from './_neck.ts';

const SKULL: V2[] = symmetric([[0.2, -0.5], [0.44, -0.3], [0.5, 0.05], [0.32, 0.36], [0, 0.5]]);

export const wardenHelm = definePart({
  id: 'helm.warden', kind: 'helm', name: 'GATEKEEPER', blurb: 'The horns are not decoration. They are how you know which way it is looking.',
  tags: ['warden'],
  stats: { mass: 2, sensors: 12, armor: 11 },
  params: { size: range('Size', 0.85, 1.25, 1), jaw: range('Jaw', 0.6, 1.5, 1), brow: range('Brow', 0, 1.6, 1), eyes: choice('Eyes', ['slits', 'tee', 'one'], 'slits') },
  build(b, p) {
    neck(b, p.size, () => {
      const j = p.jaw;
      b.loft(SKULL, [[0.22, 0.6, 0.72, 0, -0.06], [0.46, 0.76, 0.92, 0, -0.03], [0.76, 0.74, 0.92, 0, -0.04], [0.96, 0.52, 0.68, 0, -0.08], [1.06, 0.2, 0.34, 0, -0.12]], { mat: 'primary', crease: 36, panel: 0.5 });
      b.box([0.5, 0.42, 0.3], { at: [0, 0.4, 0.2], mat: 'dark', bevel: 0.05, panel: 0 });
      if (p.eyes === 'one') { b.sphere(0.075, { at: [0, 0.55, 0.42], mat: 'glow', seg: 10, rows: 6, panel: 0 }); b.flare({ at: [0, 0.55, 0.5], r: 0.22 }); }
      else b.mirror(() => {
        b.prism([[0.05, 0], [0.25, 0.07], [0.27, 0.13], [0.06, 0.06]], 0.05, { at: [0, 0.5, 0.4], rot: [0, 28, 0], mat: 'glow', bevel: 0.008, panel: 0 });
        b.flare({ at: [0.15, 0.56, 0.42], r: 0.15 });
      });
      if (p.eyes === 'tee') b.box([0.045, 0.3, 0.04], { at: [0, 0.38, 0.41], mat: 'glow', bevel: 0.008, panel: 0 });
      b.mirror(() => {
        // Cheeks close in front of the mouth, with a gap between them.
        b.prism([[-0.22, 0.5], [0.14, 0.5], [0.4, 0.42], [0.5, 0.2], [0.42, 0.0 - 0.12 * j], [0.1, 0.02], [-0.18, 0.16]], 0.08, { axis: 'x', at: [0.24, 0, 0], rot: [0, 24, 0], mat: 'secondary', bevel: 0.025, panel: 0 });
        b.prism([[0.1, 0.5], [0.38, 0.44], [0.48, 0.22], [0.42, 0.2], [0.32, 0.36], [0.1, 0.42]], 0.11, { axis: 'x', at: [0.24, 0, 0], rot: [0, 24, 0], mat: 'gold', bevel: 0.015, panel: 0 });
        for (let i = 0; i < 3; i++) b.box([0.02, 0.05, 0.13], { at: [0.21, 0.28 - i * 0.09, 0.36], rot: [0, 24, 0], mat: 'dark', bevel: 0, panel: 0 });
        // Brow plate, hooked up at the outside.
        b.group({ at: [0, 0.66, 0.36], rot: [-24, 30, 0] }, () => b.prism([[0, -0.1], [0.22, -0.02], [0.42, 0.1 + 0.1 * p.brow], [0.3, 0.16], [0.12, 0.16], [0, 0.26 + 0.16 * p.brow]], 0.08, { mat: 'gold', bevel: 0.02, panel: 0 }));
      });
      // Ridge over the crown and a tail that covers the neck.
      b.prism([[0.36, 0.72], [0.2, 0.98], [-0.14, 1.14], [-0.46, 1.0], [-0.54, 0.7], [-0.4, 0.8], [-0.12, 1.0], [0.12, 0.9]], 0.1, { axis: 'x', mat: 'gold', bevel: 0.03, panel: 0 });
      for (let i = 0; i < 3; i++) shell(b, 0.4 + i * 0.04, 0.46 + i * 0.05, 0.42 - i * 0.12, 0.24 - i * 0.12, { arc: 190 - i * 14, turn: 180, squash: 1.05, t: 0.05, mat: i % 2 ? 'gold' : 'secondary', panel: 0 });
      crown(b, { horn: 'horn.tyrant', hornAt: [0.34, 0.74, 0.02], plumeAt: [0, 1.06, -0.2] });
    });
  },
});
