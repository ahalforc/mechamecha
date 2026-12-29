import { definePart, range, type V2 } from '#engine';
import { horn, lerp } from '../_shape.ts';

export const sailPack = definePart({
  id: 'pack.sail', kind: 'pack', name: 'RED SKY AT NIGHT',
  blurb: 'A capacitor two storeys tall. When it lights up from front to back, somebody is about to have a bad morning.',
  tags: ['saurian', 'tyrant'],
  stats: { mass: 9, armor: 7, firepower: 44, power: 30 },
  params: { height: range('Height', 1.8, 5, 3.5, 0.1), run: range('Length', 3.4, 7, 5.2, 0.1), spines: range('Spines', 5, 9, 7), notch: range('Notch', 0, 0.5, 0.16) },
  build(b, p) {
    const n = p.spines, at = (i: number) => { const t = i / (n - 1), z = lerp(p.run * 0.42, -p.run * 0.58, t); return { z, h: p.height * (0.42 + 0.62 * Math.sin(Math.PI * (0.12 + 0.76 * t))), lean: lerp(10, -34, t) * (Math.PI / 180) }; };
    const top = (i: number, k: number): V2 => { const { z, h, lean } = at(i); return [z + Math.sin(lean) * h * k, 0.1 + Math.cos(lean) * h * k]; };
    b.box([0.8, 0.6, p.run], { at: [0, 0, -p.run * 0.08], mat: 'joint', bevel: 0.16 });
    for (let i = 0; i < n; i++) {
      const [z1, y1] = top(i, 0.55), [z2, y2] = top(i, 1.06);
      horn(b, [[0, 0, at(i).z, 0.24], [0, y1, z1, 0.17], [0, y2, z2, 0.04]], { mat: 'primary', seg: 6, steps: 2 });
      if (i === n - 1) break;
      const mid = (k: number, sag: number): V2 => { const a = top(i, k), c = top(i + 1, k); return [(a[0] + c[0]) / 2, ((a[1] + c[1]) / 2) * (1 - sag)]; };
      b.prism([[at(i).z, 0], top(i, 0.46), mid(0.46, 0), top(i + 1, 0.46), [at(i + 1).z, 0]], 0.12, { axis: 'x', mat: 'secondary', bevel: 0.03 });
      b.prism([top(i, 0.46), top(i, 0.94), mid(0.94, p.notch), top(i + 1, 0.94), top(i + 1, 0.46), mid(0.46, 0)], 0.1, { axis: 'x', mat: 'tertiary', bevel: 0.03 });
      b.prism([top(i, 0.4), top(i, 0.5), top(i + 1, 0.5), top(i + 1, 0.4)], 0.16, { axis: 'x', mat: 'glow', bevel: 0.02, panel: 0 });
    }
    for (const [k, i] of [1, Math.floor(n / 2), n - 2].entries()) { const [z, y] = top(i, 1); b.muzzle({ at: [0, y, z], rot: [-62, k % 2 ? 22 : -22, 0], shot: 'homing', rate: 1, delay: k * 0.12, size: 0.8, color: 'glow' }); }
  },
});
