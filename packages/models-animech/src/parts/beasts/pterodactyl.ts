import { definePart, nozzle, range, toggle } from '#engine';
import { SHELL } from '../_shape.ts';
import { saurianBody } from './_saurian.ts';

export const pteroBeast = definePart({
  id: 'beast.pterodactyl', kind: 'beast', name: 'HIGH WATER MARK',
  blurb: 'Pterodactyl chassis. Everything that was not wing or beak has been taken out of it.',
  tags: ['saurian', 'winged'],
  stats: { mass: 12, armor: 30, firepower: 34, mobility: 58, thrust: 74, sensors: 30 },
  params: { length: range('Body length', 2.4, 4.2, 3.1), rise: range('Posture', 0, 1.6, 0.5), bulk: range('Bulk', 0.75, 1.15, 0.92), jets: toggle('Hip jets', true) },
  build(b, p) {
    const k = p.bulk;
    saurianBody(b, {
      k, length: p.length, rise: p.rise, girth: 0.95 * k, pod: null, arm: [0.85 * k, p.rise * 0.6 + 0.55 * k, p.length * 0.7], pack: [0, p.rise * 0.3 + 1.2 * k, p.length * 0.4],
      armour: (at) => {
        const [, y0, z0] = at(0), [, y1, z1] = at(0.6), [, y2, z2] = at(1.05);
        b.loft(SHELL, [[z0, 1.4 * k, 0.7 * k, 0, y0 + 0.85 * k], [z1, 2.3 * k, 0.95 * k, 0, y1 + 1.0 * k], [z2, 1.2 * k, 0.7 * k, 0, y2 + 0.85 * k]], { axis: 'z', mat: 'primary' });
        b.prism([[z0 - 0.4, y0 + 1.1 * k], [z0 + 0.2, y0 + 1.7 * k], [z1 + 0.5, y1 + 1.65 * k], [z2, y2 + 1.0 * k]], 0.3 * k, { axis: 'x', mat: 'secondary', bevel: 0.08 });
      },
      hips: () => { if (p.jets) b.mirror(() => { b.loft(SHELL, [[0.7, 0.55, 0.6, 0.75 * k, 1.05 * k], [-0.9, 0.75, 0.8, 0.85 * k, 1.1 * k]], { axis: 'z', mat: 'secondary' }); nozzle(b, 0.38, 0.8, { at: [0.86 * k, 1.1 * k, -0.85], flame: 2.6 }); }); },
      neck: { up: 1.5, ahead: 1.6, head: 'head.pterodactyl', r: [0.6 * k, 0.4] },
      parts: { arm: 'wing.membrane', hind: 'hindleg.talon', tail: 'tail.vane', pack: null },
    });
  },
});
