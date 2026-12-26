import { definePart, range } from '#engine';
import { tuft } from '../_armour.ts';

export const mohawkPlume = definePart({
  id: 'plume.mohawk', kind: 'plume', name: 'RAZOR CREST', blurb: 'Optical fibre, brushed upright. It changes shade with its owner’s mood, which is always the same.',
  tags: ['moroi', 'strix'], stats: { sensors: 4 },
  params: { height: range('Height', 0.2, 1.2, 0.55), length: range('Length', 0.5, 1.4, 1), full: range('Fullness', 10, 40, 26, 1), sweep: range('Sweep', 0, 1.4, 0.7) },
  build(b, p) {
    const at = (t: number) => { const a = -0.75 + t * 2.3 * p.length; return [0, Math.cos(a) * 0.5 - 0.5, -Math.sin(a) * 0.52] as const; };
    for (let i = 0; i < 8; i++) b.box([0.1, 0.07, 0.15], { at: at(i / 7), rot: [-(-0.75 + (i / 7) * 2.3 * p.length) * 57, 0, 0], mat: 'dark', bevel: 0.02, panel: 0 });
    for (const x of [-0.03, 0.03]) tuft(b, Array.from({ length: p.full }, (_, i) => { const [, y, z] = at(i / (p.full - 1)); return [x, y, z] as const; }), (t) => {
      const a = -0.75 + t * 2.3 * p.length, h = p.height * (0.65 + 0.5 * Math.sin(Math.min(1, t * 1.3) * Math.PI)) * b.rand(0.85, 1.1);
      return [x * 1.6, Math.cos(a) * h, -Math.sin(a) * h - p.sweep * h * 0.7];
    }, { r: 0.045, mat: 'tertiary', alt: 'glow', every: 6 });
  },
});
