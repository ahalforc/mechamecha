import { definePart, greeble, range, squircle, type V2, type V3 } from '#engine';
import { clamp, lerp, pair, span } from './_kit.ts';

export const manta = definePart({
  id: 'hull.manta',
  kind: 'hull',
  name: 'VESPER RAY',
  blurb: 'Grown, not built. The crew live in its gills and do not ask what it eats.',
  tags: ['alien'],
  stats: { mass: 320, armor: 220, crew: 700, power: 20, mobility: 30 },
  params: {
    span: range('Wingspan', 8, 20, 15, 0.25),
    sweep: range('Sweep', -2, 7, 3),
    curl: range('Wing curl', -3, 4, 1.4),
    hump: range('Carapace', 1, 4, 2.1),
    tail: range('Tail', 2, 14, 8, 0.25),
    horns: range('Horns', 0, 5, 2.8),
    ribs: range('Ribs', 0, 9, 6),
  },
  build(b, p) {
    const S = p.span / 2, nose = 7.5, back = -5.5;
    // f is the position along the half span. lead(f) and trail(f) are the edges of the plan there.
    const lead = (f: number) => nose - 1.2 * f - (6.6 + p.sweep * 0.55) * f ** 1.55 - 0.9 * Math.sin(Math.min(1, f * 3.2) * Math.PI) * 0.5;
    const trail = (f: number) => back + (2.4 - p.sweep * 0.9) * f - 2.0 * Math.exp(-((f / 0.13) ** 2)) + 1.1 * Math.sin(f * Math.PI) ** 2;
    // Thickness profile across the wing and along the chord.
    const hull = (z: number, f: number): readonly [number, number] => {
      const a = lead(f), c = trail(f), t = clamp((z - c) / Math.max(0.2, a - c)), foil = Math.sqrt(Math.max(0, t * (1 - t))) * 2 * (0.72 + 0.4 * t);
      const across = Math.exp(-((f / 0.24) ** 2)) * p.hump + 0.62 * (1 - f) + 0.1;
      const under = Math.exp(-((f / 0.3) ** 2)) * 0.95 + 0.4 * (1 - f) + 0.06;
      const lift = p.curl * f ** 2.2;
      return [lift + across * foil, lift - under * foil];
    };
    // Lofted along x: every station is one chord section from trailing to leading edge.
    const CH = 11, chord = span(0, 1, CH).map((t) => (1 - Math.cos(t * Math.PI)) / 2);
    const station = (f: number, grow = 0) => {
      const a = lead(f), c = trail(f), z = (t: number) => lerp(c, a, t);
      const upper = chord.map((t) => [z(t), hull(z(t), f)[0] + grow] as V2), lower = chord.slice(1, -1).reverse().map((t) => [z(t), hull(z(t), f)[1]] as V2);
      return { t: f * S, s: [1, 1] as V2, profile: [...upper, ...lower] };
    };
    const fs = [0, 0.03, 0.07, 0.11, 0.16, 0.22, 0.29, 0.37, 0.46, 0.55, 0.64, 0.73, 0.81, 0.88, 0.94, 0.985];
    b.mirror(() => b.loft(station(0).profile, fs.map((f) => station(f)), { axis: 'x', mat: 'primary', crease: 80, panel: 0.28 }));
    const topAt = (x: number, z: number): V3 => [x, hull(z, Math.abs(x) / S)[0], z];
    const lowAt = (x: number, z: number): V3 => [x, hull(z, Math.abs(x) / S)[1], z];

    /* ---- raised ribs and veins fanning from the spine ---- */
    b.mirror(() => {
      for (let i = 0; i < p.ribs; i++) {
        const t = p.ribs === 1 ? 0.5 : i / (p.ribs - 1), z0 = lerp(4.8, -4.6, t), reach = lerp(0.5, 0.93, Math.sin((0.15 + t * 0.7) * Math.PI));
        const pts = span(0.1, reach, 9).map((f) => {
          const a = lead(f) - 0.35, c = trail(f) + 0.35, z = clamp(z0 - (2.6 + p.sweep * 0.7) * f ** 1.4 + (t - 0.5) * f * 1.6, Math.min(a, c), Math.max(a, c));
          const q = topAt(f * S, z);
          return [q[0], q[1] - 0.02, q[2]] as V3;
        });
        b.tube(pts, 0.13 - t * 0.03, { mat: 'secondary', seg: 6, steps: 2, panel: 0 });
        if (i % 2 === 0) b.tube(pts.map(([x, y, z]) => [x, y + 0.02, z - 0.3] as V3), 0.028, { mat: 'glow', bias: -0.8, seg: 4, steps: 2, panel: 0 });
      }
      // Bone rim along the leading edge.
      b.tube(span(0.06, 0.985, 14).map((f) => { const z = lead(f) - 0.05, h = hull(z, f); return [f * S, (h[0] + h[1]) / 2, z] as V3; }), 0.15, { mat: 'white', seg: 6, steps: 2, panel: 0 });
      b.tube(span(0.16, 0.985, 10).map((f) => { const z = trail(f) + 0.05, h = hull(z, f); return [f * S, (h[0] + h[1]) / 2, z] as V3; }), 0.075, { mat: 'trim', seg: 5, steps: 2, panel: 0 });
      // Eye clusters: one great eye and its attendants, set in dark sockets.
      ([[0.17, 0.86, 0.42], [0.25, 0.86, 0.26], [0.32, 0.85, 0.18], [0.385, 0.84, 0.13]] as const).forEach(([f, t, r], i) => {
        const z = lerp(trail(f), lead(f), t), q = topAt(f * S, z);
        b.group({ at: [q[0], q[1] - r * 0.12, q[2] + r * 0.2], rot: [-34, 16, -14] }, () => {
          b.sphere(r * 1.25, { squash: [1.15, 0.9, 0.5], mat: 'secondary', seg: 12, rows: 6, panel: 0 });
          b.sphere(r, { at: [0, 0, r * 0.26], squash: [1, 0.72, 0.55], mat: 'glow', bias: i ? -0.8 : 0, seg: 12, rows: 6, panel: 0 });
          b.box([r * 0.16, r * 1.1, r * 0.1], { at: [0, 0, r * 0.82], mat: 'dark', bevel: 0, panel: 0 });
          if (!i) b.flare({ at: [0, 0, r], r: 0.32, color: 'glow' });
        });
      });
      // Pale ribs across the belly with scutes between them, and two rows of lit cabins on every scute.
      const ribZ = (i: number, f: number) => clamp(4.4 - i * 1.55 - (2.4 + p.sweep * 0.6) * f ** 1.5, trail(f) + 0.3, lead(f) - 0.3), reach = (i: number) => 0.7 - Math.abs(i - 2) * 0.06;
      for (let i = 0; i < 6; i++) b.tube(span(0.02, reach(i), 7).map((f) => { const q = lowAt(f * S, ribZ(i, f)); return [q[0], q[1], q[2]] as V3; }), 0.11, { mat: 'white', seg: 5, steps: 2, panel: 0 });
      for (let i = 0; i < 5; i++) {
        const end = Math.min(reach(i), reach(i + 1)) - 0.04, z = (f: number, t: number) => lerp(ribZ(i, f) - 0.26, Math.min(ribZ(i + 1, f) + 0.26, ribZ(i, f) - 0.32), t);
        const strip = (f: number, d: number) => { const c = [0, 0.33, 0.67, 1].map((t): V2 => { const q = lowAt(f * S, z(f, t)); return [q[2], q[1]]; }); return [...c.map(([u, v]) => [u, v - d] as V2), ...c.reverse().map(([u, v]) => [u, v + 0.08] as V2)]; };
        b.loft(strip(0.05, 0.07), [0.05, 0.12, 0.2, 0.3, 0.4, end - 0.03, end].map((f, k) => ({ t: f * S, s: [1, 1] as V2, profile: strip(f, k === 0 || k === 6 ? 0.02 : 0.07) })), { axis: 'x', mat: i % 2 ? 'secondary' : 'tertiary', crease: 30, panel: 0.4 });
        for (const t of [0.3, 0.7]) for (const f of span(0.1, end - 0.05, 16)) {
          if (b.rng() < 0.24) continue;
          const q = lowAt(f * S, z(f, t));
          b.box([0.17, 0.06, 0.09], { at: [q[0], q[1] - 0.08, q[2]], rot: [0, 22, 0], mat: 'light', bias: b.rand(-1, 0.2), bevel: 0, panel: 0 });
        }
      }
      // Running lights: cold dots that trace the whole wing from below.
      for (const [t, n] of [[0.9, 26], [0.1, 20]] as const) for (const f of span(0.16, 0.95, n)) { const q = lowAt(f * S, lerp(trail(f), lead(f), t)); b.box([0.13, 0.06, 0.13], { at: [q[0], q[1] - 0.01, q[2]], mat: 'glow', bias: -0.6, bevel: 0, panel: 0 }); }
      for (const f of [0.45, 0.82]) { const q = lowAt(f * S, lerp(trail(f), lead(f), 0.86)); b.flare({ at: [q[0], q[1] - 0.12, q[2]], r: 0.3, color: 'hazard', blink: 0.5 }); }
      for (const f of [0.34, 0.5, 0.66]) { const z = lerp(trail(f), lead(f), 0.5), q = lowAt(f * S, z); b.sphere(0.16, { at: q, squash: [1, 0.5, 1.4], mat: 'glow', bias: -0.8, seg: 8, rows: 5, panel: 0 }); }
      const tip = lowAt(S * 0.97, lerp(trail(0.97), lead(0.97), 0.5));
      b.flare({ at: [tip[0] + 0.1, tip[1] + 0.1, tip[2]], r: 0.45, color: 'glow', blink: 0.35 });
      b.blade([[0, -0.36, 0.4, 0.16], [0.9, -0.5, 0.05, 0.1], [1.9, -0.95, -0.85, 0.02]], { at: [S * 0.97, tip[1] + 0.05, tip[2]], rot: [0, -90, -62 + p.curl * 9], mat: 'white' });
    });

    // Siphon under the heart: the one part of it that looks back at you from below.
    b.group({ at: [0, hull(0.1, 0)[1] - 0.02, 0.1] }, () => {
      b.torus(0.56, 0.13, { seg: 20, tube: 6, mat: 'white', panel: 0 });
      b.cyl(0.52, 0.1, { seg: 16, mat: 'dark', panel: 0 });
      b.radial(8, () => b.prism([[-0.15, 0.5], [0.15, 0.5], [0.05, 0.2]], 0.06, { axis: 'y', at: [0, -0.07, 0], mat: 'secondary', bevel: 0.01, panel: 0 }));
      b.sphere(0.21, { at: [0, -0.06, 0], squash: [1, 0.7, 1], mat: 'glow', seg: 12, rows: 6, panel: 0 });
      b.flare({ at: [0, -0.3, 0], r: 0.5, color: 'glow', blink: 0.25 });
    });

    /* ---- cephalic horns: the fork that feeds, and frames a prow weapon ---- */
    if (p.horns > 0.05) b.mirror((s) => b.joint(`horn${s}`, { at: [S * 0.13, 0.1, lead(0.13) - 0.5], axis: 'y', min: -25, max: 30, rest: 0, deploy: 12, sway: [3, 0.09, 0], label: `Horn ${s}` }, () => {
      const h = p.horns;
      b.loft(squircle(2.3, 10), [[-0.6, 0.9, 1.0], [h * 0.3, 0.8, 0.84, 0.18, -0.05], [h * 0.65, 0.56, 0.62, 0.1, -0.22], [h * 0.92, 0.28, 0.36, -0.24, -0.4], [h * 1.08, 0.04, 0.06, -0.5, -0.46]], { axis: 'z', mat: 'primary', crease: 70, panel: 0.3 });
      for (let i = 0; i < 3; i++) b.torus(0.46 - i * 0.07, 0.05, { axis: 'z', at: [0.12, -0.04 - i * 0.05, h * (0.1 + i * 0.22)], seg: 14, tube: 5, mat: 'secondary', panel: 0 });
      b.sphere(0.12, { at: [-0.1, -0.2, h * 0.72], mat: 'glow', bias: -0.6, seg: 8, rows: 5, panel: 0 });
    }));

    /* ---- spine: overlapping carapace plates down the back ---- */
    const plates = 7;
    for (let i = 0; i < plates; i++) {
      const z = lerp(4.6, -3.6, i / (plates - 1)), y = hull(z, 0)[0], k = 1 - Math.abs(i - 2.6) * 0.1;
      b.group({ at: [0, y - 0.1, z], rot: [Math.atan2(hull(z - 0.4, 0)[0] - hull(z + 0.4, 0)[0], 0.8) * 57.3, 0, 0] }, () => {
        if (i !== 2 && i !== 3 && i !== 5) b.prism([[0.85, 0], [0.1, 0.62 * k], [-0.75, 0.14]], 0.26, { axis: 'x', mat: 'white', bevel: 0.08, panel: 0 });
        b.loft(squircle(2.2, 14), [[0, 2.0 * k, 1.5], [0.16, 1.7 * k, 1.28, 0, -0.06], [0.24, 1.1 * k, 0.9, 0, -0.1]], { mat: 'secondary', crease: 60, panel: 0.4 });
      });
    }
    b.mirror(() => {
      for (const z of span(3.6, -3.8, 9)) { const x = 1.0 * (1 - Math.abs(z) * 0.04), q = topAt(x + 0.16, z); b.sphere(0.075, { at: q, mat: 'light', bias: -0.8, seg: 6, rows: 4, panel: 0 }); }
      // Where the shell has worn through, machinery shows.
      const g = topAt(S * 0.2, -2.6);
      greeble(b, [1.3, 1.9], { at: [g[0], g[1] - 0.04, g[2]], rot: [-90, 0, 0], unit: 0.24, height: 0.16, density: 0.7, lights: 0.15 });
    });

    /* ---- tail: jointed whip with fins ---- */
    const links = 4, step = p.tail / links, tz = -6.6;
    const link = (i: number): void => {
      if (i >= links) { b.blade([[0, -0.3, 0.3, 0.12], [0.5, -0.42, 0.42, 0.1], [1.6, -0.02, 0.02, 0.02]], { rot: [-90, 0, 0], mat: 'white' }); b.flare({ at: [0, 0, -1.5], r: 0.5, color: 'glow', blink: 0.4 }); return; }
      const r = 0.36 * (1 - i / (links + 0.6)), r2 = 0.36 * (1 - (i + 1) / (links + 0.6));
      b.joint(`tail${i}`, { at: i ? [0, 0, -step] : [0, 0.95, tz + 0.9], axis: 'x', min: -40, max: 40, rest: i ? -2 : 9, sway: [3.2, 0.11, 0.85 - i * 0.14], label: `Tail ${i + 1}` }, () => {
        b.sphere(r * 1.2, { mat: 'joint', seg: 10, rows: 6, panel: 0 });
        b.loft(squircle(2.4, 10), [[0, r * 2, r * 2], [-step * 0.3, r * 1.9, r * 2.1], [-step, r2 * 2, r2 * 2]], { axis: 'z', mat: 'primary', crease: 60, panel: 0.4 });
        b.torus(r * 1.02, 0.045, { axis: 'z', at: [0, 0, -step * 0.4], seg: 12, tube: 4, mat: 'glow', bias: -1, panel: 0 });
        b.prism([[-step * 0.1, r * 0.8], [-step * 0.7, r + 0.6 * (1 - i / 5)], [-step * 0.8, r * 0.7]], 0.08, { axis: 'x', mat: 'white', bevel: 0.02, panel: 0 });
        link(i + 1);
      });
    };
    link(0);
    // Drive cowl beneath the tail.
    b.loft(squircle(2.6, 16), [[-2.5, 3.2, 0.9, 0, 0.1], [-4.6, 3.7, 1.7, 0, -0.1], [-6.3, 3.3, 1.75, 0, -0.18]], { axis: 'z', mat: 'secondary', crease: 60, panel: 0.4 });
    b.loft(squircle(2.6, 16), [[-5.4, 3.72, 1.92, 0, -0.15], [-5.8, 3.68, 1.92, 0, -0.17]], { axis: 'z', mat: 'white', panel: 0 });

    /* ---- hardpoints ---- */
    const gun = { accepts: 'battery', default: 'battery.triple', group: 'batteries' } as const;
    const on = (f: number, t: number, sink = 0.08): V3 => { const q = topAt(f * S, lerp(trail(f), lead(f), t)); return [q[0], q[1] - sink, q[2]]; };
    const pod = (at: V3, r: number) => b.mirror(() => b.lathe([[r * 1.2, -0.3], [r * 1.12, 0], [r * 0.92, 0.12]], { at, seg: 16, mat: 'white', crease: 50, panel: 0 }));
    const f1 = on(0.4, 0.55), a1 = on(0.36, 0.2);
    pod(f1, 0.76); pod(a1, 0.68);
    pair(b, 'fore', { ...gun, at: [f1[0], f1[1] + 0.1, f1[2]], label: 'Wing battery', scale: 0.88, room: [2.4, 2.4, 5] });
    pair(b, 'aft', { ...gun, at: [a1[0], a1[1] + 0.1, a1[2]], rot: [0, 112, 0], label: 'Trailing battery', scale: 0.76, room: [2.4, 2.4, 5] });
    b.socket('ventral', { ...gun, at: [0, hull(2.2, 0)[1] + 0.05, 2.2], rot: [0, 0, 180], label: 'Belly battery', room: [3.2, 3, 5.6] });
    b.socket('bridge', { at: [0, hull(2.0, 0)[0], 1.9], rot: [4, 0, 0], accepts: 'bridge', label: 'Bridge', default: 'bridge.eye', scale: 1.0, room: [4, 7, 3.4] });
    b.socket('reactor', { at: [0, hull(-1.0, 0)[0] - 0.05, -0.9], accepts: 'reactor', label: 'Reactor', default: 'reactor.drum', scale: 0.85, room: [2.9, 4, 2.7] });
    b.socket('mast', { at: [0, hull(-3.0, 0)[0], -2.95], accepts: 'mast', label: 'Mast', default: null, scale: 0.8, room: [2.8, 6, 2.2] });
    b.socket('engine', { at: [0, -0.18, -6.2], accepts: 'engine', label: 'Main drive', default: 'engine.bio', scale: [0.95, 0.85, 0.95], room: [6, 5, 8] });
    b.socket('prow', { at: [0, 0.0, lead(0) - 0.35], accepts: 'prow', label: 'Prow weapon', default: null, scale: 0.8, room: [4, 5, 7] });
    b.socket('keel', { at: [0, hull(-3.4, 0)[1] - 0.1, -3.5], accepts: 'keel', label: 'Keel', default: null, scale: 0.85, room: [4, 7, 7] });
    b.socket('escort', { accepts: 'escort', label: 'Escort wing' });
    const edge = (f: number, t: number): V3 => { const z = lerp(trail(f), lead(f), t), h = hull(z, f); return [f * S - 0.1, (h[0] + h[1]) / 2, z]; };
    // On the wingtips: anywhere further in and the pod would sit inside the wing.
    pair(b, 'sponson', { at: edge(0.9, 0.42), accepts: 'sponson', label: 'Wingtip pod', default: null, scale: 0.62, room: [4.6, 5, 7] });
    pair(b, 'wing', { at: edge(0.4, 0.05), accepts: 'wing', label: 'Tail wing', default: 'wing.membrane', scale: 0.8, room: [6, 5, 4.6] });
    pair(b, 'arm', { at: [S * 0.16, hull(3.4, 0.16)[1], 3.4], rot: [0, 0, -24], accepts: 'arm', label: 'Manipulator' });
    pair(b, 'silo', { at: on(0.24, 0.42, 0.03), rot: [0, 0, -Math.atan2(hull(0, 0.2)[0] - hull(0, 0.28)[0], S * 0.08) * 57.3], accepts: 'silo', label: 'Spore vents', default: 'silo.cells', group: 'silos', scale: 0.7, room: [1.6, 1.4, 3.6] });
    ([[0.52, 0.8], [0.63, 0.62], [0.76, 0.5]] as const).forEach(([f, t], i) => pair(b, `flak${i + 1}`, { at: on(f, t, -0.04), accepts: 'flak', label: `Flak ${i + 1}`, default: 'flak.twin', group: 'flak' }));
  },
});
