import { bellows, definePart, hub, range, squircle, strip } from '#engine';
import { shell } from '../torsos/_shapes.ts';
import { hand } from './_hand.ts';

export const seraphArm = definePart({
  id: 'arm.seraph',
  kind: 'arm',
  name: 'SERAPH',
  blurb: 'Slim myomer arm with traces running to the wrist.',
  tags: ['seraph'],
  stats: { mass: 4, armor: 8, mobility: 8, strength: 10 },
  params: {
    length: range('Length', 0.8, 1.4, 1),
    bulk: range('Bulk', 0.7, 1.5, 1),
  },
  build(b, p) {
    const up = 1.5 * p.length, low = 1.6 * p.length, k = p.bulk;
    const limb = squircle(2.6, 12);
    b.joint('shoulderPitch', { axis: 'x', min: -180, max: 75, label: 'Shoulder swing' }, () => {
      b.sphere(0.33, { mat: 'joint', panel: 0 });
      b.joint('pauldronLift', { axis: 'z', min: -30, max: 100, follow: ['shoulderRoll', 0.55], hidden: true }, () => {
        b.socket('pauldron', { at: [0.12, 0.16, 0], accepts: 'pauldron', label: 'Pauldron', default: 'pauldron.seraph' });
      });
      b.joint('shoulderRoll', { axis: 'z', min: -15, max: 150, rest: 14, label: 'Shoulder spread' }, () => {
        b.joint('armTwist', { axis: 'y', min: -90, max: 90, label: 'Arm twist' }, () => {
          b.cyl(0.2 * k, 0.4, { at: [0, -0.3, 0], mat: 'frame', panel: 0 });
          b.loft(limb, [[-0.34, 0.42 * k, 0.46 * k], [-0.6, 0.56 * k, 0.6 * k, 0.02, 0], [-1.0 * p.length, 0.5 * k, 0.56 * k, 0.02, 0], [-up + 0.16, 0.36 * k, 0.4 * k]], { mat: 'primary', circuit: 1, crease: 50, panel: 1.2 });
          b.loft(limb, [[-0.5, 0.3 * k, 0.5 * k, -0.16 * k, 0], [-0.9 * p.length, 0.34 * k, 0.5 * k, -0.17 * k, 0], [-up + 0.24, 0.2 * k, 0.32 * k, -0.12 * k, 0]], { mat: 'secondary', circuit: 0.8, crease: 50 });
          // Cuff over the elbow, cut away at the back so the joint can fold.
          b.group({ at: [0, -up, 0], scale: [k, 1, k] }, () => shell(b, 0.23, 0.3, 0.5, 0.06, { arc: 200, turn: 30, squash: 1.05, dip: 0.12, peak: -0.1, t: 0.05, mat: 'primary', bias: 0.5, panel: 0 }));
          b.joint('elbow', { at: [0, -up, 0], axis: 'x', min: -145, max: 5, rest: -14, label: 'Elbow' }, () => {
            hub(b, 0.21 * k, 0.46 * k);
            bellows(b, 0.17 * k, 0.26, 4, { at: [0, -0.16, 0], mat: 'frame' });
            b.loft(limb, [[-0.2, 0.36 * k, 0.42 * k], [-0.48, 0.6 * k, 0.68 * k, 0.03, -0.03], [-0.86 * p.length, 0.54 * k, 0.6 * k, 0.03, -0.02], [-low + 0.14, 0.3 * k, 0.36 * k]], { mat: 'secondary', circuit: 1, crease: 50, panel: 1.2 });
            // Outer vambrace in two layers, pointing back past the elbow.
            b.prism([[-0.46, 0.26], [-0.12, 0.02], [0.3, -0.36], [0.26, -0.9 * p.length], [0.06, -low + 0.16], [-0.16, -low + 0.3], [-0.38, -0.7]], 0.18, { axis: 'x', at: [0.27 * k, 0, 0], rot: [0, 0, -2], mat: 'primary', bevel: 0.06, circuit: 0.7, panel: 1.2 });
            b.prism([[-0.3, 0.02], [-0.08, -0.12], [0.17, -0.42], [0.13, -0.86 * p.length], [-0.02, -low + 0.42], [-0.24, -0.72]], 0.26, { axis: 'x', at: [0.27 * k, 0, 0], rot: [0, 0, -2], mat: 'white', bevel: 0.04, panel: 0 });
            strip(b, [0.035, 0.46], { at: [0.27 * k + 0.115, -0.72, -0.04], rot: [0, 90, -2] });
            b.box([0.08, 0.13, 0.17], { at: [0.27 * k + 0.12, -0.27, -0.06], mat: 'gold', bevel: 0.02, panel: 0 });
            // Wrist: flared cuff ring.
            b.cyl(0.21 * k, 0.12, { r2: 0.17 * k, at: [0, -low + 0.14, 0], mat: 'joint', seg: 12, bevel: 0.025, panel: 0 });
            b.socket('forearm', { at: [0.36 * k, -0.7, 0], accepts: 'forearm', label: 'Forearm mount' });
            b.group({ at: [0, -low, 0] }, () => hand(b, { size: 0.95 * Math.sqrt(k) }));
          });
        });
      });
    });
  },
});

