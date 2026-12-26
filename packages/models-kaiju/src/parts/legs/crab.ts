import { definePart, range } from '#engine';
import { PLATE, horn, flesh } from '../_shape.ts';

export const crabLeg = definePart({
  id: 'leg.crab', kind: 'leg', name: 'FLYING BUTTRESS',
  blurb: 'Comes down like a dropped steeple, and stays where it lands.',
  tags: ['carapace', 'stomp'],
  stats: { mass: 12, hide: 24, fury: 6, speed: 6 },
  params: { reach: range('Reach', 0.7, 1.4, 1), height: range('Height', 0.75, 1.5, 1), girth: range('Girth', 0.75, 1.4, 1), spines: range('Spines', 0, 4, 3) },
  build(b, p) {
    const R = 4.6 * p.reach, H = p.height, g = p.girth;
    // Goes out and up before it comes down, so it swings around Y instead of X. The channel names and signs are the usual ones.
    b.joint('hipPitch', { axis: 'y', min: -45, max: 45, label: 'Hip swing' }, () => b.joint('hipRoll', { axis: 'z', min: -30, max: 50, label: 'Hip lift' }, () => flesh(b, () => {
      b.sphere(1.5 * g, { mat: 'tertiary' });
      const up = 2.6 * H;
      horn(b, [[0, 0, 0, 1.25 * g], [R * 0.45, up * 0.75, 0, 1.3 * g], [R, up, 0, 0.95 * g]], { mat: 'primary', steps: 3, seg: 9 });
      b.prism([[0.4, 0.8], [R * 0.45, up * 0.75 + 1.5 * g], [R * 0.95, up + 1.0 * g], [R * 0.8, up + 0.2], [R * 0.4, up * 0.55]], 1.3 * g, { mat: 'tertiary', bevel: 0.34 });
      for (let i = 0; i < p.spines; i++) { const t = 0.35 + i * 0.24, x = R * t, y = up * Math.min(1, t * 1.3) + 0.8 * g; horn(b, [[x, y, 0, 0.42], [x - 0.3, y + 1.3, 0, 0.03]], { mat: 'white', seg: 6 }); }
      b.joint('knee', { at: [R, up, 0], axis: [0, 0, -1], min: -30, max: 80, label: 'Knee' }, () => {
        const d = up + 3.2 * H;
        b.sphere(1.12 * g, { mat: 'secondary' });
        b.loft(PLATE, [[0.4, 1.6 * g, 1.8 * g], [-d * 0.45, 2.0 * g, 2.0 * g, 0.35, 0], [-d, 1.1 * g, 1.2 * g, 0.1, 0]], { mat: 'primary' });
        for (let i = 0; i < 3; i++) horn(b, [[0.9 * g, -d * (0.2 + i * 0.24), 0, 0.36], [1.8 * g, -d * (0.14 + i * 0.24), 0, 0.03]], { mat: 'white', seg: 6 });
        b.joint('ankle', { at: [0.1, -d, 0], axis: [0, 0, -1], min: -40, max: 40, label: 'Ankle' }, () => {
          b.sphere(0.72 * g, { mat: 'tertiary' });
          horn(b, [[0, 0.2, 0, 0.7 * g], [0.15, -1.6 * H, 0, 0.62 * g], [-0.25, -3.6 * H, 0, 0.06]], { mat: 'white', steps: 2, seg: 7 });
        });
      });
    })));
  },
});
