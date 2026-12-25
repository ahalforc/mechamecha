import { choice, definePart, range, type V3 } from '#engine';
import { horn, lerp, shell } from '../arms/_shapes.ts';

export const relicPauldron = definePart({
  id: 'pauldron.relic',
  kind: 'pauldron',
  name: 'SCAPULAR',
  blurb: 'Bone shoulder cap with horns and hanging ribs. Grown, not forged.',
  tags: ['relic'],
  stats: { mass: 3, armor: 12, firepower: 4 },
  params: {
    growth: choice('Growth', ['spikes', 'ribcage', 'both'], 'both'),
    spikes: range('Spikes', 2, 7, 3),
    length: range('Spike length', 0.5, 2.2, 1.2),
    sweep: range('Sweep back', 0, 1, 0.45),
  },
  build(b, p) {
    // Scapula: a smooth bone cap with a darker muscle under it.
    b.sphere(0.4, { at: [0.12, 0.04, 0], squash: [1.1, 0.95, 1.2], mat: 'secondary', panel: 0 });
    const cap = (k: number, a0: number, a1: number, e1: number) => (u: number, v: number): V3 => {
      const a = lerp(a0, a1, u), e = lerp(0.12, e1 - 0.35 * (2 * u - 1) ** 2, v);
      return [0.1 + Math.sin(e) * Math.cos(a) * 0.68 * k, 0.04 + Math.cos(e) * 0.56 * k, Math.sin(a) * Math.sin(e) * 0.72 * k];
    };
    shell(b, cap(1, -1.5, 1.5, 1.75), 0.09, { mat: 'white', nu: 8, nv: 6, crease: 60, panel: 0 });
    shell(b, cap(1.1, -1.05, 1.05, 1.1), 0.08, { mat: 'primary', nu: 7, nv: 5, crease: 60, panel: 0 });
    b.sphere(0.13, { at: [0.66, 0.3, 0.3], mat: 'energy', panel: 0, seg: 10, rows: 6 });
    b.torus(0.15, 0.045, { at: [0.64, 0.3, 0.29], axis: 'z', rot: [-20, 40, 0], mat: 'white', seg: 12, tube: 5, panel: 0 });
    b.flare({ at: [0.72, 0.32, 0.38], r: 0.3, color: 'energy' });
    if (p.growth !== 'ribcage') {
      for (let i = 0; i < p.spikes; i++) {
        const t = p.spikes > 1 ? i / (p.spikes - 1) : 0.5;
        // Fan from front to back, tallest in the second position.
        const a = lerp(0.8, -1.15, t), L = p.length * (1.15 - Math.abs(t - 0.35) * 0.95), s = p.sweep;
        const dx = Math.cos(a), dz = Math.sin(a) * 0.9;
        const base: V3 = [0.12 + dx * 0.44, 0.38 - t * 0.04, dz * 0.5];
        horn(b, [
          base,
          [base[0] + dx * 0.36 * L + 0.04, base[1] + 0.3 * L, base[2] + dz * 0.3 * L - 0.05 * s],
          [base[0] + dx * 0.5 * L + 0.06, base[1] + 0.8 * L, base[2] + dz * 0.4 * L - 0.34 * s * L],
          [base[0] + dx * 0.4 * L + 0.05, base[1] + 1.35 * L, base[2] + dz * 0.42 * L - 0.85 * s * L],
        ], [0.21, 0.18, 0.11, 0.003], { mat: 'white', seg: 7, crease: 35 });
        b.torus(0.15, 0.035, { at: [base[0] + dx * 0.05, base[1] + 0.07, base[2] + dz * 0.05], rot: [0, 0, -50 * dx], mat: 'gold', seg: 10, tube: 4, panel: 0 });
      }
    }
    if (p.growth !== 'spikes') {
      for (let i = 0; i < 3; i++) {
        const z = lerp(0.42, -0.5, i / 2), L = 1.25 - i * 0.1;
        horn(b, [[0.42, 0.24, z * 0.8], [0.86, 0.02, z], [0.94, -0.42 * L, z * 1.05], [0.66, -0.92 * L, z * 0.9]], [0.09, 0.13, 0.11, 0.004], { mat: i === 1 ? 'primary' : 'white', seg: 6, side: [0, 0, 1], flat: 0.7 });
      }
      b.joint('sinew', { at: [0.5, 0.1, 0], axis: 'z', min: -20, max: 40, sway: [2, 0.3, 0], hidden: true }, () => {
        horn(b, [[0, 0, 0.1], [0.24, -0.3, 0.06], [0.2, -0.72, 0]], [0.16, 0.15, 0.03], { mat: 'secondary', flat: 0.8 });
      });
    }
  },
});
