import { PROFILE, choice, definePart, nozzle, range, toggle, type Decal, type PartBuilder } from '#engine';
import { shell } from '../arms/_shapes.ts';

export const bannerPack = definePart({
  id: 'backpack.banner',
  kind: 'backpack',
  name: 'SASHIMONO',
  blurb: 'Thruster pack flying tall war banners. If they can read the cloth, they are already in range.',
  tags: ['oni'],
  stats: { mass: 4, thrust: 22, armor: 2 },
  params: {
    poles: range('Banners', 1, 4, 2),
    height: range('Pole height', 0.7, 1.5, 1.05),
    width: range('Cloth width', 0.7, 1.5, 1.05),
    drop: range('Cloth length', 2, 5, 3),
    mark: choice('Mark', ['emblem', 'number', 'kanji'], 'emblem'),
    torn: toggle('Battle torn', true),
  },
  build(b, p) {
    b.loft(PROFILE.oct, [[-0.72, 0.5, 0.3, 0, -0.18], [-0.2, 0.92, 0.5, 0, -0.24], [0.44, 0.98, 0.5, 0, -0.24], [0.76, 0.6, 0.26, 0, -0.16]], { mat: 'secondary' });
    b.prism([[-0.3, 0.62], [0.3, 0.62], [0.42, 0.2], [0.2, -0.56], [0, -0.7], [-0.2, -0.56], [-0.42, 0.2]], 0.14, { at: [0, 0, -0.5], mat: 'primary', bevel: 0.05 });
    b.torus(0.24, 0.04, { axis: 'z', at: [0, 0.16, -0.59], mat: 'gold', seg: 14, tube: 5, panel: 0 });
    b.decal('emblem', [0.34, 0.34], { at: [0, 0.16, -0.585], rot: [0, 180, 0], mat: 'gold' });
    b.mirror((s) => {
      nozzle(b, 0.17, 0.32, { at: [0.26, -0.5, -0.36], rot: [-46, 14, 0], flame: 1.7, petals: 5 });
      b.box([0.26, 0.3, 0.3], { at: [0.54, 0.0, -0.3], mat: 'joint', bevel: 0.05, panel: 0 });
      b.socket(`wing.${s}`, { at: [0.66, 0.02, -0.36], accepts: 'wing', label: `Wing ${s}` });
    });
    const H = 3.4 * p.height, W = p.width, h = 0.82, hung = p.drop;
    const cloth = (b: PartBuilder, id: string, i: number) => {
      if (i >= hung) return;
      const last = i === hung - 1;
      b.joint(`cloth${id}${i}`, { at: [0, i ? -h + 0.015 : 0, 0], axis: 'x', min: -40, max: 40, rest: i ? 0 : 3, sway: [2.2 + i * 1.8, 0.33, -i * 0.16], hidden: true }, () => {
        const cut = p.torn && last ? [0.4, 1.15, 0.7, 1.3, 0.9, 1.35, 0.55, 1.1, 0.3] : [];
        // Flat under the stencil, curling only along the free edge.
        const wave = (u: number) => 0.09 * Math.sin(i * 1.3 + 0.6) * Math.max(0, u - 0.8) * 5;
        shell(b, (u, v) => [u * W, -v * h * (cut[Math.round(u * 8)] ?? 1), wave(u)], 0.03, { mat: 'tertiary', panel: 0, nu: 8, nv: 1, crease: 50 });
        // Dyed bands down both edges tie the segments into one flag.
        for (const [u0, u1] of [[0, 0.12], [0.88, 1]] as const) if (!cut.length) shell(b, (u, v) => { const k = u0 + (u1 - u0) * u; return [k * W, -v * h, wave(k)]; }, 0.05, { mat: 'primary', panel: 0, nu: 1, nv: 1 });
        const m: Decal | null = i === 0 ? p.mark : i === 1 ? (p.mark === 'number' ? 'emblem' : 'number') : !last ? 'stripes' : null;
        const sz = Math.min(h * 0.9, W * 0.72);
        if (m) for (const f of [1, -1]) b.decal(m, [m === 'stripes' ? W * 0.72 : sz, m === 'stripes' ? h * 0.4 : sz], { at: [W * 0.48, -h * 0.5, f * 0.021], rot: [0, f > 0 ? 0 : 180, 0], mat: 'secondary', bias: -1 });
        cloth(b, id, i + 1);
      });
    };
    const pole = (id: string, x: number, lean: number, k: number) => {
      b.cyl(0.12, 0.6, { at: [x, 0.46, -0.44], rot: [-4, 0, -lean], mat: 'joint', seg: 8, bevel: 0.03, panel: 0 });
      b.joint(`pole${id}`, { at: [x, 0.5, -0.46], axis: 'z', min: -60, max: 60, rest: -lean, deploy: -lean * 1.7, sway: [0.7, 0.27, x], label: `Banner ${id}` }, () => {
        b.group({ rot: [-6, 0, 0] }, () => {
          const top = H * k;
          b.cyl(0.05, top, { at: [0, top / 2, 0], mat: 'dark', seg: 6, panel: 0 });
          b.cyl(0.035, W + 0.14, { axis: 'x', at: [W / 2 + 0.01, top - 0.1, 0], mat: 'dark', seg: 6, panel: 0 });
          b.lathe([[0.02, 0], [0.09, 0.06], [0.05, 0.13], [0.07, 0.17], [0.002, 0.44]], { at: [0, top - 0.02, 0], seg: 8, mat: 'gold', panel: 0 });
          b.box([0.09, 0.09, 0.09], { at: [W + 0.09, top - 0.1, 0], mat: 'gold', bevel: 0.02, panel: 0 });
          for (let i = 0; i < 5; i++) b.torus(0.075, 0.02, { at: [0, top - 0.26 - i * 0.52, 0], mat: 'gold', seg: 8, tube: 4, panel: 0 });
          b.group({ at: [0.05, top - 0.13, 0] }, () => cloth(b, id, 0));
        });
      });
    };
    if (p.poles === 1) pole('C', 0, 0, 1.1);
    else {
      b.mirror((s) => pole(s, 0.34, 10, 1));
      if (p.poles === 3) pole('C', 0, 0, 1.25);
      if (p.poles === 4) b.mirror((s) => pole(`${s}2`, 0.52, 34, 0.82));
    }
  },
});
