import { PROFILE, choice, definePart, hub, piston, range, squircle, symmetric, vent, type Opt, type PartBuilder, type Station, type V2, type V3 } from '#engine';
import { shell } from '../torsos/_shapes.ts';

/** Shin section seen from above: keeled at the front, broad in the middle, flat at the back. */
const KEEL: V2[] = symmetric([[0.22, -0.5], [0.44, -0.34], [0.5, -0.04], [0.47, 0.15], [0.3, 0.34], [0, 0.5]]);

/** Loft cut into bands, each a step darker than the last, so the limb runs out into shadow. */
function fade(b: PartBuilder, profile: readonly V2[], bands: readonly (readonly Station[])[], from: number, step: number, o: Opt) {
  bands.forEach((st, i) => b.loft(profile, st, { ...o, bias: from - step * i }));
}

/** Drawn light trace, for the runs that should not be left to the circuit texture. */
const trace = (b: PartBuilder, pts: readonly V3[], r = 0.017) => b.tube(pts, r, { mat: 'glow', bias: -1.9, smooth: false, seg: 4, panel: 0 });

export const seraphLeg = definePart({
  id: 'leg.seraph',
  kind: 'leg',
  name: 'SERAPH',
  blurb: 'Digitigrade spike legs built to hover, not to walk.',
  tags: ['seraph'],
  stats: { mass: 7, armor: 14, mobility: 16, thrust: 12 },
  params: {
    length: range('Length', 0.8, 1.35, 1),
    bulk: range('Bulk', 0.75, 1.4, 1),
    greave: range('Greave flare', 0.6, 1.5, 1),
    drum: range('Knee drum', 0, 1.5, 1),
    foot: choice('Foot', ['spike', 'talon', 'boot'], 'spike'),
  },
  build(b, p) {
    const up = 2.05 * p.length, low = 2.35 * p.length, k = p.bulk, g = p.greave * k;
    const limb = squircle(2.6, 14), spike = p.foot === 'spike';
    b.joint('hipPitch', { axis: 'x', min: -120, max: 60, label: 'Hip swing' }, () => {
      b.joint('hipRoll', { axis: 'z', min: -20, max: 80, rest: 5, label: 'Hip spread' }, () => {
        b.joint('hipTwist', { axis: 'y', min: -45, max: 60, rest: 6, label: 'Hip turnout' }, () => {
          b.sphere(0.3 * k, { mat: 'joint', panel: 0 });
          b.loft(limb, [[-0.05, 0.6 * k, 0.72 * k, 0.05, 0], [-0.46, 0.86 * k, 0.98 * k, 0.06, 0.02], [-1.0, 0.76 * k, 0.88 * k, 0.03, 0.04], [-up + 0.2, 0.46 * k, 0.54 * k, 0, 0.02]], { mat: 'primary', circuit: 0.9, crease: 50 });
          b.loft(limb, [[-0.24, 0.4 * k, 0.72 * k, -0.2 * k, -0.06], [-0.8, 0.44 * k, 0.8 * k, -0.22 * k, -0.08], [-up + 0.26, 0.3 * k, 0.48 * k, -0.11 * k, -0.05]], { mat: 'secondary', circuit: 1, crease: 50 });
          // Cream cuisse down the front of the thigh, drawn out to a point.
          b.group({ at: [0.05, 0, 0.03], scale: [k, 1, k] }, () => {
            shell(b, 0.47, 0.4, -0.26, -1.12 * p.length, { arc: 84, turn: 24, squash: 1.12, belly: 0.075, dip: 0.36, peak: 0.1, t: 0.07, mat: 'white', panel: 0.8 });
            shell(b, 0.5, 0.505, -0.3, -0.5, { arc: 58, turn: 24, squash: 1.12, belly: 0.015, dip: 0.12, t: 0.05, mat: 'tertiary', panel: 0 });
          });
          // Hip bearing.
          b.group({ at: [0.49 * k, -0.5, 0.0], rot: [0, 0, -4] }, () => {
            b.cyl(0.23, 0.08, { axis: 'x', mat: 'primary', bias: 0.5, seg: 18, bevel: 0.025, panel: 0 });
            b.torus(0.17, 0.02, { axis: 'x', at: [0.045, 0, 0], mat: 'dark', seg: 18, tube: 4, panel: 0 });
            b.cyl(0.07, 0.12, { axis: 'x', mat: 'gold', seg: 8, bevel: 0.02, panel: 0 });
          });
          // Knee cap rides on the thigh and overlaps the joint.
          b.group({ at: [0, -up, 0], scale: [k, 1, k] }, () => {
            shell(b, 0.27, 0.42, 0.72, 0.02, { arc: 190, squash: 1.06, belly: 0.09, dip: 0.12, t: 0.07, mat: 'primary', bias: 0.3, panel: 0.6 });
            shell(b, 0.425, 0.435, 0.1, 0.03, { arc: 196, squash: 1.06, dip: 0.12, t: 0.06, mat: 'secondary', panel: 0 });
          });
          b.joint('knee', { at: [0, -up, 0], axis: 'x', min: -5, max: 145, rest: 14, label: 'Knee' }, () => {
            hub(b, 0.25 * k, 0.66 * k);
            b.cyl(0.19 * k, 0.4, { at: [0, -0.18, 0], mat: 'frame', panel: 0 });
            b.box([0.2, 0.22, 0.16], { at: [0, 0.02, 0.4], mat: 'joint', bevel: 0.04, panel: 0 });
            b.socket('knee', { at: [0, 0.05, 0.48], accepts: 'knee', label: 'Knee mount' });
            piston(b, [0.16 * k, 0.12, -0.26], [0.18 * k, -0.62, -0.38], 0.055);
            // Greave: a flared bell that runs down to a point, darker with every band.
            const cut = -34;
            const st = (t: number, x: number, z: number, oz: number, tilt = 0): Station => ({ t: t * p.length, s: [x, z], o: [0, oz], tilt });
            const mid = [st(-1.2, 0.96 * g, 1.16 * g, -0.05, cut), st(-1.52, 0.8 * g, 0.98 * g, -0.03, cut), st(-1.8, 0.62 * g, 0.8 * g, -0.01, cut)] as const;
            const end = { t: -low + 0.02, s: [0.36 * k, 0.48 * k] as V2, o: [0, 0.03] as V2 };
            fade(b, KEEL, [[st(-0.16, 0.76 * g, 0.72 * g, -0.03), st(-0.46, 0.98 * g, 1.08 * g, -0.05), mid[0]], [mid[0], mid[1]], [mid[1], mid[2]]], 0.15, 0.65, { mat: 'primary', circuit: 0.8, crease: 38, panel: 1.2 });
            b.loft(KEEL, [mid[2], end], { mat: 'secondary', circuit: 1, crease: 38, bias: -0.3, panel: 1.2 });
            // Collar with a lit lip.
            shell(b, 0.6 * g, 0.5 * g, 0.02, -0.52, { arc: 262, squash: 1.12, peak: 0.16, raise: -0.16, dip: 0.2, seg: 14, t: 0.08, mat: 'primary', bias: 0.5, panel: 0.7 });
            trace(b, Array.from({ length: 15 }, (_, i): V3 => {
              const f = i / 7 - 1, a = f * 2.28;
              return [Math.sin(a) * 0.592 * g, 0.12 - Math.abs(f) * 0.32, Math.cos(a) * 0.592 * 1.12 * g];
            }), 0.022);
            // Bright keel plate, carried down past the first dark band.
            b.prism([[0.42 * g, -0.42], [0.62 * g, -0.6], [0.62 * g, -1.1 * p.length], [0.42 * g, -1.86 * p.length], [0.3 * g, -1.7 * p.length], [0.36 * g, -1.0]], 0.17 * k, { axis: 'x', mat: 'primary', bevel: 0.05, bias: 0.9, panel: 0 });
            // Calf: navy shell split by a hot slot.
            b.loft(limb, [[-0.42, 0.56 * g, 0.5 * g, 0, -0.42 * g], [-0.95 * p.length, 0.6 * g, 0.52 * g, 0, -0.46 * g], [-1.95 * p.length, 0.22 * g, 0.26 * g, 0, -0.2 * g]], { mat: 'secondary', circuit: 1, crease: 50 });
            b.prism([[-0.5 * g, -1.3 * p.length], [-0.62 * g, -1.62 * p.length], [-0.34 * g, -2.2 * p.length], [-0.2 * g, -1.9 * p.length]], 0.1, { axis: 'x', mat: 'primary', bias: -0.4, bevel: 0.03, panel: 0 });

            // Light slit on the front outer face, with drawn traces running out of it.
            b.group({ at: [0.2 * g, -1.13 * p.length, 0.405 * g], rot: [7, 30, 0] }, () => {
              b.prism([[0, 0.36], [0.075, 0.26], [0.075, -0.26], [0, -0.36], [-0.075, -0.26], [-0.075, 0.26]], 0.1, { mat: 'dark', bevel: 0.02, panel: 0 });
              b.box([0.07, 0.48, 0.14], { mat: 'glow', bevel: 0.02, panel: 0 });
              trace(b, [[0, 0.24, 0.05], [0, 0.46, 0.03], [-0.07, 0.56, 0.01], [-0.07, 0.68, -0.05]]);
              trace(b, [[0, -0.24, 0.05], [0, -0.56, 0.0], [0.06, -0.66, -0.02]]);
              b.flare({ at: [0, 0, 0.12], r: 0.4 });
            });
            // Thruster drum on the outside of the knee.
            if (p.drum > 0.05) {
              const d = 0.46 * p.drum * k;
              b.group({ at: [0.56 * g + 0.08, -0.02, -0.16] }, () => {
                b.lathe([[d * 0.7, -0.16], [d, -0.1], [d, 0.06], [d * 0.86, 0.15], [d * 0.3, 0.18]], { axis: 'x', seg: 22, mat: 'primary', bias: 0.2, panel: 0.8, crease: 30 });
                b.torus(d * 0.76, 0.016, { axis: 'x', at: [0.165, 0, 0], seg: 22, tube: 4, mat: 'dark', panel: 0 });
                b.cyl(d * 0.3, 0.1, { axis: 'x', at: [0.17, 0, 0], seg: 12, bevel: 0.025, mat: 'joint', panel: 0 });
                b.cyl(d * 0.13, 0.14, { axis: 'x', at: [0.18, 0, 0], seg: 8, mat: 'glow', panel: 0 });
                trace(b, [[0.19, -d * 0.24, d * 0.1], [0.185, -d * 0.52, d * 0.22], [0.16, -d * 0.72, d * 0.22]]);
                b.cyl(0.1, 0.34, { axis: 'x', at: [-0.24, 0, 0], mat: 'joint', seg: 10, panel: 0 });
                b.box([0.28, d * 1.24, d * 0.7], { at: [0, -d * 0.12, -d * 0.86], mat: 'frame', bevel: 0.05, panel: 0 });
                vent(b, [0.2, d * 0.96], { at: [0, -d * 0.12, -d * 1.22], rot: [0, 180, 0], glow: 'heat', slats: 4 });
                b.flame({ at: [0, -d * 0.12, -d * 1.24], r: 0.15 * p.drum, len: 1.4, color: 'heat' });
              });
            }
            b.socket('calf', { at: [0, -0.95, -0.62 * g], accepts: 'calf', label: 'Calf mount' });

            // A spike foot stays in line with the shin, whatever the pose asks for.
            b.joint('ankle', { at: [0, -low, 0.02], axis: 'x', min: spike ? -16 : -70, max: spike ? 10 : 70, rest: spike ? -4 : -14, label: 'Ankle' }, () => {
              b.cyl(0.16 * k, 0.38 * k, { axis: 'x', mat: 'joint', bevel: 0.03, panel: 0 });
              if (spike) {
                const s: Station[] = [[0.16, 0.36 * k, 0.48 * k, 0, 0.0], [-0.2, 0.44 * k, 0.62 * k, 0, 0.03], [-0.62, 0.32 * k, 0.46 * k, 0, 0.05], [-1.0, 0.19 * k, 0.28 * k, 0, 0.07], [-1.5, 0.01, 0.012, 0, 0.1]];
                fade(b, KEEL, [s.slice(0, 3), s.slice(2, 4), s.slice(3, 5)], -0.2, 0.5, { mat: 'secondary', circuit: 0.8, crease: 38 });
                // Stepped toe and heel blades.
                b.prism([[0.18, 0.12], [0.4 * k, -0.1], [0.4 * k, -0.34], [0.2, -0.98], [0.12, -0.6]], 0.15 * k, { axis: 'x', mat: 'primary', bias: -0.4, bevel: 0.045, panel: 0 });
                b.prism([[-0.16, 0.04], [-0.42 * k, -0.02], [-0.36 * k, -0.34], [-0.1, -0.84], [-0.1, -0.3]], 0.13 * k, { axis: 'x', mat: 'primary', bias: -0.7, bevel: 0.04, panel: 0 });
              } else if (p.foot === 'talon') {
                b.box([0.44 * k, 0.24, 0.5], { at: [0, -0.16, 0.04], mat: 'secondary', bevel: 0.07 });
                for (const x of [-0.16, 0.16]) b.prism([[0.1, -0.06], [0.6, -0.16], [1.0, -0.36], [0.5, -0.32], [0.1, -0.34]], 0.2 * k, { axis: 'x', at: [x * k, 0, 0], rot: [0, x * 60, 0], mat: 'primary', bevel: 0.05, panel: 0 });
                b.prism([[-0.1, -0.08], [-0.5, -0.2], [-0.68, -0.37], [-0.1, -0.34]], 0.2 * k, { axis: 'x', mat: 'primary', bevel: 0.05, panel: 0 });
              } else {
                b.loft(PROFILE.plate, [[-0.42, 0.56 * k, 0.4, 0, 0], [0.1, 0.6 * k, 0.46, 0, 0.02], [0.55, 0.54 * k, 0.3, 0, -0.06], [0.88, 0.4 * k, 0.14, 0, -0.14]], { axis: 'z', at: [0, -0.18, 0], mat: 'primary' });
                b.box([0.6 * k, 0.1, 1.24], { at: [0, -0.4, 0.2], mat: 'dark', bevel: 0.03, panel: 0 });
              }
            });
          });
        });
      });
    });
  },
});
