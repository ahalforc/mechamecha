import { choice, definePart, range, squircle, toggle } from '#engine';
import { along, sweep, type Node } from '../torsos/_shapes.ts';
import { waist } from './_waist.ts';

export const nagaPelvis = definePart({
  id: 'pelvis.naga',
  kind: 'pelvis',
  name: 'COILED NAGA',
  blurb: 'Snake body instead of legs: eleven metres of armoured vertebrae that have never been in a hurry.',
  tags: ['relic', 'oni'],
  stats: { mass: 22, armor: 26, mobility: 16, firepower: 6 },
  params: {
    rear: range('Rearing height', 0.7, 1.4, 1),
    coil: range('Coil radius', 0.8, 1.4, 1),
    turns: range('Coil turns', 0.8, 2, 1.6),
    girth: range('Girth', 0.75, 1.3, 1),
    tip: choice('Tail tip', ['blade', 'rattle', 'mace'], 'blade'),
    fins: toggle('Dorsal fins', true),
  },
  build(b, p) {
    const g = p.girth, R = 1.02 * p.coil, h = 1.9 * p.rear, floor = -h - 1.05;
    // Body path: waist, rearing neck, then a loosening spiral on the ground.
    const nodes: Node[] = [[0, 0.02, 0, 0.36 * g], [0, -0.45 * p.rear, 0.08, 0.43 * g], [0, -1.05 * p.rear, 0.1, 0.5 * g], [0, -1.6 * p.rear, -0.22, 0.54 * g]];
    const steps = Math.round(p.turns * 8);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, a = Math.PI * (1.12 + p.turns * 2 * t), r = R * (0.86 + 0.86 * t), q = (0.54 - 0.27 * t) * g;
      nodes.push([Math.sin(a) * r, floor + q + Math.max(0, 1 - t * 2.6) * 0.62, Math.cos(a) * r, q]);
    }

    waist(b, () => {
      b.loft(squircle(2.6, 14), [[0.06, 0.62, 0.52], [-0.14, 0.94, 0.72], [-0.4, 0.96 * g, 0.86 * g], [-0.62, 0.8 * g, 0.84 * g]], { mat: 'frame', crease: 50, panel: 0 });
      // Hip fan where the plates begin.
      b.mirror(() => {
        for (let i = 0; i < 3; i++) sweep(b, [[0.36, -0.12 - i * 0.12, 0.16 - i * 0.22, 0.12, 0.08], [0.62 + i * 0.03, -0.24 - i * 0.14, 0.1 - i * 0.24, 0.1, 0.05], [0.72 + i * 0.1, -0.66 - i * 0.16, 0.02 - i * 0.28, 0.008]], { mat: i % 2 ? 'gold' : 'primary', k: 1.3, seg: 6 });
      });
      b.prism([[-0.2, 0.04], [0.2, 0.04], [0.3, -0.18], [0, -0.56], [-0.3, -0.18]], 0.16, { at: [0, 0, 0.42 * g], rot: [6, 0, 0], mat: 'gold', bevel: 0.04, panel: 0 });

      // Scutes: short cups that overlap like stacked bowls. Pale belly bands face the front.
      const segs = nodes.length - 1, n = Math.round(segs * 2.6);
      for (let i = 1; i < n; i++) {
        const t = i / n, A = along(nodes, t - 0.45 / n), B = along(nodes, t + 0.62 / n);
        const gold = i % 6 === 0;
        sweep(b, [[...A.at, A.r * 1.09], [...B.at, B.r * 0.9]], { mat: gold ? 'gold' : i % 6 === 3 ? 'secondary' : 'primary', bias: i % 2 ? 0.4 : -0.2, seg: 12, steps: 1, crease: 30, panel: 0.6, up: [0, 1, 0.02] });
        const C = along(nodes, t), up = t * segs < 3.4;
        if (up) {
          b.group({ at: C.at, rot: [(-Math.atan2(C.dir[2], -C.dir[1]) * 180) / Math.PI, 0, 0] }, () =>
            b.prism([[-0.3 * g, 0.07], [0.3 * g, 0.07], [0.2 * g, -0.11], [0, -0.16], [-0.2 * g, -0.11]], 0.16, { at: [0, 0, C.r * 0.99], rot: [10, 0, 0], mat: 'white', bevel: 0.04, panel: 0 }));
        }
        if (p.fins && up && i % 2 === 0) {
          const o: [number, number, number] = [0, 0.35, -1];
          const f = C.r * 1.15, at = C.at, d = C.dir;
          sweep(b, [[at[0] + o[0] * C.r * 0.85, at[1] + o[1] * C.r * 0.85, at[2] + o[2] * C.r * 0.85, 0.07, 0.2], [at[0] + o[0] * (C.r + f * 0.5) + d[0] * f * 0.3, at[1] + o[1] * (C.r + f * 0.5) + d[1] * f * 0.3, at[2] + o[2] * (C.r + f * 0.5) + d[2] * f * 0.3, 0.045, 0.14], [at[0] + o[0] * (C.r + f) + d[0] * f * 0.9, at[1] + o[1] * (C.r + f) + d[1] * f * 0.9, at[2] + o[2] * (C.r + f) + d[2] * f * 0.9, 0.006]], { mat: 'trim', k: 1, seg: 4, steps: 2, up: d });
        }
      }
      sweep(b, nodes, { mat: 'dark', seg: 10, steps: 3, panel: 0 });

      // Live tail end: a chain that lifts and flicks.
      const end = along(nodes, 1), yaw = (Math.atan2(end.dir[0], end.dir[2]) * 180) / Math.PI;
      const links = 5, l = 0.38;
      const link = (i: number) => {
        const r = end.r * (1 - i * 0.13), q = end.r * (1 - (i + 1) * 0.13);
        sweep(b, [[0, 0, -0.06, r * 1.08], [0, 0, l * 0.9, q * 0.96]], { mat: i % 2 ? 'primary' : 'secondary', seg: 10, steps: 1, crease: 30 });
        b.sphere(q * 0.9, { at: [0, 0, l], mat: 'dark', seg: 8, rows: 5, panel: 0 });
        if (p.fins) sweep(b, [[0, r * 0.8, l * 0.3, 0.05, 0.1], [0, r * 1.3, l * 0.7, 0.03, 0.07], [0, r * 1.7, l * 1.3, 0.006]], { mat: 'trim', k: 1, seg: 4, steps: 2, up: [0, 0, 1] });
        if (i < links - 1) return b.joint(`tail${i + 1}`, { at: [0, 0, l], axis: [1, 0.55, 0], min: -45, max: 45, rest: i < 2 ? -15 : 5, sway: [4 + i * 1.6, 0.22, -i * 0.14], hidden: true }, () => link(i + 1));
        if (p.tip === 'blade') {
          b.torus(q * 1.1, 0.04, { axis: 'z', at: [0, 0, l], seg: 10, tube: 4, mat: 'gold', panel: 0 });
          b.blade([[0, -0.08, 0.08, 0.08], [0.24, -0.24, 0.16, 0.08], [0.6, -0.18, 0.1, 0.06], [1.15, 0.1, 0.12, 0.01]], { at: [0, 0, l], rot: [90, 0, 90], mat: 'steel', panel: 0 });
        } else if (p.tip === 'rattle') {
          for (let k = 0; k < 5; k++) b.sphere(q * (2 - k * 0.24), { at: [0, 0, l + 0.1 + k * 0.23], squash: [1, 1, 0.72], mat: k % 2 ? 'white' : 'gold', seg: 9, rows: 6, panel: 0 });
          b.box([0.09, 0.09, 0.09], { at: [0, 0, l + 1.2], mat: 'glow', bevel: 0, panel: 0 });
        } else {
          b.sphere(0.34, { at: [0, 0, l + 0.28], mat: 'primary', seg: 10, rows: 7, panel: 0 });
          for (const [x, y, z] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -0.6, 0], [0, 0, 1], [0.7, 0.7, 0.3], [-0.7, 0.7, 0.3]] as const) sweep(b, [[x * 0.24, y * 0.24, l + 0.28 + z * 0.24, 0.11], [x * 0.7, y * 0.7, l + 0.28 + z * 0.7, 0.008]], { mat: 'steel', k: 1, seg: 4, steps: 1 });
        }
        return undefined;
      };
      b.joint('tail0', { at: end.at, axis: 'y', min: -180, max: 180, rest: yaw, sway: [7, 0.22, 0.1], label: 'Tail sweep' }, () => link(0));

      b.mirror((s) => b.socket(`hip.${s}`, { at: [0.52 * g, -0.2, -0.04], accepts: 'hip', label: `Side skirt ${s}` }));
    }, { pitch: 8 });
  },
});
