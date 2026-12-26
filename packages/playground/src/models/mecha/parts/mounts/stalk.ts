import { definePart, range, toggle } from '#engine';
import { edge, horn, sample, type Cut } from '../weapons/_kit.ts';

export const stalk = definePart({
  id: 'mount.stalk',
  kind: 'mount',
  name: 'SECOND OPINION',
  blurb: 'Living gun on a bony neck, with its own brain stem. The pilot was told not to feed it.',
  tags: ['relic', 'gun'],
  stats: { mass: 3, firepower: 24, power: -8, mobility: 2 },
  params: {
    bones: range('Vertebrae', 4, 11, 7),
    size: range('Skull size', 0.6, 1.7, 1),
    curl: range('Curl', 0.3, 1.6, 1),
    spines: toggle('Spines', true),
    restless: range('Restlessness', 0, 2, 1),
  },
  build(b, p) {
    const n = p.bones, step = 0.27;
    // Root: ribs clutching the shoulder.
    b.sphere(0.27, { at: [0, 0.06, 0], squash: [1.1, 0.7, 1.1], mat: 'frame', seg: 10, rows: 6, panel: 0 });
    b.radial(5, () => horn(b, [[0, 0.2, 0.08, 0.075], [0, 0.17, 0.3, 0.07], [0, -0.02, 0.42, 0.045], [0, -0.22, 0.38, 0.006]], { mat: 'white' }));
    // Bend per joint, with a running total so the skull can level itself out.
    const bend = (i: number, up: boolean) => {
      const t = i / n;
      return (up ? (i === 0 ? -34 : t < 0.55 ? -2 : 22) : i === 0 ? -24 : t < 0.45 ? -8 : 27) * p.curl;
    };
    const total = (up: boolean) => Array.from({ length: n }, (_, i) => bend(i, up)).reduce((a, x) => a + x, 0);
    const link = (i: number) => {
      if (i === n) return head();
      const t = i / n, s = 1 - t * 0.42;
      // S-curve: back off the shoulder, then over it. Combat mode rears it up to strike.
      b.joint(`bone${i}`, { at: [0, i ? step * (1 - (t - 1 / n) * 0.3) : 0.12, 0], axis: 'x', min: -80, max: 80, rest: bend(i, false), deploy: bend(i, true), sway: [2.6 * p.restless, 0.23, -i * 0.11], hidden: true }, () => {
        b.joint(`twist${i}`, { axis: 'z', min: -40, max: 40, sway: [3 * p.restless, 0.17, i * 0.13], hidden: true }, () => {
          b.cyl(0.075 * s, step, { at: [0, step / 2, 0], mat: 'dark', seg: 6, panel: 0 });
          b.loft([[-0.5, -0.1], [-0.3, -0.42], [0.3, -0.42], [0.5, -0.1], [0.32, 0.4], [-0.32, 0.4]], [[0.0, 0.2 * s, 0.22 * s], [0.1, 0.36 * s, 0.38 * s], [0.21, 0.22 * s, 0.24 * s]], { mat: i % 3 === 1 ? 'primary' : 'white', panel: 0 });
          if (p.spines) horn(b, [[0, 0.1, -0.12 * s, 0.065 * s], [0, 0.17, -0.3 * s, 0.045 * s], [0, 0.3, -0.46 * s, 0.006]], { mat: 'white' });
          link(i + 1);
        });
      });
    };
    const head = () => {
      b.joint('gaze', { at: [0, step, 0], axis: 'x', min: -240, max: 120, rest: 22 - total(false), deploy: 4 - total(true), aim: 'pitch', label: 'Gaze' }, () => {
        b.group({ scale: p.size }, () => {
          // Beaked skull split around one eye.
          b.loft([[-0.5, 0], [-0.36, -0.34], [0, -0.44], [0.36, -0.34], [0.5, 0], [0.32, 0.36], [0, 0.5], [-0.32, 0.36]], [[-0.34, 0.12, 0.14, 0, 0.1], [-0.16, 0.42, 0.4, 0, 0.1], [0.1, 0.5, 0.44, 0, 0.1], [0.24, 0.38, 0.32, 0, 0.12]], { axis: 'z', mat: 'white', panel: 0 });
          b.sphere(0.15, { at: [0, 0.08, 0.2], mat: 'energy', seg: 10, rows: 6, panel: 0 });
          b.flare({ at: [0, 0.08, 0.34], r: 0.3, color: 'energy' });
          edge(b, sample(6, (t): Cut => [0.02 + t * 0.62, 0.27 + 0.05 * Math.sin(t * 3) - t * t * 0.2, 0.05 * (1 - t) + 0.01, 0.06 * (1 - t) + 0.004, 0.3 * (1 - t) + 0.02]), { mat: 'primary', flat: 0.4, spine: 0.4 });
          b.mirror(() => horn(b, [[0.2, 0.12, -0.02, 0.07], [0.3, 0.22, -0.2, 0.055], [0.34, 0.36, -0.42, 0.006]], { mat: 'white' }));
          b.mirror((s) => b.joint(`jaw${s}`, { at: [0.1, -0.06, 0.02], axis: [1, 0.5, 0], min: -10, max: 60, rest: 6, deploy: 30, sway: [3 * p.restless, 0.5, 0], hidden: true }, () => {
            edge(b, sample(5, (t): Cut => [t * 0.56, -0.02 + 0.1 * t * t, 0.07 * (1 - t) + 0.004, 0.04 * (1 - t) + 0.004, 0.09 * (1 - t) + 0.01]), { mat: 'steel' });
          }));
          b.muzzle({ at: [0, 0.08, 0.45], shot: 'pulse', rate: 1.6, size: 0.45 });
          b.muzzle({ at: [0, 0.08, 0.45], shot: 'bolt', rate: 3.2, size: 0.8 });
        });
      });
    };
    link(0);
  },
});
