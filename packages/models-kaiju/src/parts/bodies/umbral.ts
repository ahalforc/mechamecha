import { definePart, range, toggle } from '#engine';
import { PLATE, flesh, horn, lerp } from '../_shape.ts';
import { neck, pair, spine, waist } from './_frame.ts';

export const umbralBody = definePart({
  id: 'body.umbral', kind: 'body', name: 'THIN CANTICLE',
  blurb: 'Bones, and a light that keeps them together. Instruments say the light is what weighs.',
  tags: ['umbral'],
  stats: { mass: 30, hide: 26, vigor: 60, fury: 34, speed: 16, dread: 44 },
  params: {
    ribs: range('Ribs', 3, 7, 6), cage: range('Cage width', 0.8, 1.4, 1), height: range('Height', 0.85, 1.3, 1),
    mantle: range('Mantle', 0, 1.6, 1), neck: range('Neck length', 1.6, 5, 2.6), smoke: toggle('Embers', true),
  },
  build(b, p) {
    const h = p.height, w = p.cage, top = 7.6 * h;
    flesh(b, () => {
      // Pelvis like an open pair of hands.
      b.loft(PLATE, [[-1.6, 1.5, 1.5], [0, 2.2, 2.0], [1.6, 1.5, 1.5]], { mat: 'secondary' });
      b.mirror(() => {
        horn(b, [[0.6, -0.6, -1.0, 0.7], [2.5, 0.8, -1.2, 0.85], [3.4, 1.6, 0.6, 0.6], [2.7, 0.5, 2.0, 0.32], [1.5, -0.9, 2.2, 0.06]], { mat: 'white', steps: 3, flat: 0.7 });
        horn(b, [[0.5, -0.8, 0.6, 0.6], [1.7, -1.6, 0.8, 0.55], [1.4, -2.8, 1.6, 0.05]], { mat: 'white', steps: 2 });
      });
      pair(b, 'leg', { at: [2.2, -0.5, 0], accepts: 'leg', default: 'leg.stilt', optional: false, label: 'Leg' });
      b.socket('tail', { at: [0, -0.4, -1.2], accepts: 'tail', default: 'tail.shards', trails: true, label: 'Tail' });
      spine(b, 3, [[0.8, -1.1, -86]], null);

      waist(b, [0, 1.2, 0], () => {
        // Vertebrae up the back, each a little further out than the last.
        const back = (t: number) => -0.6 - Math.sin(t * Math.PI) * 1.7;
        for (let i = 0; i < 9; i++) {
          const t = i / 8, y = t * top, z = back(t);
          b.cyl(0.95 - t * 0.2, top / 11, { r2: 0.75 - t * 0.2, at: [0, y, z], rot: [-14 + t * 40, 0, 0], seg: 8, bevel: 0.16, mat: i % 2 ? 'white' : 'steel' });
          horn(b, [[0, y, z - 0.4, 0.4], [0, y + 0.2, z - 1.3, 0.26], [0, y - 0.3, z - 2.1, 0.03]], { mat: 'white', seg: 5 });
        }
        b.tube([[0, -0.6, -0.5], [0, top * 0.4, back(0.4) + 0.4], [0, top, back(1) + 0.5]], 0.3, { mat: 'glow', seg: 6, steps: 5 });
        b.mirror(() => {
          for (let i = 0; i < p.ribs; i++) {
            const t = 0.34 + (i / Math.max(1, p.ribs - 1)) * 0.56, y = t * top, r = w * (2.5 + Math.sin((t - 0.1) * Math.PI) * 1.4), z = back(t);
            horn(b, [[0.3, y, z, 0.42], [r * 0.8, y + 0.4, z - 0.1, 0.44], [r * 1.05, y - 0.2, z + 2.2, 0.38], [r * 0.72, y - 1.0, z + 4.2, 0.28], [0.55, y - 1.3, z + 4.9, 0.08]], { mat: 'white', steps: 4, seg: 7, flat: 0.8 });
          }
          // Collarbones carry the arms.
          horn(b, [[0.2, top * 0.98, 1.4, 0.4], [2.2 * w, top * 1.02, 1.0, 0.5], [3.7 * w, top * 0.94, 0.2, 0.75]], { mat: 'white', steps: 3 });
          b.sphere(1.0, { at: [3.7 * w, top * 0.93, 0.2], mat: 'secondary' });
          if (p.mantle > 0.05) for (let i = 0; i < 4; i++) {
            const l = p.mantle * (3.4 - i * 0.4), x = 1.2 + i * 0.85 * w;
            b.blade([[0, -0.75, 0.75, 0.3], [l * 0.55, -0.6, 0.5, 0.22], [l, -0.04, 0.04, 0.03]], { at: [x, top * 0.97 - i * 0.12, -0.9], rot: [-34 - i * 4, 24 + i * 9, -20 - i * 14], mat: i % 2 ? 'tertiary' : 'primary' });
          }
        });
        b.blade([[-0.2, -0.6, 0.6, 0.3], [2.6, -0.5, 0.5, 0.3], [4.4, -0.05, 0.05, 0.05]], { at: [0, top * 0.86, 3.6 * lerp(0.9, 1, w)], rot: [172, 0, 0], mat: 'white' });
        if (p.smoke) b.motes({ at: [0, top * 0.6, 0.6], r: 3.6, n: 26, color: 'energy', rise: 0.9, size: 2 });
        spine(b, 1, [[top * 0.98, -1.4, -44], [top * 0.55, -2.5, -84]], null);
        pair(b, 'wing', { at: [1.6 * w, top * 0.9, -1.4], accepts: 'wing', default: null, label: 'Wing' });
        pair(b, 'arm', { at: [3.9 * w, top * 0.93, 0.2], accepts: 'arm', default: 'arm.sickle', label: 'Arm' });
        b.socket('core', { at: [0, top * 0.6, 1.1], accepts: 'core', default: 'core.void', label: 'Core' });
        neck(b, { at: [0, top * 0.98, 0.0], length: p.neck, r: 0.8, tip: 0.6, lean: 34, curl: 4, head: 'head.mask', mat: 'white', draw: (_i, r, _r, l) => { b.torus(r * 1.1, 0.2, { at: [0, l * 0.3, 0], axis: 'y', seg: 10, tube: 5, mat: 'glow' }); horn(b, [[0, l * 0.5, -r * 0.7, 0.3], [0, l * 0.7, -r * 2.2, 0.03]], { mat: 'white', seg: 5 }); } });
      });
    });
  },
});
