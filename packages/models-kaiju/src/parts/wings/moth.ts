import { definePart, range, toggle, type Slot, type V2 } from '#engine';
import { lerp, horn } from '../_shape.ts';
import { wingRig } from './_rig.ts';

export const mothWing = definePart({
  id: 'wing.moth', kind: 'wing', name: 'EVENING SERVICE',
  blurb: 'The eyes on them follow you. The dust on them follows you home.',
  tags: ['abyssal', 'umbral', 'gale'],
  stats: { mass: 6, speed: 22, senses: 8, dread: 12 },
  params: { size: range('Size', 0.7, 1.4, 1), scallop: range('Scallop', 0, 0.3, 0.14), eyes: toggle('Eye spots', true), dust: toggle('Dust', true) },
  build(b, p) {
    const s = p.size;
    wingRig(b, () => {
      const petal = (a0: number, a1: number, len: number, z: number, mats: readonly [Slot, Slot, Slot], id: string, sway: number) => b.joint(id, { at: [0.4, 0, z], axis: 'y', min: -40, max: 40, sway: [sway, 0.42, 0], hidden: true }, () => {
        const n = 12, rim = (k: number, w: number): V2[] => Array.from({ length: n + 1 }, (_, i) => {
          const u = i / n, a = (lerp(a0, a1, u) * Math.PI) / 180, r = len * k * (0.62 + 0.38 * Math.sin(Math.PI * (0.16 + u * 0.72))) * (1 - p.scallop * w * Math.abs(Math.sin(u * Math.PI * 4)));
          return [Math.cos(a) * r, Math.sin(a) * r];
        });
        b.prism([[0, 0], ...rim(1, 1)], 0.2, { at: [0, 0, -0.1], mat: mats[0], bevel: 0.05 });
        b.prism([[0.3, 0.05], ...rim(0.8, 0.6)], 0.34, { at: [0, 0, -0.1], mat: mats[1], bevel: 0.05 });
        b.prism([[0.5, 0.1], ...rim(0.42, 0)], 0.48, { at: [0, 0, -0.1], mat: mats[2], bevel: 0.05 });
        for (const u of [0.12, 0.34, 0.58, 0.82]) { const a = (lerp(a0, a1, u) * Math.PI) / 180, r = len * 0.86; horn(b, [[0, 0, 0, 0.34], [Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, 0.05, 0.2], [Math.cos(a) * r, Math.sin(a) * r, 0, 0.04]], { mat: 'trim', seg: 5 }); }
        if (p.eyes) { const a = (lerp(a0, a1, 0.46) * Math.PI) / 180, r = len * 0.64; b.group({ at: [Math.cos(a) * r, Math.sin(a) * r, 0.12] }, () => { b.cyl(len * 0.13, 0.2, { axis: 'z', seg: 16, mat: 'dark' }); b.cyl(len * 0.09, 0.32, { axis: 'z', seg: 14, mat: 'glow', bias: -0.4 }); b.cyl(len * 0.04, 0.44, { axis: 'z', seg: 10, mat: 'dark' }); }); }
      });
      petal(74, -8, 11.5 * s, 0, ['primary', 'tertiary', 'secondary'], 'foreWing', 5);
      petal(-14, -78, 8.2 * s, -0.5, ['secondary', 'primary', 'tertiary'], 'hindWing', 7);
      b.sphere(1.0, { mat: 'tertiary' });
      if (p.dust) b.motes({ at: [5 * s, 2, 0], r: 6 * s, n: 30, color: 'glow', rise: -0.5, size: 1.6 });
    });
  },
});
