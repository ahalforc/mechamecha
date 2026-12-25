import { PROFILE, definePart, lens, nozzle, range, toggle, type V2 } from '#engine';

export const haloPack = definePart({
  id: 'backpack.halo',
  kind: 'backpack',
  name: 'MANDORLA',
  blurb: 'Ring of loose armour floating behind the shoulders. In combat it opens and lets go of homing rays.',
  tags: ['seraph', 'relic'],
  stats: { mass: 4, thrust: 30, output: 30, sensors: 12, firepower: 20 },
  params: {
    radius: range('Ring radius', 1, 2.8, 2),
    segments: range('Segments', 4, 16, 10),
    rays: range('Rays', 0, 1.8, 0.8),
    speed: range('Spin', -60, 60, 14, 1),
    tilt: range('Tilt', -30, 30, -6, 1),
    inner: toggle('Inner dial', true),
  },
  build(b, p) {
    const R = p.radius, n = p.segments;
    b.loft(PROFILE.oct, [[-0.7, 0.3, 0.24, 0, -0.14], [-0.1, 0.78, 0.44, 0, -0.22], [0.5, 0.7, 0.42, 0, -0.22], [0.84, 0.3, 0.2, 0, -0.14]], { mat: 'secondary', circuit: 0.8 });
    b.prism([[-0.2, 0.7], [0.2, 0.7], [0.3, 0.2], [0, -0.7], [-0.3, 0.2]], 0.16, { at: [0, 0, -0.44], mat: 'white', bevel: 0.05, panel: 0 });
    lens(b, 0.17, { at: [0, 0.3, -0.56], rot: [0, 180, 0], color: 'glow' });
    b.mirror((s) => {
      nozzle(b, 0.15, 0.3, { at: [0.24, -0.42, -0.3], rot: [-44, 10, 0], flame: 1.8, petals: 5 });
      b.box([0.24, 0.34, 0.28], { at: [0.44, 0.22, -0.26], mat: 'joint', rot: [0, 0, 8], bevel: 0.05, panel: 0 });
      b.socket(`wing.${s}`, { at: [0.56, 0.26, -0.32], accepts: 'wing', label: `Wing ${s}` });
    });
    b.joint('haloFloat', { at: [0, 1.15, -0.95], slide: 'y', min: -0.6, max: 1, rest: 0, deploy: 0.2, sway: [0.05, 0.16, 0], label: 'Halo height' }, () => {
      b.group({ rot: [p.tilt, 0, 0] }, () => {
        const wedge = (r0: number, r1: number, deg: number): V2[] => {
          const half = (deg / 2) * Math.PI / 180, k = Math.max(2, Math.round(deg / 9)), out: V2[] = [];
          for (let i = 0; i <= k; i++) { const a = -half + (2 * half * i) / k; out.push([Math.sin(a) * r0, Math.cos(a) * r0]); }
          for (let i = k; i >= 0; i--) { const a = (-half + (2 * half * i) / k) * 0.86; out.push([Math.sin(a) * r1, Math.cos(a) * r1]); }
          return out;
        };
        b.joint('haloSpin', { axis: 'z', spin: p.speed, hidden: true }, () => {
          b.radial(n, (i) => {
            const big = i % 2 === 0, arc = (360 / n) * 0.8;
            b.joint(`seg${i}`, { slide: 'y', min: 0, max: 0.8, rest: 0, deploy: big ? 0.26 : 0.1, hidden: true }, () => {
              b.prism(wedge(R, R + (big ? 0.34 : 0.22), arc), big ? 0.2 : 0.14, { mat: big ? 'white' : 'primary', bevel: 0.04, panel: big ? 0 : 1, circuit: big ? 0 : 0.8 });
              b.prism(wedge(R - 0.05, R + 0.05, arc * 0.7), 0.24, { mat: 'gold', bevel: 0.02, panel: 0 });
              if (big && p.rays > 0.05) {
                const L = p.rays;
                b.blade([[R + 0.3, -0.11, 0.11, 0.1], [R + 0.3 + L * 0.3, -0.13, 0.13, 0.1], [R + 0.36 + L, 0, 0.01, 0.01]], { mat: 'gold', panel: 0 });
                b.box([0.04, 0.2, 0.26], { at: [0, R + 0.2, 0], mat: 'glow', bevel: 0, panel: 0 });
              }
            });
          }, { axis: 'z' });
        });
        b.halo({ r: R - 0.16, w: 0.07, color: 'glow', dashes: 0, speed: 0.12 });
        // Homing rays leave the upper rim from the outside in, once the ring has opened.
        [-105, 105, -63, 63, -21, 21].forEach((a, i) => b.group({ rot: [0, 0, a] }, () => b.muzzle({ at: [0, R + 0.3, 0.2], rot: [-34, 0, 0], shot: 'homing', rate: 0.4, delay: 0.9 + i * 0.1, size: 0.6, color: 'glow' })));
        if (p.inner) b.joint('dial', { axis: 'z', spin: -p.speed * 1.8 - 6, hidden: true }, () => {
          const r = R * 0.72;
          b.torus(r, 0.035, { axis: 'z', mat: 'gold', seg: 40, tube: 4, panel: 0 });
          b.radial(12, (i) => b.box([i % 3 ? 0.035 : 0.09, i % 3 ? 0.12 : 0.24, 0.07], { at: [0, r - (i % 3 ? 0.06 : 0.1), 0], mat: i % 3 ? 'steel' : 'white', bevel: 0.01, panel: 0 }), { axis: 'z' });
        });
      });
    });
  },
});
