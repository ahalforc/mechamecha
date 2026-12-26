import { PROFILE, choice, definePart, range, toggle } from '#engine';
import { shell, sweep } from './_shapes.ts';

export const apertureTorso = definePart({
  id: 'torso.aperture',
  kind: 'torso',
  name: 'APERTURE',
  blurb: 'No chest, just a ring with the reactor hanging in the middle on nothing. It fires a beam straight out of the hole.',
  tags: ['seraph', 'relic'],
  stats: { mass: 10, armor: 16, mobility: 22, output: 40, firepower: 26 },
  params: {
    ring: range('Ring size', 0.8, 1.35, 1.05),
    depth: range('Ring depth', 0.6, 1.8, 1),
    frame: choice('Inner frame', ['gimbals', 'thorns', 'shards'], 'gimbals'),
    crown: range('Outer spines', 0, 9, 5, 1),
    waist: range('Waist length', 0.75, 1.5, 1.05),
    lit: toggle('Containment arcs', true),
  },
  build(b, p) {
    const R = 0.98 * p.ring, d = p.depth, cy = 0.2, wy = -0.55 - p.waist;

    b.group({ at: [0, cy, 0] }, () => {
      // Main ring: thick at the shoulders, thin at the throat and the base.
      const part = (from: number, to: number, w0: number, w1: number, mat: 'white' | 'primary' | 'secondary', deep: number) => {
        const st = [];
        const n = 7;
        for (let i = 0; i <= n; i++) {
          const t = i / n, a = ((from + (to - from) * t) * Math.PI) / 180, m = Math.sin(t * Math.PI);
          st.push([Math.cos(a) * R, Math.sin(a) * R, 0, w0 + (w1 - w0) * m, deep * d * (0.7 + 0.3 * m)] as const);
        }
        sweep(b, st, { mat, up: [0, 0, 1], k: 3, seg: 8, steps: 1, crease: 34, panel: 0.8 });
      };
      b.torus(R, 0.09, { axis: 'z', seg: 36, tube: 6, mat: 'dark', panel: 0 });
      b.torus(R - 0.1, 0.022, { axis: 'z', seg: 36, tube: 4, mat: 'glow', panel: 0 });
      b.mirror(() => {
        part(-14, 62, 0.15, 0.26, 'primary', 0.34);
        part(-74, -22, 0.1, 0.17, 'white', 0.24);
        part(66, 88, 0.1, 0.12, 'secondary', 0.28);
        // Shoulder boss joins the arm to the ring.
        const s: [number, number] = [R * 0.86, 0.5 * p.ring];
        b.loft(PROFILE.oct, [[s[0] - 0.02, 0.62 * d, 0.66, 0, s[1] - 0.02], [R * 1.04, 0.5, 0.52, 0, 0.51], [1.06 * p.ring + 0.12, 0.44, 0.46, -0.02, 0.52]], { axis: 'x', mat: 'secondary', circuit: 1 });
        b.cyl(0.31, 0.2, { axis: 'x', at: [1.1 * p.ring + 0.06, 0.52, -0.02], mat: 'joint', bevel: 0.05, panel: 0 });
        // Flat step on the shoulder, where a mount bolts on.
        b.prism([[-0.3, 0.42], [-0.26, 0.58], [0.2, 0.58], [0.34, 0.3], [0.2, 0.1]], 0.4, { at: [0.86 * p.ring, 0.2 * p.ring, -0.2], mat: 'primary', bevel: 0.05, panel: 0 });
        // Four pylons point at the reactor and hold it by field alone.
        for (const a of [38, -34]) b.group({ rot: [0, 0, a - 90] }, () => {
          b.prism([[-0.15, R - 0.08], [0.15, R - 0.08], [0.06, R - 0.34], [0, R - 0.44], [-0.06, R - 0.34]], 0.2 * d, { mat: 'secondary', bevel: 0.04, panel: 0 });
          b.box([0.05, 0.07, 0.1], { at: [0, R - 0.43, 0], mat: 'energy', bevel: 0, panel: 0 });
        });
        if (p.lit) for (const a of [38, -34]) { const c = Math.cos((a * Math.PI) / 180), n = Math.sin((a * Math.PI) / 180); b.arc([c * (R - 0.42), n * (R - 0.42), 0], [c * 0.24, n * 0.24, 0], { amp: 0.13 }); }
      });
      // Back-swept spines fan off the top of the ring like a monstrance.
      const n = p.crown;
      for (let i = 0; i < n; i++) {
        const a = n > 1 ? -52 + (104 * i) / (n - 1) : 0, mid = 1 - Math.abs(a) / 90;
        b.group({ rot: [-26, 0, -a], at: [0, 0, -0.1 * d] }, () => b.blade([[R - 0.02, -0.08, 0.08, 0.12], [R + 0.18, -0.1, 0.1, 0.12], [R + 0.4 + mid * 0.62, -0.01, 0.01, 0.02]], { mat: i % 2 ? 'gold' : 'white', panel: 0 }));
      }

      if (p.frame === 'gimbals') {
        for (let i = 0; i < 2; i++) b.joint(`gimbal${i}`, { axis: i ? [1, 0.25, 0] : [0.2, 1, 0], spin: i ? 46 : -34, hidden: true }, () => {
          const r = R * (0.72 - i * 0.16);
          b.torus(r, 0.03, { axis: 'z', seg: 30, band: [0.05, 0.1 * d], mat: i ? 'gold' : 'steel', panel: 0 });
          b.radial(i ? 2 : 4, () => b.box([0.12, 0.09, 0.16 * d], { at: [r, 0, 0], mat: 'secondary', bevel: 0.02, panel: 0 }), { axis: 'z' });
        });
      } else if (p.frame === 'thorns') {
        b.radial(14, (i) => sweep(b, [[R - 0.08, 0, 0, 0.055], [R - 0.26, 0.05, 0.03, 0.04], [R - (i % 2 ? 0.4 : 0.56), 0.16, 0, 0.006]], { mat: 'white', k: 1, seg: 4 }), { axis: 'z', start: 12 });
      } else {
        for (let i = 0; i < 9; i++) b.joint(`shard${i}`, { axis: 'z', spin: 16 + (i % 3) * 7, hidden: true }, () => {
          const a = i * 40, r = R * (0.52 + (i % 3) * 0.1);
          b.group({ rot: [0, 0, a] }, () => b.blade([[-0.22, -0.015, 0.015, 0.01], [-0.03, -0.1, 0.1, 0.12], [0.3, -0.015, 0.015, 0.01]], { at: [r, 0, ((i % 4) - 1.5) * 0.08], rot: [0, i * 50, 12], mat: i % 3 ? 'white' : 'trim', panel: 0 }));
        });
      }
      b.halo({ r: R * 0.84, w: 0.03, dashes: 24, speed: 0.12, color: 'energy' });
      // The whole chest is the gun. In combat a focusing ring lights up in front of the core.
      b.halo({ at: [0, 0, 0.42], r: 0.46 * p.ring, w: 0.035, dashes: 5, speed: 0.9, color: 'energy', deployed: true });
      b.muzzle({ at: [0, 0, 0.55], shot: 'beam', rate: 0.4, size: 0.9 });
    });

    // Throat: collar ring and clasp.
    const top = cy + R;
    b.prism([[-0.34, top - 0.16], [0.34, top - 0.16], [0.24, top + 0.06], [0.18, 1.22], [-0.18, 1.22], [-0.24, top + 0.06]], 0.44 * d, { mat: 'primary', bevel: 0.07 });
    b.cyl(0.22, 0.22, { at: [0, Math.max(1.14, top), -0.02], mat: 'joint', bevel: 0.03, panel: 0 });
    b.prism([[0, top - 0.44], [0.12, top - 0.2], [0.12, top - 0.02], [-0.12, top - 0.02], [-0.12, top - 0.2]], 0.52 * d, { mat: 'gold', bevel: 0.04, panel: 0 });

    // Waist: floating discs on a needle.
    const base = cy - R;
    b.prism([[-0.3, base + 0.12], [0.3, base + 0.12], [0.16, base - 0.16], [0, base - 0.36], [-0.16, base - 0.16]], 0.4 * d, { mat: 'primary', bevel: 0.07 });
    b.prism([[-0.21, base + 0.08], [0.21, base + 0.08], [0.13, base - 0.12], [0, base - 0.26], [-0.13, base - 0.12]], 0.4 * d + 0.06, { mat: 'secondary', bevel: 0.03, panel: 0 });
    b.decal('emblem', [0.24, 0.24], { at: [0, base - 0.05, 0.2 * d + 0.036], mat: 'white' });
    const gap = base - 0.1 - wy, k = 4;
    b.cyl(0.055, gap + 0.1, { at: [0, wy + gap / 2, 0], mat: 'energy', seg: 6, panel: 0 });
    for (let i = 0; i < k; i++) {
      const t = i / (k - 1), y = wy + 0.03 + (gap - 0.24) * t;
      b.joint(`disc${i}`, { at: [0, y, 0], axis: 'y', spin: i % 2 ? 24 : -24, hidden: true }, () => {
        shell(b, 0.13, 0.36 - t * 0.12, 0.07, -0.04, { arc: 360, seg: 8, t: 0.09, mat: i % 2 ? 'secondary' : 'white', panel: 0 });
      });
    }

    // Spur behind the ring carries the pack without blocking the view through it.
    sweep(b, [[0, top - 0.06, -0.12, 0.16, 0.1], [0, top - 0.12, -0.44, 0.13, 0.09], [0, 0.72, -0.58, 0.16, 0.1]], { mat: 'secondary', k: 3, seg: 8, circuit: 1 });

    b.socket('head', { at: [0, Math.max(1.24, top + 0.06), 0], accepts: 'head', label: 'Head', default: 'head.saint' });
    b.socket('core', { at: [0, cy, 0.0], accepts: 'core', label: 'Energy core', default: { part: 'core.orb', params: { size: 1.4 } } });
    b.mirror((s) => b.socket(`arm.${s}`, { at: [1.1 * p.ring + 0.2, 0.72, -0.02], accepts: 'arm', label: `Arm ${s}`, default: 'arm.seraph' }));
    b.mirror((s) => b.socket(`mount.${s}`, { at: [0.86 * p.ring, 0.98 * p.ring, -0.2], accepts: 'mount', label: `Shoulder mount ${s}`, room: [2.8, 5, 3.8] }));
    b.socket('back', { at: [0, 0.62, -0.66], accepts: 'backpack', label: 'Backpack', default: null });
    b.socket('waist', { at: [0, wy, 0], accepts: 'pelvis', label: 'Lower body', default: 'pelvis.hover', optional: false });
  },
});
