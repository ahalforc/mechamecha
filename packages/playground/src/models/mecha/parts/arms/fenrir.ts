import { definePart, hub, range, rect, strip, symmetric, toggle, type V2 } from '#engine';
import { hand } from './_hand.ts';
import { armRig } from './_rig.ts';

/** Vambrace from above: an edge outward, flat on the inside. */
const EDGE: V2[] = [[-0.44, -0.4], [0.1, -0.5], [0.5, -0.06], [0.42, 0.24], [0.06, 0.5], [-0.44, 0.38]];
const LIMB: V2[] = symmetric([[0.28, -0.5], [0.5, -0.2], [0.46, 0.22], [0.2, 0.5]]);

export const fenrirArm = definePart({
  id: 'arm.fenrir',
  kind: 'arm',
  name: 'FENRISULFR',
  blurb: 'Fencer’s arm. Long lever, light wrist, and a rail on the outside for whatever cuts best.',
  tags: ['fenrir'],
  stats: { mass: 3, armor: 7, mobility: 9, strength: 7 },
  params: {
    length: range('Length', 0.85, 1.45, 1.06),
    bulk: range('Bulk', 0.75, 1.4, 1),
    cuff: range('Cuff blades', 0, 1.8, 1),
    seams: toggle('Lit seams', true),
  },
  build(b, p) {
    const up = 1.5 * p.length, low = 1.6 * p.length, k = p.bulk;
    armRig(b, {
      up,
      pauldron: 'pauldron.fenrir',
      shoulder: () => { b.sphere(0.29 * k, { mat: 'joint', panel: 0 }); b.torus(0.27 * k, 0.05, { axis: 'x', at: [0.08, 0, 0], mat: 'gold', seg: 18, tube: 4, panel: 0 }); },
      upper: () => {
        b.loft(LIMB, [[-0.1, 0.4 * k, 0.44 * k], [-0.5, 0.5 * k, 0.56 * k, 0.02, 0], [-up + 0.3, 0.38 * k, 0.42 * k], [-up + 0.12, 0.3 * k, 0.32 * k]], { mat: 'primary', bias: -0.5, crease: 40 });
        b.prism([[-0.24, -0.26], [0.2, -0.22], [0.3, -0.54], [0.12, -up + 0.22], [-0.16, -up + 0.3], [-0.3, -0.66]], 0.14, { axis: 'x', at: [0.24 * k, 0, 0], rot: [0, 0, 3], mat: 'primary', bevel: 0.05, panel: 0.6 });
        b.prism([[-0.2, -0.34], [0.2, -0.34], [0.16, -0.8], [0, -1.02], [-0.16, -0.8]], 0.1, { at: [0.02, 0, 0.27 * k], mat: 'white', bevel: 0.035, panel: 0 });
        if (p.seams) strip(b, [0.035, 0.26], { at: [0.318 * k, -0.7, 0.02], rot: [0, 90, 0] });
      },
      fore: () => {
        hub(b, 0.21 * k, 0.44 * k, { cap: 'gold' });
        // Elbow blade.
        b.prism([[-0.1, 0.16], [-0.3 * k, 0.24 + 0.2 * p.cuff], [-0.42 * k, 0.06], [-0.34 * k, -0.34], [-0.1, -0.3]], 0.16, { axis: 'x', at: [0.03, 0, 0], mat: 'tertiary', bevel: 0.04, panel: 0 });
        b.loft(rect(0.12), [[-0.1, 0.26 * k, 0.28 * k], [-low + 0.04, 0.22 * k, 0.24 * k]], { mat: 'frame', panel: 0 });
        b.loft(EDGE, [[-0.2, 0.46 * k, 0.5 * k, 0.03, 0], [-0.5, 0.64 * k, 0.66 * k, 0.05, 0.01], [-low + 0.42, 0.48 * k, 0.52 * k, 0.03, 0], [-low + 0.2, 0.38 * k, 0.42 * k, 0.02, 0]], { mat: 'primary', crease: 30, panel: 0.8 });
        b.prism([[-0.18 * k, -0.3], [0.16 * k, -0.24], [0.24 * k, -0.6], [0.1 * k, -low + 0.3], [-0.12 * k, -low + 0.4]], 0.12, { at: [0.02, 0, 0.3 * k], mat: 'white', bevel: 0.04, panel: 0 });
        b.prism([[-0.06, -0.52], [0.06, -0.48], [0.04, -low + 0.52], [-0.04, -low + 0.6]], 0.05, { at: [0.02, 0, 0.365 * k], mat: p.seams ? 'glow' : 'secondary', bevel: 0.01, panel: 0, bias: -0.6 });
        // Cuff: three small blades around the wrist, pointing past it.
        if (p.cuff > 0.05) for (const [x, z, yaw] of [[0.24, 0.02, 90], [0.02, 0.24, 0], [0.02, -0.24, 180]] as const) {
          b.group({ at: [x * k, -low + 0.34, z * k], rot: [0, yaw, 0] }, () => b.prism([[-0.16, 0.14], [0.16, 0.14], [0.12, -0.12], [0, -0.16 - 0.2 * p.cuff], [-0.12, -0.12]], 0.08, { rot: [-8, 0, 0], mat: 'secondary', bevel: 0.025, panel: 0 }));
        }
        b.socket('forearm', { at: [0.32 * k, -0.74, 0], accepts: 'forearm', label: 'Forearm mount', default: 'forearm.tonfa' });
        b.group({ at: [0.01, -low, 0] }, () => hand(b, { size: 0.98, plate: 'secondary' }));
      },
    });
  },
});
