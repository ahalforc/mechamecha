import { definePart, range, toggle, type PartBuilder, type V3 } from '#engine';
import { horn } from '../arms/_shapes.ts';

/** Sheathed sword along Z: hilt forward, curved scabbard trailing behind. */
function sheathed(b: PartBuilder, L: number, k: number) {
  const at = (t: number): V3 => [0, 0.16 * L * t * t * k, -L * t];
  horn(b, [0, 0.33, 0.66, 1].map(at), [0.11 * k, 0.108 * k, 0.1 * k, 0.085 * k], { mat: 'primary', bias: 0.4, seg: 8, flat: 0.62, side: [0, 1, 0] });
  for (const [t, w, m] of [[0.02, 0.1, 'gold'], [0.2, 0.05, 'tertiary'], [0.27, 0.05, 'tertiary'], [0.6, 0.06, 'gold'], [0.97, 0.16, 'gold']] as const) {
    const c = at(t), d = at(t + 0.02), a = Math.atan2(d[1] - c[1], c[2] - d[2]) * 57.3;
    b.group({ at: c, rot: [a, 0, 0] }, () => b.cyl(0.125 * k, w, { axis: 'z', seg: 8, mat: m, bevel: 0.015, panel: 0, scale: [0.72, 1, 1] }));
  }
  // Tsuba, wrapped grip, pommel.
  b.cyl(0.2 * k, 0.045, { axis: 'z', at: [0, 0, 0.08], seg: 10, mat: 'gold', bevel: 0.01, panel: 0 });
  b.torus(0.17 * k, 0.03, { axis: 'z', at: [0, 0, 0.08], seg: 12, tube: 4, mat: 'dark', panel: 0 });
  horn(b, [[0, 0, 0.1], [0, -0.01, 0.4 * k], [0, 0.03, 0.8 * k]], [0.075 * k, 0.066 * k, 0.076 * k], { mat: 'dark', seg: 8, flat: 0.8, side: [0, 1, 0] });
  for (let i = 0; i < 4; i++) b.box([0.13 * k, 0.13 * k, 0.05], { at: [0, 0, (0.2 + i * 0.15) * k], rot: [0, 0, 45], mat: 'tertiary', bevel: 0.01, panel: 0 });
  b.cyl(0.085 * k, 0.07, { axis: 'z', at: [0, 0.03, 0.82 * k], seg: 8, mat: 'gold', bevel: 0.02, panel: 0 });
}

export const katanaHip = definePart({
  id: 'hip.katana',
  kind: 'hip',
  name: 'DAISHO',
  blurb: 'Long and short in black scabbards. Only drawn for people worth naming.',
  tags: ['oni', 'blade'],
  stats: { mass: 2, firepower: 12 },
  params: {
    length: range('Scabbard length', 1.6, 4, 2.7),
    angle: range('Hang', 0, 70, 30, 1),
    pair: toggle('Short sword', true),
    cord: toggle('Hanging cord', true),
  },
  build(b, p) {
    b.box([0.22, 0.26, 0.36], { at: [0.06, 0, 0], mat: 'joint', bevel: 0.04, panel: 0 });
    b.prism([[-0.3, 0.16], [0.3, 0.16], [0.36, -0.06], [0.16, -0.42], [-0.16, -0.42], [-0.36, -0.06]], 0.09, { axis: 'x', at: [0.2, 0, 0], rot: [0, 0, 12], mat: 'primary', bevel: 0.03 });
    b.cyl(0.1, 0.1, { axis: 'x', at: [0.26, -0.04, 0], mat: 'gold', seg: 8, bevel: 0.02, panel: 0 });
    b.joint('scabbard', { at: [0.42, 0.0, 0.16], rot: [0, -26, 0], axis: 'x', min: -90, max: 40, rest: -p.angle, deploy: -p.angle + 24, sway: [1.6, 0.27, 0], label: 'Scabbard' }, () => sheathed(b, p.length, 1.35));
    if (p.pair) b.joint('shortScabbard', { at: [0.32, 0.2, 0.18], rot: [0, -12, 0], axis: 'x', min: -90, max: 40, rest: -p.angle * 0.5, deploy: -p.angle * 0.5 + 16, sway: [1.6, 0.27, 0.2], label: 'Short scabbard' }, () => sheathed(b, p.length * 0.62, 1.05));
    if (p.cord) b.joint('cord', { at: [0.5, -0.02, -0.16], axis: 'z', min: -20, max: 50, rest: 6, sway: [4, 0.4, 0.3], hidden: true }, () => {
      b.tube([[0, 0, 0], [0.05, -0.24, 0.02], [0.02, -0.6, 0]], 0.032, { mat: 'tertiary', panel: 0, seg: 5 });
      b.cyl(0.05, 0.3, { r2: 0.02, at: [0.02, -0.72, 0], mat: 'tertiary', seg: 6, panel: 0 });
    });
  },
});
