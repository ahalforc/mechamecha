import { choice, definePart, range, strip, symmetric, toggle, type V2 } from '#engine';
import { neck } from './_neck.ts';

/** Helm from above: a beak in front, broad at the temples. */
const HELM: V2[] = symmetric([[0.2, -0.5], [0.42, -0.36], [0.5, 0.0], [0.34, 0.3], [0, 0.5]]);

export const fenrirHead = definePart({
  id: 'head.fenrir',
  kind: 'head',
  name: 'VALRAVN',
  blurb: 'Beaked helm with one lens over the brow. It is hard to say where it is looking until it is too late.',
  tags: ['fenrir'],
  stats: { mass: 2, sensors: 18, armor: 9 },
  params: {
    size: range('Size', 0.8, 1.4, 1.05),
    beak: range('Beak', 0.4, 2, 1),
    crest: range('Crest', 0, 2, 1),
    ears: range('Ear blades', 0, 2, 1),
    face: choice('Face', ['visor', 'eyes', 'sealed'], 'visor'),
    gem: toggle('Brow lens', true),
  },
  build(b, p) {
    neck(b, p.size, () => {
      const k = p.beak;
      b.loft(HELM, [[0.16, 0.42, 0.5, 0, -0.08], [0.4, 0.6, 0.84, 0, -0.04], [0.64, 0.62, 0.92, 0, -0.03], [0.82, 0.46, 0.7, 0, -0.1], [0.92, 0.2, 0.38, 0, -0.18]], { mat: 'primary', crease: 34, panel: 0.6 });
      b.box([0.42, 0.24, 0.3], { at: [0, 0.4, 0.16], mat: 'dark', bevel: 0.04, panel: 0 });
      // Jaw: a dark muzzle below, armour wrapping round from the cheeks.
      b.prism([[0.0, 0.34], [0.38, 0.36], [0.5 + 0.06 * k, 0.24], [0.36, 0.08], [0.04, 0.08]], 0.2, { axis: 'x', mat: 'steel', bevel: 0.04, panel: 0 });
      if (p.face === 'visor') {
        b.mirror(() => b.prism([[0, 0], [0.24, 0.07], [0.27, 0.13], [0.0, 0.08]], 0.06, { at: [0, 0.4, 0.42], rot: [-6, 38, 0], mat: 'glow', bevel: 0.008, panel: 0 }));
        b.flare({ at: [0, 0.45, 0.5], r: 0.24 });
      } else if (p.face === 'eyes') b.mirror(() => {
        b.prism([[0.04, 0], [0.2, 0.06], [0.2, 0.12], [0.05, 0.05]], 0.06, { at: [0, 0.4, 0.4], rot: [0, 30, 0], mat: 'glow', bevel: 0.005, panel: 0 });
        b.flare({ at: [0.12, 0.45, 0.42], r: 0.12 });
      });
      else b.mirror(() => b.prism([[0, -0.06], [0.28, 0.02], [0.28, 0.16], [0, 0.1]], 0.05, { at: [0, 0.4, 0.42], rot: [-6, 38, 0], mat: 'steel', bevel: 0.02, panel: 0 }));
      b.mirror(() => {
        // Brow plate: runs out over the visor into the beak.
        b.group({ at: [0, 0.62, 0.1], rot: [18, 0, 0] }, () => b.prism([[0, -0.16], [0.3, -0.2], [0.34, 0.12], [0.2, 0.28], [0, 0.34 + 0.34 * k]], 0.1, { axis: 'y', mat: 'white', bevel: 0.03, panel: 0 }));
        // Cheek blade.
        b.prism([[-0.2, 0.46], [0.12, 0.44], [0.46, 0.3], [0.54, 0.1], [0.24, 0.12], [-0.1, 0.2]], 0.08, { axis: 'x', at: [0.27, 0, 0], rot: [0, 16, 0], mat: 'primary', bevel: 0.025, panel: 0 });
        b.prism([[-0.1, 0.38], [0.18, 0.36], [0.34, 0.24], [0.02, 0.24]], 0.11, { axis: 'x', at: [0.27, 0, 0], rot: [0, 16, 0], mat: 'tertiary', bevel: 0.015, panel: 0 });
        // Ear blades sweep up and back.
        if (p.ears > 0.05) {
          const e = p.ears;
          b.prism([[0.12, 0.4], [0.06, 0.62], [-0.3 * e, 0.82 + 0.34 * e], [-0.24, 0.56], [-0.12, 0.34]], 0.09, { axis: 'x', at: [0.34, 0, -0.02], rot: [0, 0, -9], mat: 'tertiary', bevel: 0.03, panel: 0 });
          b.prism([[-0.02, 0.4], [-0.1, 0.52], [-0.62 * e, 0.6 + 0.2 * e], [-0.34, 0.4]], 0.06, { axis: 'x', at: [0.36, 0, -0.06], rot: [0, 6, -4], mat: 'primary', bevel: 0.02, panel: 0 });
        }
        strip(b, [0.16, 0.025], { at: [0.312, 0.58, -0.06], rot: [0, 84, 0] });
      });
      // Crest fin along the skull.
      if (p.crest > 0.05) {
        const c = p.crest;
        b.prism([[0.24, 0.78], [0.02, 0.88 + 0.06 * c], [-0.36 - 0.3 * c, 1.0 + 0.4 * c], [-0.4, 0.86], [-0.42, 0.6], [-0.1, 0.72]], 0.09, { axis: 'x', mat: 'tertiary', bevel: 0.03, panel: 0 });
        b.prism([[0.2, 0.8], [0.0, 0.93 + 0.06 * c], [-0.2 - 0.2 * c, 0.98 + 0.28 * c], [-0.2, 0.86]], 0.05, { axis: 'x', mat: 'trim', bevel: 0.01, panel: 0 });
      }
      if (p.gem) {
        b.cyl(0.115, 0.08, { axis: 'z', at: [0, 0.76, 0.33], rot: [-34, 0, 0], mat: 'secondary', seg: 12, bevel: 0.02, panel: 0 });
        b.sphere(0.085, { at: [0, 0.78, 0.36], mat: 'glow', seg: 10, rows: 6, squash: [1, 1, 0.6], panel: 0 });
      }
      b.prism([[-0.2, 0.2], [-0.44, 0.24], [-0.52, 0.42], [-0.3, 0.6]], 0.32, { axis: 'x', mat: 'secondary', bevel: 0.04, panel: 0 });
      b.mirror((s) => b.socket(`crest.${s}`, { at: [0.4, 0.5, -0.12], accepts: 'crest', label: `Antenna ${s}` }));
    });
  },
});
