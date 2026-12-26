import { definePart, range, toggle } from '#engine';
import { FLESH, PLATE, fissure, flesh, horn, scute } from '../_shape.ts';
import { neck, pair, spine, waist } from './_frame.ts';

export const wyvernBody = definePart({
  id: 'body.wyvern', kind: 'body', name: 'GALLOWS KITE',
  blurb: 'Hollow bones and a long reach. It does not land so much as lose interest in the sky.',
  tags: ['saurian', 'umbral'],
  stats: { mass: 38, hide: 30, vigor: 56, fury: 26, speed: 30, dread: 16 },
  params: {
    keel: range('Breastbone', 0.7, 1.5, 1), length: range('Length', 0.85, 1.3, 1), rear: range('Rearing', 0, 50, 26, 1),
    neck: range('Neck length', 3, 9, 6), scutes: range('Back plates', 3, 8, 6), lit: toggle('Lit fissures', true),
  },
  build(b, p) {
    const L = 6.4 * p.length;
    flesh(b, () => {
      b.loft(FLESH, [[-2.6, 2.2, 2.2, 0, 0], [-0.8, 4.6, 4.4, 0, 0], [1.4, 4.8, 4.4, 0, 0.1]], { axis: 'z', mat: 'secondary' });
      b.mirror(() => b.prism([[-2.2, 0.4], [-0.4, 1.7], [1.8, 1.5], [1.6, -0.6], [-0.6, -1.2]], 0.7, { axis: 'x', at: [2.3, 0.2, 0], mat: 'primary', bevel: 0.2 }));
      pair(b, 'leg', { at: [2.0, -0.5, 0.2], accepts: 'leg', default: 'leg.raptor', optional: false, label: 'Leg' });
      b.socket('tail', { at: [0, 0.2, -2.2], accepts: 'tail', default: 'tail.whip', trails: true, label: 'Tail' });
      spine(b, 3, [[2.2, -0.6, -8]], null);
      waist(b, [0, 0.3, 0.8], () => b.group({ rot: [-p.rear, 0, 0] }, () => {
        b.loft(FLESH, [[-0.8, 4.4, 4.2], [L * 0.45, 5.6, 5.6, 0, -0.3], [L * 0.85, 5.8, 5.6, 0, -0.2], [L * 1.1, 3.2, 3.4, 0, 0.4]], { axis: 'z', mat: 'secondary' });
        // Deep keel for the flight muscles.
        b.prism([[-0.4, -1.4], [L * 0.4, -2.2 - p.keel], [L * 0.95, -2.8 - p.keel * 0.7], [L * 1.12, -1.0], [L * 0.6, -0.6]], 1.5, { axis: 'x', mat: 'tertiary', bevel: 0.45 });
        b.mirror(() => {
          for (let i = 0; i < 4; i++) horn(b, [[2.2, 1.6, L * (0.12 + i * 0.2), 0.2], [2.95, 0, L * (0.16 + i * 0.2), 0.32], [1.6, -2.1, L * (0.24 + i * 0.2), 0.14]], { mat: 'primary', steps: 3 });
          if (p.lit) fissure(b, [[2.6, 1.3, L * 0.05], [2.95, 0.7, L * 0.3], [3.0, 0.9, L * 0.55], [2.6, 1.6, L * 0.85]], 0.11);
          b.loft(PLATE, [[-0.4, 2.4, 2.8], [1.2, 2.0, 2.2], [2.0, 1.2, 1.2]], { axis: 'x', at: [2.0, 1.0, L * 0.86], mat: 'primary' });
        });
        for (let i = 0; i < p.scutes; i++) { const t = i / (p.scutes - 1); scute(b, 3.4 - t * 0.3, 1.0, 0.8, { at: [0, 2.35 + Math.sin(t * 3) * 0.3, L * t], rot: -80, mat: i % 2 ? 'tertiary' : 'primary' }); }
        spine(b, 1, [[2.7, L * 0.95, 0], [2.6, L * 0.4, 0]], null);
        pair(b, 'wing', { at: [2.6, 1.4, L * 0.8], rot: [p.rear, 0, 0], accepts: 'wing', default: 'wing.bat', optional: false, label: 'Wing' });
        pair(b, 'arm', { at: [2.0, -1.7, L * 0.95], rot: [p.rear, 0, 0], accepts: 'arm', default: null, label: 'Arm' });
        b.socket('core', { at: [0, -1.6, L * 1.08], rot: [28, 0, 0], accepts: 'core', default: 'core.furnace', label: 'Core' });
        neck(b, {
          at: [0, 0.5, L * 1.0], length: p.neck, r: 1.5, tip: 0.95, lean: 74, curl: 0, tilt: -p.rear, head: 'head.beak',
          draw: (i, r0, r1, l) => {
            for (const t of [0.15, 0.65]) scute(b, (r0 + r1) * 0.95, l * 0.42 + 0.3, 0.42, { at: [0, l * t, -(r0 + (r1 - r0) * t) * 0.95], rot: -6, mat: i % 2 ? 'tertiary' : 'primary' });
            b.box([r0 * 1.2, l * 0.8, 0.4], { at: [0, l * 0.5, r0 * 0.92], mat: 'tertiary', bevel: 0.14 });
          },
        });
      }));
    });
  },
});
