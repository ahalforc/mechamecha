import { definePart, range, toggle } from '#engine';
import { FLESH, fissure, flesh, horn, scute } from '../_shape.ts';
import { neck, pair, spine, waist } from './_frame.ts';

export const titanBody = definePart({
  id: 'body.titan', kind: 'body', name: 'MERIDIAN',
  blurb: 'Stands upright out of spite. Three harbours tell the time by its shadow.',
  tags: ['saurian'],
  stats: { mass: 60, hide: 60, vigor: 70, fury: 20, dread: 20 },
  params: {
    bulk: range('Bulk', 0.85, 1.25, 1), chest: range('Chest', 0.85, 1.3, 1), belly: range('Belly', 0.8, 1.3, 1),
    neck: range('Neck length', 1.6, 6, 2.8), lean: range('Neck lean', 10, 50, 30, 1),
    bands: toggle('Belly bands', true), lit: toggle('Lit fissures', true),
  },
  build(b, p) {
    const w = p.bulk, c = p.chest, g = p.belly;
    flesh(b, () => {
      // Hips stay put, everything above the waist bends.
      b.loft(FLESH, [[-2.6, 3.4 * w, 3.4, 0, -0.5], [-1.4, 5.4 * w, 5.4, 0, -0.5], [0.6, 6.4 * w, 6.2 * g, 0, 0], [2.4, 6.2 * w, 5.8 * g, 0, 0.3]], { mat: 'secondary' });
      b.box([3.4 * w, 1.3, 0.9], { at: [0, -1.1, 2.1 * g], rot: [20, 0, 0], mat: 'tertiary', bevel: 0.3 });
      pair(b, 'leg', { at: [2.5 * w, -0.9, 0], accepts: 'leg', default: 'leg.pillar', optional: false, label: 'Leg' });
      b.socket('tail', { at: [0, -0.6, -2.4], accepts: 'tail', default: 'tail.drag', trails: true, label: 'Tail' });
      spine(b, 3, [[1.0, -3.0, -84]], 'dorsal.blades');

      waist(b, [0, 1.4, 0], () => {
        b.loft(FLESH, [[-1.2, 6.0 * w, 5.6 * g, 0, 0], [1.4, 6.7 * w, 6.2 * g, 0, 0.6], [4.4, 7.2 * w * c, 5.8 * c, 0, 1.6], [6.8, 5.4 * w * c, 4.4, 0, 2.5], [8.0, 3.4, 3.2, 0, 3.0]], { mat: 'secondary' });
        if (p.bands) for (let i = 0; i < 5; i++) b.box([(3.9 - Math.abs(i - 2) * 0.28) * w, 1.2, 1.0], { at: [0, -0.9 + i * 1.12, 2.35 * g + i * 0.36], rot: [-13, 0, 0], mat: 'tertiary', bevel: 0.26 });
        b.mirror(() => {
          b.prism([[0.25, -1.5], [2.9, -0.8], [3.3, 1.5], [0.3, 1.1]], 1.3, { at: [0, 5.2, 4.0 * c], rot: [-14, 17, 0], mat: 'primary', bevel: 0.3 });
          // Ribs show through the flank.
          for (let i = 0; i < 3; i++) horn(b, [[3.2 * w * c, 4.4 - i * 1.3, -0.4, 0.2], [3.72 * w * c - i * 0.1, 3.9 - i * 1.3, 1.3, 0.34], [2.9 * w, 3.3 - i * 1.3, 3.2 * g, 0.12]], { mat: 'primary', steps: 3 });
          if (p.lit) fissure(b, [[3.55 * w, 3.0, 1.0], [3.5 * w, 1.6, 1.6], [3.2 * w, 0.5, 1.4], [3.2 * w, -0.8, 1.8]], 0.12);
        });
        for (let i = 0; i < 4; i++) scute(b, 4.6 - Math.abs(i - 1) * 0.5, 1.3, 0.8, { at: [0, 6.2 - i * 1.7, -0.7 - (i > 0 ? 0.9 : 0) - i * 0.25], rot: -64 - i * 7, mat: i % 2 ? 'tertiary' : 'primary' });
        spine(b, 1, [[6.9, 0.3, -48], [3.6, -1.75, -72]], 'dorsal.blades');
        pair(b, 'wing', { at: [2.2 * c, 5.6, -0.9], accepts: 'wing', default: null, label: 'Wing' });
        pair(b, 'arm', { at: [3.5 * w * c, 5.2, 2.2], accepts: 'arm', default: 'arm.reaver', label: 'Arm' });
        b.socket('core', { at: [0, 3.7, 4.55 * c], rot: [-8, 0, 0], accepts: 'core', default: 'core.furnace', label: 'Core' });
        neck(b, {
          at: [0, 7.0, 2.9], length: p.neck, r: 1.75, tip: 1.3, lean: p.lean, curl: 4, head: 'head.tyrant',
          draw: (i, r0, _r, l) => {
            b.box([r0 * 1.5, l * 0.7, 0.6], { at: [0, l * 0.4, r0 * 0.94], mat: 'tertiary', bevel: 0.16 });
            scute(b, r0 * 1.9, l * 0.8 + 0.3, 0.5, { at: [0, l * 0.3, -r0 * 0.92], rot: -8, mat: i % 2 ? 'tertiary' : 'primary' });
          },
        });
      });
    });
  },
});
