import { definePart, hub, range, squircle, toggle } from '#engine';
import { lames, shell, sweep } from '../torsos/_shapes.ts';

export const oniLeg = definePart({
  id: 'leg.oni',
  kind: 'leg',
  name: 'SUNEATE',
  blurb: 'Splinted greaves with the shin edge honed. Kneeling is an attack.',
  tags: ['oni', 'blade'],
  stats: { mass: 9, armor: 20, mobility: 12, firepower: 8 },
  params: {
    length: range('Length', 0.8, 1.35, 1),
    bulk: range('Bulk', 0.75, 1.35, 1),
    blade: range('Shin blade', 0, 1.8, 1),
    lames: range('Thigh lames', 2, 6, 4, 1),
    spur: toggle('Heel spur', true),
  },
  build(b, p) {
    const up = 2.05 * p.length, low = 2.35 * p.length, k = p.bulk, limb = squircle(2.5, 12);
    b.joint('hipPitch', { axis: 'x', min: -120, max: 60, label: 'Hip swing' }, () => {
      b.joint('hipRoll', { axis: 'z', min: -20, max: 80, rest: 5, label: 'Hip spread' }, () => {
        b.joint('hipTwist', { axis: 'y', min: -45, max: 60, rest: 6, label: 'Hip turnout' }, () => {
          b.sphere(0.27 * k, { mat: 'dark', panel: 0 });
          // Ballooning under-trouser gathered above the knee.
          b.loft(limb, [[-0.04, 0.5 * k, 0.6 * k], [-0.5, 0.84 * k, 0.94 * k, 0.03, 0], [-1.05, 0.88 * k, 0.94 * k, 0.03, -0.02], [-up + 0.44, 0.62 * k, 0.68 * k], [-up + 0.24, 0.44 * k, 0.5 * k]], { mat: 'secondary', crease: 60, panel: 0.5 });
          b.torus(0.27 * k, 0.05, { at: [0, -up + 0.3, 0], mat: 'gold', tube: 5, seg: 14, panel: 0 });
          // Lamellar apron over the front and outside.
          lames(b, p.lames, 0.41 * k, up - 0.62, { at: [0.03, -0.12, 0.02], arc: 200, turn: 48, t: 0.05, flare: 0.022, squash: 1.06, mat: 'primary', laces: 4 });

          b.joint('knee', { at: [0, -up, 0], axis: 'x', min: -5, max: 145, rest: 14, label: 'Knee' }, () => {
            hub(b, 0.24 * k, 0.56 * k);
            // Knee: hexagonal cop, gold rim, back-raked spike.
            b.prism([[-0.24 * k, -0.2], [0, -0.32], [0.24 * k, -0.2], [0.27 * k, 0.12], [0, 0.34], [-0.27 * k, 0.12]], 0.22, { at: [0, 0, 0.32 * k], mat: 'gold', bevel: 0.06, panel: 0 });
            b.prism([[-0.18 * k, -0.15], [0, -0.24], [0.18 * k, -0.15], [0.2 * k, 0.09], [0, 0.26], [-0.2 * k, 0.09]], 0.3, { at: [0, 0, 0.33 * k], mat: 'primary', bevel: 0.07, panel: 0 });
            b.socket('knee', { at: [0, 0.03, 0.32 * k + 0.16], accepts: 'knee', label: 'Knee mount' });
            // Calf.
            b.loft(limb, [[-0.14, 0.42 * k, 0.46 * k], [-0.6, 0.62 * k, 0.8 * k, 0, -0.1], [-1.1, 0.56 * k, 0.68 * k, 0, -0.08], [-low + 0.14, 0.32 * k, 0.38 * k]], { mat: 'secondary', crease: 50, panel: 0.6 });
            // Splints: tall middle, shorter flanks, gold between.
            shell(b, 0.36 * k, 0.29 * k, -0.24, -low + 0.12, { arc: 210, turn: 0, seg: 9, t: 0.05, belly: 0.09 * k, mat: 'gold', panel: 0 });
            for (const [turn, arc, y0, y1] of [[0, 50, -0.02, -low + 0.02], [58, 48, -0.2, -low + 0.16], [-58, 48, -0.2, -low + 0.16]] as const) {
              shell(b, 0.41 * k, 0.33 * k, y0, y1, { arc, turn, seg: 3, t: 0.07, belly: 0.1 * k, peak: turn ? 0 : 0.14, dip: 0.06, mat: 'primary', panel: 0.8 });
            }
            for (const y of [-0.62, -low * 0.58]) shell(b, 0.475 * k, 0.475 * k, y, y - 0.1, { arc: 236, turn: 0, seg: 10, t: 0.06, mat: 'dark', panel: 0 });
            // The edge.
            if (p.blade > 0.05) {
              const s = p.blade;
              b.group({ at: [0, 0, 0.42 * k] }, () => {
                b.blade([[-low + 0.22, -0.02, 0.05, 0.05], [-low * 0.62, -0.04, 0.2 * s, 0.09], [-0.4, -0.04, 0.34 * s, 0.1], [0.2, 0.08 * s, 0.46 * s, 0.08], [0.3 + 0.5 * s, 0.52 * s, 0.56 * s, 0.01]], { rot: [0, -90, 0], ridge: 0.2, flat: 0.12, mat: 'steel', panel: 0 });
                b.prism([[-0.06, -0.3], [0.14 * s, -0.36], [0.1 * s, -low * 0.64], [-0.06, -low + 0.4]], 0.14, { axis: 'x', mat: 'gold', bevel: 0.03, panel: 0 });
              });
              // Outer calf blade sweeps back.
              b.blade([[-1.5, -0.02, 0.02, 0.03], [-1.0, -0.12 * s, 0.05, 0.06], [-0.5, -0.22 * s, 0.03, 0.07], [-0.2 + 0.42 * s, -0.36 * s, -0.34 * s, 0.01]], { at: [0.42 * k, 0, -0.18], rot: [0, -90, 0], mat: 'steel', panel: 0 });
            }
            b.socket('calf', { at: [0, -0.95, -0.46 * k], accepts: 'calf', label: 'Calf mount' });

            b.joint('ankle', { at: [0, -low, 0.02], axis: 'x', min: -70, max: 70, rest: -14, label: 'Ankle' }, () => {
              b.cyl(0.19 * k, 0.4 * k, { axis: 'x', mat: 'joint', bevel: 0.03, seg: 10, panel: 0 });
              shell(b, 0.27 * k, 0.4 * k, 0.12, -0.24, { arc: 300, seg: 12, t: 0.05, squash: 1.1, mat: 'primary', panel: 0 });
              shell(b, 0.41 * k, 0.42 * k, -0.2, -0.27, { arc: 300, seg: 12, t: 0.05, squash: 1.1, mat: 'gold', panel: 0 });
              // Split-toed boot in overlapping bands.
              b.loft(squircle(3, 12), [[-0.34, 0.4 * k, 0.3, 0, -0.26], [0.0, 0.52 * k, 0.36, 0, -0.24], [0.36, 0.54 * k, 0.3, 0, -0.27]], { axis: 'z', mat: 'secondary', crease: 40, panel: 0 });
              for (const [x, w, l] of [[-0.14, 0.22, 0.98], [0.13, 0.3, 0.88]] as const) {
                b.prism([[0.22, -0.1], [0.56, -0.16], [l, -0.34], [l + 0.02, -0.42], [0.22, -0.42]], w * k, { axis: 'x', at: [x * k, 0, 0], rot: [0, x * 22, 0], mat: 'primary', bevel: 0.05, panel: 0 });
                b.blade([[0, -0.06, 0.06, 0.09], [0.26, -0.01, 0.01, 0.01]], { at: [x * k * 1.08, -0.36, l - 0.02], rot: [104, x * 22, 0], mat: 'gold', panel: 0 });
              }
              b.box([0.56 * k, 0.07, 1.16], { at: [0, -0.44, 0.24], mat: 'dark', bevel: 0.02, panel: 0 });
              if (p.spur) sweep(b, [[0, -0.2, -0.28, 0.08], [0, -0.14, -0.52, 0.06], [0, 0.1, -0.74, 0.006]], { mat: 'gold', k: 1, seg: 4 });
            });
          });
        });
      });
    });
  },
});
