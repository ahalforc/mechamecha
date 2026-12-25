import { definePart, range, toggle } from '#engine';
import { sweep } from '../torsos/_shapes.ts';
import { neck } from './_neck.ts';

export const relicHead = definePart({
  id: 'head.relic',
  kind: 'head',
  name: 'GRAVEMAW',
  blurb: 'Horned predator skull. The jaw drops open and a beam comes out, which answers the question of what it is for.',
  tags: ['relic'],
  stats: { mass: 3, sensors: 16, armor: 6, firepower: 18 },
  params: {
    size: range('Size', 0.8, 1.4, 1.08),
    snout: range('Snout', 0.4, 1.5, 1),
    horns: range('Swept horns', 0, 1.8, 0.9),
    teeth: range('Teeth', 3, 8, 6),
    gullet: toggle('Lit gullet', true),
  },
  build(b, p) {
    const s = p.snout, tip = 0.3 + 0.46 * s;
    neck(b, p.size, () => {
      b.mirror(() => sweep(b, [[0.1, -0.02, -0.06, 0.06], [0.15, 0.2, -0.16, 0.07], [0.2, 0.42, -0.24, 0.05]], { mat: 'secondary', circuit: 1 }));
      // Cranium: long, swept back over the neck.
      sweep(b, [[0, 0.82, -0.86, 0.04, 0.03], [0, 0.78, -0.62, 0.2, 0.12], [0, 0.7, -0.28, 0.31, 0.25], [0, 0.62, 0.06, 0.32, 0.27], [0, 0.52, 0.32, 0.22, 0.18], [0, 0.42, tip * 0.8 + 0.06, 0.15, 0.115], [0, 0.34, tip + 0.08, 0.07, 0.06]], { mat: 'white', seg: 12, up: [0, 1, 0], k: 2.3, crease: 50 });
      // Brow, cheek arch and socket.
      b.mirror(() => {
        sweep(b, [[0.05, 0.66, 0.36, 0.04, 0.05], [0.24, 0.72, 0.24, 0.05, 0.07], [0.34, 0.64, 0.0, 0.05, 0.06], [0.32, 0.56, -0.24, 0.02]], { mat: 'white', seg: 6 });
        sweep(b, [[0.12, 0.38, 0.4 * s + 0.16, 0.04], [0.28, 0.4, 0.2, 0.06, 0.05], [0.36, 0.48, -0.04, 0.05, 0.07], [0.3, 0.52, -0.26, 0.03]], { mat: 'white', seg: 6 });
        b.sphere(0.135, { at: [0.21, 0.55, 0.2], squash: [0.9, 0.85, 1], mat: 'dark', seg: 10, rows: 6, panel: 0 });
        b.sphere(0.058, { at: [0.275, 0.555, 0.26], mat: 'glow', seg: 8, rows: 6, panel: 0 });
        b.flare({ at: [0.31, 0.555, 0.32], r: 0.2 });
        b.sphere(0.04, { at: [0.045, 0.45, tip + 0.02], squash: [0.7, 1.3, 1], mat: 'dark', seg: 6, rows: 4, panel: 0 });
        // Upper teeth.
        for (let i = 0; i < p.teeth; i++) {
          const t = i / (p.teeth - 1), z = tip + 0.04 - t * (tip - 0.08), x = 0.05 + 0.13 * Math.sqrt(t), big = i === 1 ? 1.8 : 1;
          b.blade([[0, -0.028, 0.028, 0.045], [0.1 * big, -0.004, 0.004, 0.01]], { at: [x, 0.36 + t * 0.03, z], rot: [180, 70, 0], mat: 'trim', panel: 0 });
        }
        if (p.horns > 0.05) {
          const h = p.horns;
          sweep(b, [[0.2, 0.82, -0.2, 0.1, 0.1], [0.36, 0.98, -0.42 * h - 0.1, 0.085, 0.085], [0.5, 1.02 + 0.1 * h, -0.8 * h - 0.1, 0.05], [0.46, 1.1 + 0.34 * h, -1.14 * h - 0.08, 0.008]], { mat: 'primary', k: 1, seg: 6 });
        }
      });
      // Sagittal ridge.
      b.prism([[-0.84, 0.8], [-0.62, 1.0], [-0.2, 1.06], [0.16, 0.9], [0.36, 0.68], [0.0, 0.8], [-0.5, 0.82]], 0.07, { axis: 'x', mat: 'primary', bevel: 0.02, panel: 0 });
      b.sphere(0.2, { at: [0, 0.36, -0.1], mat: 'dark', seg: 10, rows: 6, squash: [1, 0.8, 1.2], panel: 0 });
      if (p.gullet) {
        b.sphere(0.09, { at: [0, 0.33, 0.12], mat: 'energy', seg: 8, rows: 6, panel: 0 });
        b.flare({ at: [0, 0.3, 0.26], r: 0.24, color: 'energy' });
      }
      // The breath leaves between the teeth, once the jaw is down.
      b.muzzle({ at: [0, 0.2, tip - 0.04], rot: [3, 0, 0], shot: 'beam', rate: 0.45, delay: 0.3, size: 0.42 });
      // Jaw drops open in combat.
      b.joint('jaw', { at: [0, 0.4, -0.12], axis: 'x', min: 0, max: 48, rest: 5, deploy: 34, sway: [1.2, 0.24, 0.1], label: 'Jaw' }, () => {
        const jz = tip + 0.12;
        b.mirror(() => {
          b.sphere(0.075, { at: [0.25, 0, 0], mat: 'joint', seg: 8, rows: 6, panel: 0 });
          sweep(b, [[0.26, 0.02, 0, 0.06, 0.09], [0.23, -0.14, 0.14, 0.05, 0.09], [0.14, -0.18, jz * 0.62, 0.05, 0.07], [0.02, -0.17, jz, 0.05, 0.06]], { mat: 'white', seg: 6, k: 1.6 });
          sweep(b, [[0.2, -0.05, 0.02, 0.03], [0.22, 0.12, 0.1, 0.04], [0.18, 0.2, 0.02, 0.03]], { mat: 'secondary', circuit: 1, seg: 5 });
          for (let i = 0; i < p.teeth - 1; i++) {
            const t = i / (p.teeth - 1), z = jz - 0.03 - t * (jz - 0.24), x = 0.04 + 0.12 * Math.sqrt(t);
            b.blade([[0, -0.024, 0.024, 0.04], [i === 0 ? 0.17 : 0.085, -0.004, 0.004, 0.01]], { at: [x, -0.14, z], rot: [0, 70, 0], mat: 'trim', panel: 0 });
          }
        });
        b.prism([[jz - 0.16, -0.14], [jz + 0.05, -0.16], [jz - 0.02, -0.32], [jz - 0.2, -0.24]], 0.12, { axis: 'x', mat: 'primary', bevel: 0.03, panel: 0 });
      });
      b.mirror((k) => b.socket(`crest.${k}`, { at: [0.32, 0.66, -0.16], accepts: 'crest', label: `Horn ${k}` }));
    }, { r: 0.13 });
  },
});
