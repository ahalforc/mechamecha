import { choice, definePart, hub, range, toggle } from '#engine';

export const swordWing = definePart({
  id: 'wing.swords',
  kind: 'wing',
  name: 'THOUSAND EDGE',
  blurb: 'Every blade came off a beaten rival. The rack has room for more.',
  tags: ['oni', 'blade'],
  stats: { mass: 6, firepower: 30, mobility: 4 },
  params: {
    count: range('Blades', 3, 9, 6),
    length: range('Blade length', 1.4, 4, 2.7),
    spread: range('Fan', 60, 170, 118, 1),
    style: choice('Forge', ['mixed', 'katana', 'cleaver', 'lance'], 'mixed'),
    lit: toggle('Heated edges', true),
  },
  build(b, p) {
    const n = p.count;
    b.joint('wingYaw', { axis: 'y', min: -40, max: 80, rest: 5, deploy: 0, sway: [1, 0.14, 0], label: 'Rack sweep' }, () => {
      hub(b, 0.24, 0.4, { cap: 'gold', rot: [0, 90, 0] });
      // Curved rack plate the hilts are clamped to.
      const top = 78, low = 78 - p.spread;
      b.torus(0.62, 0.1, { axis: 'z', start: low - 8, arc: p.spread + 16, band: [0.3, 0.2], seg: 40, mat: 'secondary' });
      b.torus(0.8, 0.05, { axis: 'z', start: low - 10, arc: p.spread + 20, band: [0.06, 0.28], seg: 40, mat: 'gold', panel: 0 });
      for (const a of [top - 6, (top + low) / 2, low + 6]) b.group({ rot: [0, 0, a] }, () => b.box([0.5, 0.13, 0.12], { at: [0.32, 0, 0], mat: 'joint', bevel: 0.02, panel: 0 }));
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1), a = top - t * p.spread;
        const L = p.length * (1 - 0.42 * Math.abs(t - 0.28) - (i % 2) * 0.1);
        const kind = p.style === 'mixed' ? (['katana', 'lance', 'cleaver'] as const)[i % 3]! : p.style;
        b.joint(`blade${i}`, { at: [0, 0, i % 2 ? 0.09 : -0.09], axis: 'z', min: -180, max: 180, rest: a * 0.92 - 4, deploy: a * 1.1 + 4, sway: [0.8, 0.26, i * 0.11], hidden: true }, () => {
          b.joint(`draw${i}`, { slide: 'x', min: 0, max: 1, rest: 0, deploy: 0.28, hidden: true }, () => {
            b.group({ rot: [0, 0, -90] }, () => {
              // Pommel at the hub, point outward.
              b.cyl(0.055, 0.5, { at: [0, 0.42, 0], mat: 'dark', seg: 6, panel: 0 });
              b.row(3, [0, 0.14, 0], () => b.torus(0.06, 0.018, { at: [0, 0.42, 0], mat: kind === 'katana' ? 'tertiary' : 'gold', seg: 8, tube: 4, panel: 0 }));
              b.cyl(0.08, 0.08, { at: [0, 0.16, 0], mat: 'gold', seg: 6, bevel: 0.02, panel: 0 });
              const y = 0.72, e = y + L;
              if (kind === 'katana') {
                b.cyl(0.17, 0.05, { at: [0, y - 0.03, 0], mat: 'gold', seg: 10, bevel: 0.01, panel: 0 });
                b.blade([[y, -0.08, 0.08, 0.06], [y + L * 0.5, -0.03, 0.13, 0.06], [e - 0.24, 0.07, 0.22, 0.05], [e, 0.25, 0.26, 0.01]], { mat: 'steel', panel: 0, ridge: 0.3, bias: 0.4 });
                if (p.lit) b.box([0.022, L * 0.62, 0.075], { at: [0.085, y + L * 0.42, 0], rot: [0, 0, -3.4], mat: 'heat', bevel: 0, panel: 0 });
              } else if (kind === 'cleaver') {
                b.box([0.4, 0.1, 0.12], { at: [0.02, y - 0.02, 0], mat: 'secondary', bevel: 0.03, panel: 0 });
                b.blade([[y, -0.1, 0.12, 0.08], [y + 0.2, -0.12, 0.26, 0.09], [e - 0.3, -0.12, 0.34, 0.08], [e, -0.1, 0.06, 0.02]], { mat: 'steel', panel: 0, ridge: 0.24, bias: 0 });
                b.cyl(0.055, 0.12, { axis: 'z', at: [0.12, e - 0.42, 0], mat: 'dark', seg: 8, panel: 0 });
              } else {
                b.prism([[-0.2, y], [-0.26, y + 0.18], [0, y + 0.06], [0.26, y + 0.18], [0.2, y], [0, y - 0.08]], 0.12, { mat: 'gold', bevel: 0.03, panel: 0 });
                b.blade([[y, -0.09, 0.09, 0.09], [y + L * 0.3, -0.12, 0.12, 0.09], [e, -0.005, 0.005, 0.01]], { mat: 'white', panel: 0, flat: 0.1 });
                if (p.lit) b.box([0.03, L * 0.44, 0.1], { at: [0, y + L * 0.28, 0], taper: [0.3, 0.6], mat: 'glow', bevel: 0, panel: 0 });
              }
            });
          });
        });
      }
    });
  },
});
