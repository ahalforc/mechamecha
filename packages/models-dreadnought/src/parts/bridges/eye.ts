import { definePart, range, squircle, toggle } from '#engine';

export const eye = definePart({
  id: 'bridge.eye',
  kind: 'bridge',
  name: 'THIRD EYE',
  blurb: 'It is not a window. It looks back.',
  tags: ['alien'],
  stats: { mass: 20, sensors: 85, crew: 12 },
  params: { size: range('Eye', 0.6, 1.7, 1), crest: range('Crest', 0.4, 4, 2), stalk: range('Stalk', 0, 2.4, 0.5), lids: toggle('Eyelids', true) },
  build(b, p) {
    const r = 0.72 * p.size, y = 0.5 + p.stalk + r * 0.8, round = squircle(2.3, 14);
    b.loft(round, [[-0.15, 2.3 * p.size, 2.6 * p.size], [0.25, 1.7 * p.size, 2.0 * p.size, 0, -0.1], [y - r * 0.7, 1.2 * p.size, 1.2 * p.size, 0, -0.16], [y, 1.5 * p.size, 1.35 * p.size, 0, -0.3]], { mat: 'primary', crease: 70, panel: 0.5 });
    for (let i = 0; i < 3; i++) b.torus((1.0 - i * 0.12) * p.size, 0.06, { at: [0, 0.12 + i * (y - r) * 0.3, -0.06 * i], seg: 18, tube: 5, mat: 'secondary', panel: 0 });
    b.group({ at: [0, y, 0] }, () => {
      b.joint('gaze', { axis: 'y', min: -40, max: 40, aim: 'yaw', sway: [14, 0.06, 0], label: 'Gaze' }, () => {
        b.joint('gazePitch', { axis: 'x', min: -25, max: 25, aim: 'pitch', sway: [6, 0.09, 0.3], label: 'Gaze pitch' }, () => {
          b.sphere(r * 0.98, { mat: 'white', seg: 18, rows: 10, panel: 0 });
          b.cyl(r * 0.62, 0.05, { r2: r * 0.58, axis: 'z', at: [0, 0, r * 0.78], seg: 18, mat: 'glow', bias: -1.6, panel: 0 });
          b.sphere(r * 0.44, { at: [0, 0, r * 0.72], squash: [1, 1, 0.6], mat: 'glow', bias: 0, seg: 14, rows: 6, panel: 0 });
          b.sphere(r * 0.3, { at: [0, 0, r * 0.88], squash: [0.34, 1, 0.5], mat: 'dark', seg: 10, rows: 6, panel: 0 });
          b.flare({ at: [0, 0, r * 1.15], r: r * 0.5, color: 'glow' });
        });
      });
      // Bony orbit around the eye.
      b.torus(r * 1.08, r * 0.17, { axis: 'z', at: [0, 0, r * 0.18], seg: 20, tube: 7, mat: 'secondary', panel: 0 });
      if (p.lids) for (const [id, s] of [['lidUpper', 1], ['lidLower', -1]] as const) b.joint(id, { axis: 'x', min: -80, max: 80, rest: s * -24, deploy: s * -46, sway: [4, 0.13, 0.1], label: s > 0 ? 'Upper lid' : 'Lower lid' }, () => {
        const pts = Array.from({ length: 7 }, (_, i) => { const a = (i / 6) * 90 * (Math.PI / 180); return [Math.cos(a) * r * 1.07, Math.sin(a) * r * 1.07] as const; });
        b.lathe([...pts, ...pts.slice().reverse().map(([x, yy]) => [x * 0.96, yy * 0.96] as const)], { seg: 16, mat: 'primary', crease: 60, panel: 0.4, scale: [1, s, 1], closed: true });
      });
    });
    // Crest blades sweeping back like a frill.
    const c = p.crest;
    b.group({ at: [0, y + r * 0.4, -r * 0.5] }, () => {
      b.blade([[-0.6, -0.42, 0.3, 0.2], [c * 0.4, -0.5, 0.12, 0.16], [c, -0.72, -0.6, 0.03]], { rot: [0, -90, 0], mat: 'white' });
      b.mirror(() => [22, 44, 66].forEach((a, i) => {
        const l = c * (0.86 - i * 0.16);
        b.blade([[-0.5, -0.34, 0.22, 0.14], [l * 0.45, -0.42, 0.06, 0.1], [l, -0.7, -0.62, 0.02]], { rot: [0, -90, -a], mat: i % 2 ? 'white' : 'primary' });
        b.sphere(0.05 * p.size, { at: [Math.sin((a * Math.PI) / 180) * l * 0.98, Math.cos((a * Math.PI) / 180) * l * 0.98, -0.66], mat: 'glow', seg: 6, rows: 4, panel: 0 });
      }));
    });
    b.mirror(() => { for (let i = 0; i < 3; i++) b.sphere(0.13 * p.size - i * 0.025, { at: [(0.62 + i * 0.05) * p.size, 0.42 + p.stalk * 0.3 - i * 0.02, (0.72 - i * 0.3) * p.size], mat: 'glow', bias: -0.8, seg: 8, rows: 5, panel: 0 }); });
  },
});
