import { definePart, type V2 } from '#engine';
import { FLESH, body, horn } from './_kit.ts';

/** Its outline from the front, wider at the shoulders than at the foot, and nothing about it straight. */
const SLAB: V2[] = [[-2.0, 0], [1.9, 0], [2.35, 3.2], [2.75, 7.4], [2.2, 10.6], [1.0, 12.4], [-0.6, 12.9], [-1.9, 11.4], [-2.7, 8.2], [-2.45, 3.6]];
/** Marks that nobody has read yet: the middle of each stroke, how long it is and how far it is turned. */
const RUNES: [number, number, number, number][] = [[0, 9.6, 2.4, 0], [-0.7, 8.7, 1.7, 42], [0.7, 8.7, 1.7, -42], [0, 7.1, 1.9, 90], [-0.9, 5.7, 1.3, -30], [0.9, 5.7, 1.3, 30], [0, 4.2, 2.0, 0], [0, 3.1, 1.2, 90]];

/** For dreadmechs: a standing stone that has stopped standing. It fights by falling over, which is exactly as bad as it sounds. */
export const menhir = definePart({
  id: 'monster.menhir', kind: 'monster', name: 'MENHIR', blurb: 'Older than the city, and heavier.', tags: ['brood'],
  build(b) {
    // It tips over its own feet, so that is where the joint is.
    body(b, 1.5, () => {
      b.prism(SLAB, 2.6, { at: [0, -0.2, 0], mat: 'primary', bevel: 0.45 });
      b.prism(SLAB.map(([x, y]): V2 => [x * 0.82, y * 0.94 + 0.3]), 3.3, { at: [0, -0.2, 0], mat: 'secondary', bevel: 0.4 });
      // Lichen, and pieces that have come off and did not get far.
      b.mirror(() => {
        for (let i = 0; i < 4; i++) b.prism([[-0.5, -0.8], [0.45, -0.9], [0.7, 0.3], [0, 1.0], [-0.55, 0.4]], 0.9, { at: [2.45 + Math.sin(i * 2) * 0.2, 2.2 + i * 2.4, 0.3 - (i % 2) * 0.7], rot: [i * 14, 70, i * 9 - 10], mat: i % 2 ? 'tertiary' : 'secondary', bevel: 0.15 });
        horn(b, [[1.9, 10.6, -0.2, 0.75], [3.1, 11.9, -0.4, 0.5], [3.2, 13.9, 0.1, 0.05]], { mat: 'tertiary' });
      });
      for (const [x, y, l, turn] of RUNES) b.box([l, 0.26, 0.2], { at: [x, y, 1.66], rot: [0, 0, turn], mat: 'glow', bevel: 0.05 });
      b.flare({ at: [0, 7.4, 2.0], r: 2.6 });
      // On the back it has cracked, and that is where it hurts.
      b.sphere(1.5, { at: [0, 7.2, -1.35], squash: [0.9, 1.5, 0.5], seg: 9, rows: 7, mat: 'glow' });
      for (let i = 0; i < 7; i++) b.group({ at: [0, 7.2, -1.5], rot: [0, 0, i * 51] }, () => b.prism([[-0.35, 1.1], [0.35, 1.1], [0.2, 2.9], [-0.1, 3.3]], 0.5, { rot: [-10, 0, 0], mat: 'tertiary', bevel: 0.1 }));
      b.flare({ at: [0, 7.2, -2.2], r: 2.4 });
      b.motes({ at: [0, 7, 0], r: 5, n: 18, color: 'glow', rise: 0.6 });

      // One eye, high up, that turns by itself.
      b.joint('eye', { at: [0, 10.9, 1.2], axis: 'y', min: -50, max: 50 }, () => {
        b.sphere(0.95, { squash: [1.15, 0.8, 0.8], seg: 10, rows: 7, mat: 'dark' });
        b.sphere(0.5, { at: [0, 0, 0.5], squash: [1.2, 0.8, 0.7], mat: 'glow' });
        b.flare({ at: [0, 0, 1.0], r: 1.5 });
      });

      // Two hands without arms.
      b.mirror((s) => b.joint(`hand${s}`, { at: [4.6, 5.2, 0.6], slide: 'y', min: -12, max: 14 }, () => b.joint(`grip${s}`, { axis: 'x', min: -120, max: 120 }, () => {
        b.sphere(1.25, { squash: [0.85, 1.1, 1], rot: [0, 30, 8], seg: 7, rows: 5, mat: 'primary' });
        for (const z of [-0.7, 0, 0.7]) b.prism([[-0.3, -1.5], [0.3, -1.5], [0.36, 0.1], [-0.36, 0.1]], 0.55, { at: [-0.1, -0.8, z], rot: [0, 90, 0], mat: 'tertiary', bevel: 0.12 });
        b.torus(1.2, 0.12, { rot: [90, 0, 0], seg: 12, tube: 4, mat: 'glow' });
      })));
    });

    // Short legs that were never meant for this.
    b.group({ panel: 0, crease: 44 }, () => b.mirror((s) => b.joint(`hip${s}`, { at: [1.35, 1.9, 0], axis: 'x', min: -80, max: 80 }, () => {
      b.loft(FLESH, [[0.5, 1.6, 2.0], [-0.6, 1.7, 2.0], [-1.9, 2.1, 2.7, 0, 0.2]], { mat: 'secondary' });
      for (const x of [-0.6, 0, 0.6]) b.box([0.5, 0.6, 0.6], { at: [x, -1.55, 1.45], mat: 'tertiary', bevel: 0.14 });
    })));
  },
});
