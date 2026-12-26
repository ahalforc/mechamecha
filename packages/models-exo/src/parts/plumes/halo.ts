import { choice, definePart, range } from '#engine';

export const haloPlume = definePart({
  id: 'plume.halo', kind: 'plume', name: 'NIMBUS', blurb: 'A containment ring for whatever it is that the wearer keeps thinking.',
  tags: ['archon'], stats: { sensors: 8, mobility: 2 },
  params: { size: range('Size', 0.5, 1.6, 0.92), rays: range('Rays', 0, 16, 12, 1), style: choice('Ring', ['single', 'double', 'broken'], 'double'), gap: range('Distance', 0, 0.6, 0.14) },
  build(b, p) {
    const r = p.size;
    b.joint('halo', { at: [0, 0.1, -p.gap], axis: 'z', spin: 9, hidden: true }, () => {
      const arcs = p.style === 'broken' ? [[8, 104], [128, 104], [248, 104]] as const : [[0, 360]] as const;
      for (const [start, arc] of arcs) { b.torus(r, 0.03, { axis: 'z', start, arc, mat: 'gold', seg: 40, tube: 5, panel: 0 }); b.torus(r - 0.06, 0.018, { axis: 'z', start, arc, mat: 'energy', seg: 40, tube: 4, panel: 0 }); }
      if (p.style === 'double') b.torus(r * 0.72, 0.016, { axis: 'z', mat: 'gold', seg: 32, tube: 4, panel: 0 });
      for (let i = 0; i < p.rays; i++) { const l = i % 2 ? 0.16 : 0.34; b.group({ rot: [0, 0, (i * 360) / p.rays] }, () => b.blade([[r + 0.05, -0.028, 0.028, 0.03], [r + 0.05 + l * 0.4, -0.036, 0.036, 0.03], [r + 0.05 + l * r, -0.002, 0.002, 0.006]], { mat: 'gold', panel: 0 })); }
      b.halo({ r: r - 0.03, w: 0.09, color: 'glow', speed: 0.1 });
    });
  },
});
