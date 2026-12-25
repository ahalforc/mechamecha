import { definePart, range, squircle, toggle } from '#engine';
import { lames, rope, shell } from '../torsos/_shapes.ts';
import { waist } from './_waist.ts';

export const oniPelvis = definePart({
  id: 'pelvis.oni',
  kind: 'pelvis',
  name: 'KUSAZURI',
  blurb: 'Samurai hips with a skirt of hanging plates, laced by hand. It rattles when it walks.',
  tags: ['oni'],
  stats: { mass: 8, armor: 22, mobility: 5 },
  params: {
    width: range('Hip width', 0.85, 1.35, 1.05),
    length: range('Plate length', 0.5, 1.9, 1.05),
    flare: range('Flare', 0, 40, 15, 1),
    rows: range('Lames', 2, 6, 4, 1),
    cloth: toggle('War banner', true),
  },
  build(b, p) {
    const w = p.width, L = p.length;
    waist(b, () => {
      b.cyl(0.3, 0.2, { at: [0, 0.02, 0], mat: 'frame', panel: 0 });
      b.loft(squircle(2.7, 12), [[0.0, 0.8, 0.66], [-0.24, 1.2 * w, 0.84], [-0.56, 1.1 * w, 0.76], [-0.9, 0.42, 0.46]], { mat: 'frame', crease: 40, panel: 0 });
      // Obi: broad sash, gold edged, knotted at the back.
      shell(b, 0.52 * w, 0.62 * w, 0.06, -0.24, { arc: 360, seg: 18, squash: 0.76, t: 0.1, mat: 'tertiary', panel: 0 });
      shell(b, 0.54 * w, 0.545 * w, 0.09, 0.03, { arc: 360, seg: 18, squash: 0.77, t: 0.08, mat: 'gold', panel: 0 });
      rope(b, Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return [Math.sin(a) * 0.6 * w, -0.1, Math.cos(a) * 0.47 * w] as const; }), 0.05, { mat: 'white', steps: 3 });
      b.mirror(() => {
        b.prism([[0, 0.02], [0.34, 0.2], [0.42, 0.02], [0.32, -0.16]], 0.12, { at: [0, -0.06, -0.54 * w], rot: [0, -14, 0], mat: 'tertiary', bevel: 0.03, panel: 0 });
        b.cyl(0.26, 0.3, { axis: 'x', at: [0.56 * w, -0.52, 0], mat: 'joint', bevel: 0.05, seg: 12, panel: 0 });
      });

      // Plates hang from the sash in a ring. Two hinges each, so they drape.
      const r = 0.6 * w, half = Math.ceil(p.rows / 2), h = L / p.rows;
      const panel = (id: string, turn: number, arc: number, drop: number, main: 'primary' | 'secondary', phase: number, out = 0) => {
        const a = (turn * Math.PI) / 180;
        b.joint(`plate${id}`, { at: [Math.sin(a) * (r + out), -0.2 + out * 0.3, Math.cos(a) * r * 0.78], axis: [Math.cos(a), 0, -Math.sin(a)], min: -85, max: 10, rest: -p.flare, sway: [2.2, 0.31, phase], label: 'Skirt plate', hidden: id !== 'A' && !id.startsWith('BL') }, () => {
          lames(b, half, 0.52, h * half * drop, { at: [-Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5], arc, turn, t: 0.055, flare: 0.012, seg: 4, mat: main, laces: 3, lace: main === 'primary' ? 'white' : 'tertiary' });
          b.joint(`hem${id}`, { at: [0, -h * half * drop, 0], axis: [Math.cos(a), 0, -Math.sin(a)], min: -60, max: 30, rest: p.flare * 0.4, sway: [3, 0.31, phase - 0.12], hidden: true }, () => {
            lames(b, p.rows - half, 0.55, h * (p.rows - half) * drop, { at: [-Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5], arc: arc * 1.05, turn, t: 0.055, flare: 0.016, seg: 4, mat: main, laces: 3, lace: main === 'primary' ? 'white' : 'tertiary' });
          });
        });
      };
      b.mirror((s) => {
        const ph = s === 'L' ? 0 : 0.35;
        panel(`B${s}`, 34, 44, 1, 'primary', ph);
        panel(`C${s}`, 90, 62, 0.8, 'secondary', ph + 0.12, 0.34);
        b.prism([[0.42 * w, -0.02], [0.9 * w, 0.02], [1.0 * w, -0.1], [0.5 * w, -0.24]], 0.4, { mat: 'gold', bevel: 0.04, panel: 0 });
        panel(`D${s}`, 134, 48, 1, 'primary', ph + 0.24);
      });
      panel('Z', 180, 44, 1.08, 'secondary', 0.5);
      if (p.cloth) {
        // Banner between the thighs, in three swinging folds.
        b.joint('banner', { at: [0, -0.2, 0.5 * w], axis: 'x', min: -80, max: 20, rest: -6, sway: [4, 0.24, 0], label: 'Banner' }, () => {
          b.box([0.42, 0.12, 0.1], { at: [0, 0, 0.02], mat: 'gold', bevel: 0.03, panel: 0 });
          b.prism([[-0.17, 0], [0.17, 0], [0.18, -0.42 * L], [-0.18, -0.42 * L]], 0.035, { mat: 'white', bevel: 0, panel: 0 });
          b.decal('emblem', [0.26, 0.26], { at: [0, -0.2 * L, 0.02], mat: 'secondary' });
          b.joint('bannerB', { at: [0, -0.42 * L, 0], axis: 'x', min: -60, max: 60, sway: [8, 0.24, -0.15], hidden: true }, () => {
            b.prism([[-0.18, 0], [0.18, 0], [0.19, -0.42 * L], [-0.19, -0.42 * L]], 0.035, { mat: 'white', bevel: 0, panel: 0 });
            b.joint('bannerC', { at: [0, -0.42 * L, 0], axis: 'x', min: -60, max: 60, sway: [12, 0.24, -0.3], hidden: true }, () => {
              b.prism([[-0.19, 0], [0.19, 0], [0.2, -0.4 * L], [0, -0.28 * L], [-0.2, -0.4 * L]], 0.035, { mat: 'trim', bevel: 0, panel: 0 });
            });
          });
        });
      } else panel('A', 0, 40, 1.05, 'secondary', 0.1);

      b.mirror((s) => b.socket(`leg.${s}`, { at: [0.62 * w, -0.52, 0], accepts: 'leg', label: `Leg ${s}`, default: 'leg.oni', optional: false }));
      b.mirror((s) => b.socket(`hip.${s}`, { at: [0.84 * w, -0.14, -0.02], accepts: 'hip', label: `Side skirt ${s}`, default: 'hip.katana' }));
      b.socket('tail', { at: [0, -0.35, -0.52], accepts: 'tail', label: 'Tail', trails: true });
    });
  },
});
