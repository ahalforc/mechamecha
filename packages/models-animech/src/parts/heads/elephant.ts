import { barrel, definePart, range, toggle } from '#engine';
import { ROUND, SHELL, along, cap, eye, horn, slab } from '../_shape.ts';
import { bite, skull } from './_skull.ts';

export const elephantHead = definePart({
  id: 'head.elephant', kind: 'head', name: 'LONG MEMORY',
  blurb: 'Two tusks for the front line, and a trunk with a cannon in it. It remembers who fired first.',
  tags: ['hulk'],
  stats: { mass: 13, armor: 30, firepower: 34, sensors: 12 },
  params: { size: range('Size', 0.85, 1.25, 1), tusks: range('Tusks', 0.6, 2.2, 1.1), curl: range('Tusk curl', 0, 1.6, 0.6), trunk: range('Trunk', 0.8, 1.25, 1), ears: range('Ears', 0.5, 1.4, 1), gun: toggle('Trunk gun', true) },
  build(b, p) {
    const k = p.tusks, c = p.curl, e = p.ears, n = 9, l = (5.6 * p.trunk) / n;
    skull(b, {
      size: p.size, jaw: [0, -1.2, 0.5], gape: 32,
      top: () => {
        b.loft(ROUND, [[-0.9, 2.3, 2.5, 0, 0.1], [0.4, 2.8, 3.1, 0, 0.15], [1.7, 1.9, 2.3, 0, 0.0], [2.3, 1.2, 1.4, 0, -0.1]], { axis: 'z', mat: 'frame' });
        // Forehead in two domes with a ridge between them.
        b.mirror(() => b.loft(SHELL, [[-0.9, 1.0, 1.3, 0.66, 1.0], [0.4, 1.35, 1.7, 0.7, 1.05], [1.55, 1.0, 1.5, 0.52, 0.72], [2.25, 0.6, 1.0, 0.34, 0.4]], { axis: 'z', mat: 'primary' }));
        b.prism([[-0.8, 1.4], [0.4, 2.05], [1.6, 1.6], [2.4, 0.7], [2.3, 0.2], [0, 0.4]], 0.46, { axis: 'x', mat: 'tertiary', bevel: 0.14 });
        b.mirror((s) => {
          slab(b, [[-0.6, 0.9], [0.9, 1.0], [1.9, 0.4], [1.7, -0.9], [0.6, -1.2], [-0.6, -0.8]], 1.22, 0.34, { mat: 'secondary', rot: [0, 8, 0] });
          eye(b, 0.4, [1.26, 0.35, 1.72], { turn: 52, tilt: 10 });
          cap(b, 0.55, { at: [1.42, -0.55, 0.5], depth: 0.4 });
          // Tusks come out of armoured sockets beside the trunk.
          b.pipe(0.42, 0.26, 0.9, { axis: 'z', at: [0.86, -0.75, 1.9], rot: [26, 0, 0], seg: 12, mat: 'steel', panel: 0 });
          horn(b, [[0.86, -0.8, 1.9, 0.28], [0.98, -1.25, 1.9 + 1.0 * k, 0.26], [1.05, -1.2 + 0.25 * c, 1.9 + 2.2 * k, 0.19], [0.92, -0.75 + 1.35 * c, 1.9 + 3.3 * k, 0.03]], { mat: 'white', steps: 4, seg: 9 });
          b.joint(`ear${s}`, { at: [1.35, 0.5, -0.1], axis: 'y', min: -30, max: 60, rest: 12, deploy: -14, sway: [7, 0.16, s === 'L' ? 0 : 0.1], label: `Ear ${s === 'L' ? 'left' : 'right'}` }, () => b.group({ rot: [0, 0, -8] }, () => {
            b.prism([[-0.1, 0.9], [1.3 * e, 1.7 * e], [2.6 * e, 1.0 * e], [2.5 * e, -0.7 * e], [1.4 * e, -2.0 * e], [0.3, -1.0]], 0.24, { mat: 'primary', bevel: 0.09 });
            b.prism([[0.25, 0.5], [1.25 * e, 1.1 * e], [2.0 * e, 0.6 * e], [1.95 * e, -0.5 * e], [1.25 * e, -1.25 * e], [0.45, -0.55]], 0.34, { mat: 'secondary', bevel: 0.05 });
            for (const y of [0.45, 0, -0.45]) b.box([1.3 * e, 0.09, 0.4], { at: [1.15 * e, y * e, 0], mat: 'heat', panel: 0 });
          }));
        });
        bite(b, [0, -1.0, 2.6], 5.6 + 0.8 * k, 'tusk');
        // The trunk hangs down in links. Its first joint is the one a swing uses.
        const lift = [18, 64, 88, 84, 62, 30], turn = (i: number) => along(lift, i / (n - 1));
        const draw = (i: number) => {
          b.joint(`trunk${i}`, { at: [0, 0, i ? l : 0], axis: 'x', min: i ? -45 : -100, max: 45, rest: i ? turn(i) - turn(i - 1) : turn(0), sway: [2.4 + i * 0.5, 0.21, -i * 0.08], hidden: i > 2, label: i ? 'Trunk curl' : 'Trunk lift' }, () => {
            const r = along([0.74, 0.56, 0.44, 0.36, 0.32], i / n);
            const seg = () => {
              b.sphere(r * 0.88, { mat: 'joint', seg: 9, rows: 6, panel: 0 });
              b.loft(SHELL, [[l * 0.12, r * 1.75, r * 1.75], [l * 0.55, r * 2, r * 2], [l * 0.96, r * 1.6, r * 1.6]], { axis: 'z', mat: i % 2 ? 'secondary' : 'primary' });
              if (i < n - 1) return draw(i + 1);
              b.group({ at: [0, 0, l] }, () => {
                if (p.gun) { barrel(b, 0.17, 0.7, { seg: 9, rings: 1 }); b.muzzle({ at: [0, 0, 0.75], shot: 'shell', rate: 1.4, size: 1.2 }); }
                b.radial(3, () => horn(b, [[0, r * 0.7, -0.1, 0.13], [0, r * 1.0, 0.35, 0.11], [0, r * 0.4, 0.75, 0.02]], { mat: 'steel', seg: 6 }), { axis: 'z' });
              });
            };
            if (i) seg(); else b.joint('trunkYaw', { axis: 'y', min: -60, max: 60, sway: [4, 0.13, 0.3], label: 'Trunk swing' }, seg);
          });
        };
        b.group({ at: [0, -0.15, 2.0] }, () => draw(0));
      },
      low: () => {
        b.loft(SHELL, [[-0.4, 1.5, 0.9, 0, -0.1], [0.7, 1.15, 0.7, 0, -0.2], [1.4, 0.6, 0.4, 0, -0.1]], { axis: 'z', mat: 'secondary' });
      },
    });
  },
});
