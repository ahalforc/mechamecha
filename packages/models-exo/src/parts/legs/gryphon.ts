import { definePart, nozzle, range, strip, toggle } from '#engine';
import { lame } from '../_armour.ts';
import { shell } from '../_shapes.ts';
import { shinHose, shoe, thighHose } from './_hose.ts';
import { legRig } from './_rig.ts';

export const gryphonLeg = definePart({
  id: 'leg.gryphon', kind: 'leg', name: 'TALARIA', blurb: 'Marble greaves with a wing at each ankle. The messenger they belonged to has not been back for them.',
  tags: ['gryphon'], stats: { mass: 2, armor: 8, mobility: 16, thrust: 12 },
  params: { length: range('Length', 0.9, 1.25, 1.02), bulk: range('Bulk', 0.8, 1.3, 1), wings: range('Ankle wings', 0, 1.8, 1), straps: toggle('Straps', true), jets: toggle('Calf thruster', true) },
  build(b, p) {
    const up = 1.95 * p.length, low = 2 * p.length, k = p.bulk;
    legRig(b, {
      up, low, spread: 5, turnout: 7, ankle: { rest: -8 },
      thigh: () => {
        thighHose(b, up, k);
        lame(b, 0.39 * k, 0.29 * k, -0.4, -up + 0.3, { arc: 200, turn: 34, squash: 1.1, belly: 0.03, t: 0.055, dip: 0.08, mat: 'primary' });
        if (p.straps) for (const y of [-0.52, -0.84]) { b.torus(0.345 * k, 0.03, { at: [0, y, 0.01], scale: [1, 1, 1.14], band: [0.03, 0.055], mat: 'tertiary', seg: 20, panel: 0 }); b.box([0.12, 0.12, 0.05], { at: [0.2 * k, y, 0.35 * k], rot: [0, 28, 0], mat: 'gold', bevel: 0.02, panel: 0 }); }
      },
      shin: () => {
        shinHose(b, low, k);
        b.sphere(0.24 * k, { at: [0, 0.02, 0.1], squash: [1, 1.15, 0.9], mat: 'white', seg: 14, rows: 8, panel: 0 });
        b.prism([[0.26, 0.24], [0.38, 0.08], [0.4, -0.06], [0.28, -0.24], [0.22, 0]], 0.13 * k, { axis: 'x', mat: 'gold', bevel: 0.03, panel: 0 });
        lame(b, 0.29 * k, 0.21 * k, -0.22, -low + 0.12, { arc: 250, squash: 1.16, belly: 0.06, t: 0.05, peak: 0.1, mat: 'white' });
        shell(b, 0.32 * k, 0.24 * k, -0.36, -low + 0.34, { arc: 70, squash: 1.18, belly: 0.06, dip: 0.14, t: 0.05, mat: 'primary', panel: 0 });
        strip(b, [0.028, 0.6], { at: [0, -0.78, 0.42 * k], rot: [4, 0, 0] });
        if (p.wings > 0.05) b.joint('anklet', { at: [0.23 * k, -low + 0.34, -0.06], axis: 'x', min: -40, max: 50, rest: 0, deploy: -14, sway: [3, 0.31, 0.3], hidden: true }, () => {
          for (let i = 0; i < 4; i++) { const l = p.wings * (0.72 - i * 0.12); b.group({ at: [0.015 * i, -i * 0.06, 0], rot: [-34 - i * 20, 0, -9] }, () => b.group({ rot: [0, 90, 0] }, () => b.blade([[0, -0.04, 0.05, 0.035], [l * 0.4, -0.07, 0.07, 0.045], [l, 0.04, 0.06, 0.006]], { mat: i % 2 ? 'gold' : 'white', panel: 0 }))); }
        });
        if (p.jets) nozzle(b, 0.105, 0.2, { at: [0, -0.62, -0.36 * k], rot: [-38, 0, 0], flame: 1.4, seg: 10 });
      },
      foot: () => shoe(b, k, { mat: 'white', alt: 'primary', edge: 'gold' }),
    });
  },
});
