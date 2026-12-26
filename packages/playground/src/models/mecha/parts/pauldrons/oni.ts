import { definePart, range, toggle, type PartBuilder, type V3 } from '#engine';
import { horn, lerp, shell } from '../arms/_shapes.ts';

export const oniPauldron = definePart({
  id: 'pauldron.oni',
  kind: 'pauldron',
  name: 'O-SODE',
  blurb: 'Samurai shoulder guard. A laced lacquer curtain, every row swinging on its own cords.',
  tags: ['oni'],
  stats: { mass: 4, armor: 18 },
  params: {
    rows: range('Rows', 2, 7, 5),
    width: range('Width', 0.7, 1.6, 1.1),
    flare: range('Flare', 5, 80, 14, 1),
    cords: toggle('Silk cords', true),
    horns: toggle('Crown horns', true),
  },
  build(b, p) {
    const w = p.width, bow = (u: number) => 1 - (2 * u - 1) ** 2;
    // Dome cupping the shoulder ball, which sits a little inboard and below the socket.
    const dome = (v0: number, v1: number, k: number) => (u: number, v: number): V3 => {
      const a = (u - 0.5) * 4.4, e = lerp(v0, v1, v);
      return [-0.12 + Math.sin(e) * Math.cos(a) * 0.46 * k, -0.13 + Math.cos(e) * 0.46 * k, Math.sin(a) * Math.sin(e) * 0.48 * k];
    };
    shell(b, dome(0.02, 1.72, 1), 0.07, { mat: 'secondary', panel: 0, nu: 10, nv: 5, crease: 50 });
    shell(b, dome(1.62, 1.78, 1.03), 0.09, { mat: 'gold', panel: 0, nu: 10, nv: 1 });
    // Turned a little toward the front so the lacing shows head on.
    b.group({ rot: [0, -18, 0] }, () => {
      // Crown board the curtain hangs from. It overlaps the dome behind and the first row below.
      b.group({ at: [0.17, 0.31, 0], rot: [0, 0, -13] }, () => {
        const face = (u: number) => 0.2 * bow(u), drop = (u: number) => 0.09 * (2 * u - 1) ** 2;
        shell(b, (u, v) => [face(u) + v * 0.07, 0.3 - v * 0.44 - drop(u), (u - 0.5) * 1.2 * w], 0.1, { mat: 'primary', panel: 0, bias: 0.4, nu: 8, nv: 2 });
        shell(b, (u, v) => [face(u), 0.36 - v * 0.09 - drop(u), (u - 0.5) * 1.28 * w], 0.15, { mat: 'gold', panel: 0, nu: 8, nv: 1 });
        if (p.horns) for (const s of [1, -1]) horn(b, [[0.0, 0.24, 0.42 * w * s], [0.03, 0.5, 0.64 * w * s], [0.06, 0.9, 0.62 * w * s]], [0.08, 0.06, 0.004], { mat: 'gold', seg: 5 });
        // Shoulder cords: from the board over the dome to the collar.
        for (const s of [1, -1]) {
          b.tube([[0.1, 0.2, 0.3 * w * s], [-0.12, 0.27, 0.27 * w * s], [-0.4, 0.06, 0.2 * s], [-0.64, -0.3, 0.13 * s]], 0.045, { mat: 'tertiary', seg: 6, panel: 0 });
          b.sphere(0.075, { at: [0.0, 0.25, 0.29 * w * s], mat: 'gold', seg: 8, rows: 5, panel: 0 });
        }
      });
      const h = 0.33, step = 0.25;
      const row = (b: PartBuilder, i: number) => {
        if (i >= p.rows) return;
        const wide = (1.08 + i * 0.05) * w;
        b.joint(`row${i}`, {
          at: i ? [0.02, -step, 0] : [0.22, 0.27, 0], axis: 'z', min: -30, max: 100,
          rest: i ? -(p.flare * 0.62) / p.rows : p.flare, ...(i ? {} : { deploy: Math.min(100, p.flare + 22) }), sway: [i ? 1.6 : 1, 0.35, -i * 0.11], hidden: i > 0, label: 'Sode swing',
        }, () => {
          const bulge = (u: number) => 0.24 * bow(u);
          shell(b, (u, v) => [bulge(u) + v * 0.05, -v * h, (u - 0.5) * wide * (1 + v * 0.05)], 0.06, { mat: i % 2 ? 'secondary' : 'primary', panel: 0, bias: i % 2 ? 0.4 : 0.2, nv: 2 });
          shell(b, (u, v) => [bulge(u) + 0.055, -h + 0.07 - v * 0.1, (u - 0.5) * wide * 1.07], 0.085, { mat: 'gold', panel: 0, nv: 1 });
          if (p.cords) for (let k = 0; k < 4; k++) { const u = 0.17 + k * 0.22; b.box([0.03, 0.16, 0.06], { at: [bulge(u) + 0.05, -0.13, (u - 0.5) * wide], mat: 'tertiary', bevel: 0, panel: 0 }); }
          // House badge, riveted to the first row and hanging over the second.
          if (!i) {
            b.cyl(0.2, 0.12, { axis: 'x', at: [0.36, -0.22, 0], mat: 'gold', seg: 12, bevel: 0.03, panel: 0 });
            b.decal('emblem', [0.3, 0.3], { at: [0.424, -0.22, 0], rot: [0, 90, 0], mat: 'secondary', bias: -1 });
          }
          row(b, i + 1);
        });
      };
      row(b, 0);
    });
  },
});
