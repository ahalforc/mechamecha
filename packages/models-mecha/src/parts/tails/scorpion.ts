import { barrel, definePart, hose, hub, nozzle, range, toggle, type PartBuilder } from '#engine';
import { along, horn, lerp } from '../arms/_shapes.ts';

export const scorpionTail = definePart({
  id: 'tail.scorpion',
  kind: 'tail',
  name: 'ANTARES',
  blurb: 'Siege cannon on a spine. In combat mode it looks over the pilot\'s shoulder.',
  tags: ['relic', 'vulture', 'gun'],
  stats: { mass: 9, firepower: 36, power: -14, mobility: -2 },
  params: {
    links: range('Links', 6, 11, 8),
    reach: range('Reach', 0.75, 1.35, 1),
    calibre: range('Calibre', 0.7, 1.5, 1),
    pincers: toggle('Pincers', true),
  },
  build(b, p) {
    const n = p.links, l = (6.1 * p.reach) / n;
    // Heading of each link above the horizontal, base to tip, folded and raised.
    const low = [-28, -4, 26, 58, 88, 112, 134, 150], high = [8, 40, 68, 88, 98, 112, 138, 164];
    const head = (list: number[], i: number) => along(list, i / (n - 1));
    const link = (b: PartBuilder, i: number) => {
      const t = i / n, s = lerp(1, 0.72, t);
      const step = (list: number[]) => head(list, i) - (i ? head(list, i - 1) : 0);
      b.joint(`link${i}`, { at: [0, 0, i ? -l : -0.1], axis: 'x', min: -60, max: 90, rest: step(low), deploy: step(high), sway: [i ? 0.7 : 1.2, 0.19, -i * 0.08], hidden: i > 0, label: 'Tail root' }, () => {
        hub(b, 0.2 * s, 0.56 * s, { cap: 'gold' });
        b.loft([[-0.5, -0.1], [-0.36, 0.4], [0, 0.56], [0.36, 0.4], [0.5, -0.1], [0.28, -0.44], [-0.28, -0.44]], [[-0.02, 0.44 * s, 0.46 * s], [-l * 0.24, 0.72 * s, 0.74 * s], [-l * 0.78, 0.6 * s, 0.6 * s], [-l * 0.92, 0.4 * s, 0.4 * s]], { axis: 'z', mat: i % 2 ? 'secondary' : 'primary', panel: 0.8 });
        // Dorsal plate points back toward the root, so the row bristles when raised.
        b.prism([[-l * 0.12, 0.3 * s], [-l * 0.78, 0.3 * s], [-l * 0.62, 0.46 * s], [-l * 0.2, 0.74 * s]], 0.2 * s, { axis: 'x', mat: 'white', bevel: 0.04, panel: 0 });
        if (i < n - 1) { hose(b, [0.2 * s, -0.22 * s, -l * 0.2], [0.18 * s, -0.2 * s, -l * 1.1], [0.08, -0.06, 0], 0.04, 'dark'); return link(b, i + 1); }
        // Turned over so +Z is forward again once the tail has arched.
        b.joint('gunYaw', { at: [0, 0, -l], rot: [180, 0, 0], axis: 'y', min: -70, max: 70, aim: 'yaw', label: 'Stinger yaw' }, () => {
          b.cyl(0.24, 0.5, { mat: 'joint', seg: 12, bevel: 0.05, panel: 0 });
          b.joint('gunPitch', { axis: 'x', min: -80, max: 80, rest: 30, deploy: 14, aim: 'pitch', label: 'Stinger pitch' }, () => gun(b));
        });
      });
    };
    const gun = (b: PartBuilder) => {
      const k = p.calibre;
      b.loft([[-0.5, -0.2], [-0.34, 0.38], [0, 0.5], [0.34, 0.38], [0.5, -0.2], [0.24, -0.5], [-0.24, -0.5]], [[-0.62, 0.3 * k, 0.32 * k, 0, 0.06], [-0.36, 0.7 * k, 0.66 * k, 0, 0.04], [0.24, 0.8 * k, 0.72 * k], [0.62, 0.46 * k, 0.42 * k]], { axis: 'z', mat: 'primary' });
      b.prism([[-0.7, 0.18 * k], [-0.4, 0.42 * k], [0.3, 0.42 * k], [0.6, 0.2 * k]], 0.2 * k, { axis: 'x', mat: 'tertiary', bevel: 0.04, panel: 0 });
      nozzle(b, 0.17 * k, 0.24, { at: [0, 0.06, -0.58], flame: 0.7, seg: 10 });
      b.joint('gunRecoil', { slide: 'z', min: -0.6, max: 0.1, recoil: -0.36, hidden: true }, () => {
        barrel(b, 0.13 * k, 1.35, { at: [0, 0, 0.5], rings: 3 });
        b.orb({ at: [0, 0, 1.86], r: 0.09 * k });
        b.muzzle({ at: [0, 0, 1.95], shot: 'beam', rate: 0.6, size: 1.2 * k });
      });
      if (p.pincers) b.mirror((s) => b.joint(`pincer${s}`, { at: [0.36 * k, 0, 0.3], axis: 'y', min: -20, max: 60, rest: 2, deploy: 24, sway: [2, 0.4, 0], hidden: true }, () => {
        horn(b, [[0, 0, 0], [0.24, 0, 0.3], [0.2, 0, 0.72], [-0.06, 0, 1.06]], [0.12, 0.13, 0.08, 0.004], { mat: 'white', seg: 6, crease: 35 });
      }));
    };
    b.box([0.6, 0.44, 0.3], { at: [0, 0, 0], mat: 'frame', bevel: 0.08 });
    link(b, 0);
  },
});
