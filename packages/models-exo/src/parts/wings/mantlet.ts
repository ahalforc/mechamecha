import { definePart, nozzle, range, strip, toggle } from '#engine';
import { plumage } from './_plumage.ts';

export const mantletWing = definePart({
  id: 'wing.mantlet', kind: 'wing', name: 'IRON MANTLE', blurb: 'Folded, it is a cloak of plate. Opened, it is a row of engines that used to be a cloak.',
  tags: ['warden', 'templar'], stats: { mass: 3, thrust: 42, mobility: 2, armor: 6 },
  params: { plates: range('Plates', 2, 6, 4, 1), length: range('Length', 1, 3.4, 2.2), width: range('Width', 0.7, 1.5, 1), jets: toggle('Hem jets', true) },
  build(b, p) {
    b.cyl(0.15, 0.24, { axis: 'x', mat: 'gold', seg: 12, bevel: 0.03, panel: 0 });
    plumage(b, {
      n: p.plates, arm: 0.95, rise: 4, fold: 64, open: 26,
      feather: (i, t) => {
        const l = p.length * (0.74 + t * 0.26), w = 0.3 * p.width;
        b.prism([[-w * 0.6, -0.1], [w * 0.7, -0.08], [w, l * 0.35], [w * 0.8, l * 0.86], [0.02, l], [-w * 0.8, l * 0.8], [-w, l * 0.3]], 0.1, { mat: i % 2 ? 'secondary' : 'primary', bevel: 0.04, panel: 0 });
        b.prism([[w * 0.78, l * 0.86], [0.02, l + 0.03], [-w * 0.8, l * 0.8], [-w * 0.72, l * 0.7], [0.02, l * 0.89], [w * 0.74, l * 0.76]], 0.13, { mat: 'gold', bevel: 0.02, panel: 0 });
        strip(b, [0.028, l * 0.36], { at: [0, l * 0.44, 0.056] });
        if (p.jets) nozzle(b, 0.075, 0.16, { at: [0, l * 0.62, -0.09], rot: [-10, 0, 0], flame: 1.5, seg: 8 });
      },
    });
  },
});
