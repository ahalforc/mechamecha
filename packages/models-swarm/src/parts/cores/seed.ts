import { definePart, greeble, range, squircle, strip } from '#engine';
import { fittings, heart } from './_kit.ts';

export const seed = definePart({
  id: 'core.seed',
  kind: 'core',
  name: 'SEED',
  blurb: 'A husk of armour around one small sun. Everything outside of it can be replaced.',
  tags: ['machine', 'insect'],
  stats: { armor: 70, mass: 34, output: 210 },
  params: { length: range('Length', 4, 8, 5.6, 0.1), girth: range('Girth', 1, 2.2, 1.5), gap: range('Opening', 0.3, 1.2, 0.7) },
  build(b, p) {
    const L = p.length / 2, g = p.girth, o = p.gap, ring = squircle(2.6, 16);
    // Nose and tail are two halves of a husk, with the heart in the slit between them.
    b.loft(ring, [[o, g * 0.86, g * 0.8], [o + 0.25, g, g * 0.92], [L * 0.62, g * 0.74, g * 0.62, 0, -0.06], [L * 0.9, g * 0.3, g * 0.24, 0, -0.14], [L, g * 0.05, g * 0.05, 0, -0.18]].map(([t, u, v, x = 0, y = 0]) => [t!, u! * 1.25, v! * 1.25, x, y] as const), { axis: 'z', mat: 'primary', crease: 30 });
    b.loft(ring, [[-L, g * 0.52, g * 0.46], [-L * 0.8, g * 0.86, g * 0.78], [-o - 0.25, g * 1.02, g * 0.94], [-o, g * 0.86, g * 0.8]].map(([t, u, v]) => [t!, u! * 1.25, v! * 1.25] as const), { axis: 'z', mat: 'secondary', crease: 30 });
    for (const z of [-1, 1]) { b.torus(g * 0.98, 0.1, { axis: 'z', at: [0, 0, z * o], seg: 24, tube: 5, mat: 'gold', panel: 0 }); b.cyl(g * 0.8, 0.12, { axis: 'z', at: [0, 0, z * (o - 0.02)], seg: 20, mat: 'dark', panel: 0 }); }
    b.radial(5, () => b.box([0.14, 0.14, o * 2], { at: [0, g * 0.9, 0], mat: 'steel', bevel: 0.03, panel: 0 }), { axis: 'z', start: 36 });
    heart(b, Math.min(g * 0.72, o * 1.15));
    b.mirror(() => {
      b.prism([[o + 0.3, 0.1], [L * 0.86, 0], [L * 0.62, 0.34], [o + 0.4, 0.52]], 0.12, { axis: 'x', at: [g * 1.02, 0, 0], mat: 'trim', bevel: 0.03 });
      strip(b, [L * 0.5, 0.07], { at: [g * 1.12, -0.12, -L * 0.52], rot: [0, 90, 0], mat: 'glow' });
      greeble(b, [L * 0.44, g * 0.5], { at: [g * 0.96, -g * 0.5, -L * 0.5], rot: [40, 90, 0], unit: 0.26, height: 0.16, density: 0.7 });
    });
    b.box([g * 0.4, 0.2, L * 0.7], { at: [0, g * 1.1, -L * 0.42], mat: 'tertiary', bevel: 0.08 });
    b.decal('number', [0.7, 0.7], { at: [0, g * 1.21, -L * 0.42], rot: [-90, 0, 180] });
    fittings(b, { mind: { at: [0, g * 0.84, L * 0.42], rot: [8, 0, 0] }, drive: { at: [0, 0, -L] }, emitter: { at: [0, -g * 0.98, o + 0.5] }, fab: { at: [g * 1.12, 0.1, -L * 0.36] }, vane: { at: [g * 0.8, g * 0.6, -L * 0.62] } });
  },
});
