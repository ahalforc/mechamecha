import { PROFILE, choice, definePart, hub, nozzle, piston, range, squircle, strip, vent } from '#engine';
import { shell } from '../torsos/_shapes.ts';

export const thrusterLeg = definePart({
  id: 'leg.thruster',
  kind: 'leg',
  name: 'BELLWETHER',
  blurb: 'Skirted hover greaves. The feet are a courtesy; the thrust does the standing.',
  tags: ['bastion', 'seraph'],
  stats: { mass: 12, armor: 18, thrust: 46, mobility: 10, power: -12 },
  params: {
    length: range('Length', 0.8, 1.3, 1),
    bulk: range('Bulk', 0.8, 1.3, 1),
    flare: range('Skirt flare', 0.6, 1.6, 1.05),
    petals: range('Skirt panels', 4, 9, 6, 1),
    burner: choice('Burners', ['triple', 'single', 'ring'], 'triple'),
  },
  build(b, p) {
    const up = 2.05 * p.length, low = 2.35 * p.length, k = p.bulk, fl = p.flare;
    const limb = squircle(2.8, 14);
    b.joint('hipPitch', { axis: 'x', min: -120, max: 60, label: 'Hip swing' }, () => {
      b.joint('hipRoll', { axis: 'z', min: -20, max: 70, rest: 5, label: 'Hip spread' }, () => {
        b.joint('hipTwist', { axis: 'y', min: -45, max: 60, rest: 6, label: 'Hip turnout' }, () => {
          b.sphere(0.32 * k, { mat: 'joint', panel: 0 });
          b.loft(limb, [[-0.04, 0.58 * k, 0.66 * k], [-0.46, 0.84 * k, 0.94 * k, 0.03, 0.01], [-1.0, 0.7 * k, 0.8 * k, 0.02, 0.02], [-up + 0.3, 0.46 * k, 0.52 * k]], { mat: 'secondary', crease: 50 });
          // Drop tank faired into the outer thigh.
          b.loft(squircle(2.3, 12), [[0.12, 0.12, 0.16, 0.36 * k, 0], [-0.14, 0.32 * k, 0.5 * k, 0.4 * k, 0], [-0.9, 0.34 * k, 0.56 * k, 0.4 * k, -0.02], [-1.3, 0.1, 0.18, 0.34 * k, -0.04]], { mat: 'primary', crease: 40 });
          b.prism([[0.16, -0.2], [0.5 * k, -0.34], [0.5 * k, -0.86], [0.3, -1.2], [0.14, -1.0]], 0.44 * k, { axis: 'x', mat: 'primary', bevel: 0.07 });

          b.joint('knee', { at: [0, -up, 0], axis: 'x', min: -5, max: 140, rest: 14, label: 'Knee' }, () => {
            hub(b, 0.26 * k, 0.6 * k, { cap: 'tertiary' });
            // Bulbous knee cowl rolls into the skirt.
            b.prism([[0.08, 0.46], [0.36, 0.4], [0.58, 0.1], [0.6, -0.3], [0.2, -0.5]], 0.6 * k, { axis: 'x', mat: 'tertiary', bevel: 0.12 });
            b.box([0.3 * k, 0.05, 0.05], { at: [0, 0.06, 0.6], rot: [-10, 0, 0], mat: 'glow', bevel: 0, panel: 0 });
            b.socket('knee', { at: [0, 0.05, 0.6], accepts: 'knee', label: 'Knee mount' });
            const R0 = 0.44 * k, top = -0.2, hem = -low - 0.04;
            b.loft(limb, [[-0.1, 0.6 * k, 0.62 * k], [top - 0.16, 0.92 * k, 1.0 * k], [top - 0.62, 1.08 * k, 1.18 * k, 0, -0.03], [top - 0.98, 1.1 * k, 1.2 * k, 0, -0.03]], { mat: 'primary', crease: 44 });
            vent(b, [0.42 * k, 0.4], { at: [0.56 * k, top - 0.56, -0.02], rot: [0, 90, 0], slats: 3, depth: 0.07, mat: 'joint' });

            // Skirt petals breathe at rest and throw open in combat.
            const n = p.petals, step = 360 / n, r1 = 0.52 * k, drop = hem + 1.02;
            for (let i = 0; i < n; i++) {
              const turn = i * step + step / 2;
              b.group({ rot: [0, turn, 0] }, () => {
                b.joint(`petal${i}`, { at: [0, top - 0.8, r1 - 0.02], axis: 'x', min: -50, max: 10, rest: -9 * fl, deploy: -26 * fl, sway: [1.1, 0.4, i / n], hidden: i > 0, label: 'Skirt flare' }, () => {
                  shell(b, r1, r1 + 0.3 * fl, 0, drop, { at: [0, 0, -r1 + 0.02], arc: step * 0.94, seg: 3, t: 0.07, belly: 0.06, dip: 0.1, mat: i % 2 ? 'primary' : 'white', panel: 0.9 });
                  shell(b, r1 + 0.315 * fl, r1 + 0.32 * fl, drop + 0.2, drop + 0.08, { at: [0, 0, -r1 + 0.03], arc: step * 0.8, seg: 3, t: 0.06, dip: 0.1, mat: 'secondary', panel: 0 });
                  if (i % 2 === 0) strip(b, [0.05, 0.3], { at: [0, drop * 0.45, 0.02 + 0.22 * fl], rot: [-14 * fl, 0, 0] });
                  piston(b, [0, -0.3, -0.12], [0, -0.06, -R0 * 0.8], 0.04);
                });
              });
            }
            // Burner deck inside the bell.
            b.cyl(0.44 * k, 0.24, { at: [0, hem + 0.72, 0], r2: 0.5 * k, mat: 'frame', seg: 14, panel: 0 });
            const down = (x: number, z: number, r: number, l: number) => nozzle(b, r, l, { at: [x, hem + 0.62, z], rot: [-90, 0, 0], flame: 1.7 * r * 4, always: true, seg: 10 });
            if (p.burner === 'triple') b.radial(3, () => down(0, -0.3 * k, 0.17 * k, 0.34), { start: 0 });
            else if (p.burner === 'single') down(0, -0.12, 0.3 * k, 0.44);
            else b.radial(7, () => down(0, 0.36 * k, 0.1 * k, 0.28));
            b.socket('calf', { at: [0, -0.8, -0.62 * k], accepts: 'calf', label: 'Calf mount' });

            b.joint('ankle', { at: [0, -low, 0.02], axis: 'x', min: -60, max: 60, rest: -14, label: 'Ankle' }, () => {
              b.cyl(0.12 * k, 0.7, { at: [0, 0.3, 0], mat: 'joint', seg: 8, panel: 0 });
              b.cyl(0.17 * k, 0.4 * k, { axis: 'x', mat: 'joint', bevel: 0.03, seg: 10, panel: 0 });
              b.loft(PROFILE.plate, [[-0.36, 0.4 * k, 0.24, 0, -0.26], [0.04, 0.52 * k, 0.4, 0, -0.18], [0.5, 0.46 * k, 0.24, 0, -0.27], [0.86, 0.26 * k, 0.1, 0, -0.34]], { axis: 'z', mat: 'secondary' });
              b.box([0.5 * k, 0.08, 1.1], { at: [0, -0.4, 0.18], mat: 'dark', bevel: 0.02, panel: 0 });
            });
          });
        });
      });
    });
  },
});
