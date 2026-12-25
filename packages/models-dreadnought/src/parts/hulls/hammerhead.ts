import { definePart, greeble, hatch, hose, lens, range, strip, toggle, vent, windows, PROFILE, type V2, type V3 } from '#engine';
import { Skin, barbette, dashes, lerp, pair, span, track } from './_kit.ts';

/** Side section of the hammer: blunt nose toward +Z, heavy brow, undercut chin. */
const BROW: V2[] = [[0.5, 0.06], [0.42, 0.3], [0.16, 0.46], [-0.24, 0.5], [-0.46, 0.34], [-0.5, 0.02], [-0.42, -0.34], [-0.1, -0.5], [0.26, -0.42], [0.46, -0.16]];

export const hammerhead = definePart({
  id: 'hull.hammerhead',
  kind: 'hull',
  name: 'SLEDGE',
  blurb: 'All forehead. Parks its broadside on the bow and arrives face first.',
  tags: ['naval', 'leviathan'],
  stats: { mass: 380, armor: 340, crew: 1500, power: -15, sensors: 30 },
  params: {
    span: range('Head span', 6, 17, 11.5, 0.25),
    chord: range('Head depth', 2.6, 6, 3.8),
    sweep: range('Head sweep', -3, 4, 1.2),
    horns: range('Horns', 0, 5, 2.2),
    neck: range('Neck length', 2, 14, 7.5, 0.25),
    girth: range('Neck girth', 0.6, 1.7, 1),
    fins: toggle('Dorsal sail', true),
  },
  build(b, p) {
    const body = 9.6, total = body + p.neck + p.chord, stern = -total / 2 - 0.5, root = stern + body, hz = root + p.neck + p.chord * 0.5;
    const S = p.span / 2, C = p.chord, g = p.girth, T = 2.0;

    /* ---- head: a swept wing-like slab, dark core with armour segments bolted over it ---- */
    const at = (f: number, grow = 0): readonly [number, number, number, number, number] => {
      const a = Math.abs(f), thick = lerp(1, 0.62, a ** 1.7), deep = lerp(1, 0.72, a ** 1.4);
      return [f * S, (C + grow) * deep, (T + grow) * thick, hz - p.sweep * a ** 1.5, 0.1 - 0.16 * a];
    };
    const seg = (f0: number, f1: number, grow: number, n = 5) => span(f0, f1, n).map((f) => at(f, grow));
    b.loft(BROW, seg(-0.98, 0.98, -0.16, 19), { axis: 'x', mat: 'dark', crease: 30, panel: 0 });
    b.loft(BROW, [at(-0.16, 0.16), at(-0.13, 0.3), at(0.13, 0.3), at(0.16, 0.16)], { axis: 'x', mat: 'secondary', crease: 25, panel: 0.6 });
    b.mirror(() => {
      b.loft(BROW, [at(0.2, 0), at(0.22, 0.14), ...seg(0.28, 0.5, 0.14, 4), at(0.54, 0.14), at(0.56, 0)], { axis: 'x', mat: 'primary', crease: 32, panel: 0.45 });
      b.loft(BROW, [at(0.6, 0), at(0.62, 0.14), ...seg(0.66, 0.84, 0.14, 4), at(0.88, 0.1)], { axis: 'x', mat: 'primary', crease: 32, panel: 0.45 });
      // Armoured cheek that carries the eye.
      const tip = at(1, 0.34), tz = tip[3], tk = tip[2];
      b.loft(BROW, [at(0.87, 0.1), at(0.89, 0.42), at(1, 0.34), at(1.05, -0.1)], { axis: 'x', mat: 'secondary', crease: 28, panel: 0.6 });
      lens(b, tk * 0.25, { at: [S * 0.965, tip[4] + 0.06, tz + tip[1] * 0.47], flare: true, color: 'glow' });
      b.flare({ at: [S * 1.06, 0, tz], r: 0.4, color: 'hazard', blink: 0.6 });
      strip(b, [tip[1] * 0.4, 0.06], { at: [S * 1.052, tip[4] - 0.05, tz], rot: [0, 90, 0] });
      // Horns: ram blades carried forward of the brow.
      if (p.horns > 0.05) {
        const z0 = at(0.74)[3] + at(0.74)[1] * 0.3, z1 = hz + C * 0.5 + p.horns;
        b.loft(PROFILE.plate, [[z0, 0.72, 0.9, S * 0.74, 0.02], [lerp(z0, z1, 0.45), 0.6, 0.72, S * 0.74, -0.02], [lerp(z0, z1, 0.86), 0.4, 0.44, S * 0.71, -0.12], [z1, 0.08, 0.12, S * 0.68, -0.2]], { axis: 'z', mat: 'primary', panel: 0.6 });
        b.loft(PROFILE.plate, [[lerp(z0, z1, 0.4), 0.7, 0.82, S * 0.74, -0.02], [lerp(z0, z1, 0.5), 0.66, 0.78, S * 0.735, -0.02]], { axis: 'z', mat: 'trim', panel: 0 });
      }
      // Torpedo ports along the leading edge, packed between the armour lips.
      span(0.24, 0.52, 5).forEach((f) => { const a = at(f, 0.14), z = a[3] + a[1] * 0.475; b.box([S * 0.05, 0.26, 0.2], { at: [a[0], a[4] - 0.1 * a[2] + 0.1, z], mat: 'dark', bevel: 0, panel: 0 }); b.box([S * 0.03, 0.1, 0.22], { at: [a[0], a[4] - 0.1 * a[2] + 0.1, z + 0.01], mat: 'heat', bias: -1.6, bevel: 0, panel: 0 }); });
      const w = at(0.72, 0.14);
      windows(b, [S * 0.2, 0.26], 9, 2, { at: [w[0], w[4] + w[2] * 0.2, w[3] + w[1] * 0.45], rot: [-18, Math.atan2(p.sweep * 1.4, S) * 57.3, 0], lit: 0.8 });
      const m = at(0.38, 0.14);
      greeble(b, [S * 0.66, C * 0.16], { at: [S * 0.55, m[4] + 0.46 * T, m[3] - C * 0.33], rot: [-60, 180, 0], unit: 0.28, height: 0.26, density: 0.85, lights: 0.12 });
      greeble(b, [S * 0.6, C * 0.4], { at: [S * 0.5, -0.74, hz - p.sweep * 0.3], rot: [90, 0, 0], unit: 0.34, height: 0.26, density: 0.6 });
      hatch(b, [0.7, 0.5], { at: [S * 0.72, at(0.72, 0.14)[4] + at(0.72, 0.14)[2] * 0.5, at(0.72)[3] - 0.2], rot: [-90, 0, 0], mat: 'secondary' });
    });
    greeble(b, [S * 0.24, C * 0.5], { at: [0, 0.1 + 1.14, hz - C * 0.05], rot: [-88, 0, 0], unit: 0.24, height: 0.2, density: 0.7, lights: 0.12 });
    b.decal('emblem', [1.1, 1.1], { at: [0, 0.76, hz + C * 0.41], rot: [-50, 0, 0] });

    /* ---- neck: exposed spine, coolant mains and ring frames ---- */
    const n0 = root - 0.8, n1 = hz - C * 0.36, mid = (n0 + n1) / 2, len = n1 - n0;
    b.loft(PROFILE.oct, [[n0, 1.7 * g, 1.5 * g, 0, 0.05], [mid, 1.25 * g, 1.1 * g, 0, 0.1], [n1, 1.7 * g, 1.4 * g, 0, 0.1]], { axis: 'z', mat: 'secondary', panel: 0.7 });
    b.loft(PROFILE.plate, [[0.45 * g, 0.9 * g, len, 0, mid], [0.86 * g, 0.62 * g, len * 0.98, 0, mid]], { mat: 'primary', panel: 0.6 });
    const frames = Math.max(2, Math.round(len / 1.5));
    span(n0 + 0.9, n1 - 0.5, frames).forEach((z, i) => {
      b.torus(1.02 * g, 0.1, { axis: 'z', at: [0, 0.06, z], band: [0.26 * g, 0.2], seg: 8, mat: i % 2 ? 'joint' : 'primary', panel: 0 });
      if (i % 2) b.box([0.12, 0.12, 0.12], { at: [0, 1.22 * g, z], mat: 'light', bevel: 0, panel: 0 });
    });
    b.mirror(() => {
      b.cyl(0.24 * g, len, { axis: 'z', at: [0.88 * g, 0.12, mid], seg: 10, mat: 'steel', panel: 0.4 });
      b.cyl(0.15 * g, len, { axis: 'z', at: [0.8 * g, -0.34, mid], seg: 8, mat: 'gold', panel: 0 });
      for (const z of span(n0 + 1.4, n1 - 1.2, Math.max(1, frames - 1))) b.sphere(0.38 * g, { at: [0.45 * g, -0.86 * g, z], squash: [1, 1, 1.3], mat: 'white', seg: 10, rows: 6, panel: 0.6 });
      greeble(b, [len * 0.9, 0.44], { at: [0.62 * g, 0.62 * g, mid], rot: [-40, 90, 0], unit: 0.24, height: 0.2, density: 0.6, lights: 0.1 });
      hose(b, [1.0 * g, 0.3, n1 - 0.4], [S * 0.3, 0.4, hz - C * 0.42], [0.4, 0.3, -0.5], 0.1, 'joint');
      hose(b, [1.0 * g, 0.0, n1 - 0.9], [S * 0.36, 0.0, hz - C * 0.42 - p.sweep * 0.2], [0.6, 0.1, -0.7], 0.08, 'dark');
    });

    /* ---- drive block: broad shoulders tapering aft ---- */
    const lines = track([[stern, 1.8, 2.3, 0.15], [stern + 2.2, 2.35, 2.7, 0.15], [root - 3.4, 3.3, 3.1, 0.1], [root - 1.4, 2.9, 2.6, 0.08], [root, 1.3 * g, 1.7 * g, 0.05]]);
    const skin = new Skin([...span(stern, root, 15)], (z) => {
      const [w, h, y] = lines(z) as [number, number, number], u = (t: number) => y - h / 2 + h * t;
      return [[0, u(0)], [w * 0.55, u(0)], [w * 0.84, u(0.14)], [w, u(0.4)], [w, u(0.56)], [w * 0.86, u(0.8)], [w * 0.62, u(1)], [0, u(1)]];
    });
    const up = (z: number) => skin.point(z, 7)[1], belly = (z: number) => skin.point(z, 0)[1];
    skin.shell(b, { mat: 'secondary', panel: 0.5, crease: 28 });
    skin.belt(b, { z: [stern + 0.3, root - 1.7], s: [4.05, 5.9], t: 0.14, mat: 'primary', panel: 0.45, soft: 0.4 });
    skin.belt(b, { z: [stern + 0.3, root - 1.7], s: [1.2, 2.9], t: 0.12, mat: 'primary', panel: 0.45, soft: 0.4, bias: -0.2 });
    skin.machinery(b, { z: [stern + 0.5, root - 1.9], s: [3.05, 3.95], unit: 0.28, height: 0.2, density: 0.85, lights: 0.16 });
    b.mirror(() => {
      const f = skin.frame(root - 0.85, 3.6, 0.04);
      vent(b, [1.0, 0.7], { ...f, glow: 'heat', slats: 5, mat: 'primary' });
      b.group(skin.frame(stern + 3.4, 5.0, 0.17), () => b.decal('number', [1.6, 1.1]));
      strip(b, [2.6, 0.05], { ...skin.frame(root - 3.6, 4.4, 0.16) });
      b.group(skin.frame(root - 3.8, 5.3, 0.17), () => windows(b, [2.8, 0.2], 16, 1, { lit: 0.7 }));
    });
    greeble(b, [1.7, body * 0.7], { at: [0, belly(stern + 4.5) - 0.02, stern + 4.6], rot: [90, 0, 0], unit: 0.34, height: 0.34, density: 0.65, lights: 0.2 });
    // Belly: lit galleries either side of the works, and landing lights under the neck and head.
    skin.ports(b, { z: [stern + 0.8, root - 2.2], s: 1.5, n: 34, lit: 0.6, lift: 0.14, size: [0.13, 0.09] });
    skin.ports(b, { z: [stern + 0.8, root - 2.2], s: 1.75, n: 34, lit: 0.7, lift: 0.14, size: [0.13, 0.09] });
    b.mirror(() => {
      dashes(b, [stern + 1.6, root - 2.4], 1.12, (z) => belly(z) - 0.04, { step: 0.7 });
      dashes(b, [n0 + 0.6, n1 - 0.6], 0.16, -0.5 * g, { step: 0.6, size: [0.07, 0.24] });
      const lo = (f: number, t: number): V3 => { const a = at(f, 0.14); return [a[0], a[4] - a[2] * lerp(0.5, 0.34, Math.abs(t) * 2), a[3] + a[1] * t]; };
      for (const f of span(0.24, 0.84, 9)) { b.box([0.3, 0.05, 0.09], { at: lo(f, -0.1), mat: 'glow', bias: -0.6, bevel: 0, panel: 0 }); }
      for (const f of span(0.25, 0.83, 13)) for (const t of [0.08, 0.16]) { const on = b.rng() < 0.65, q = lo(f, t); b.box([0.17, 0.07, 0.11], { at: [q[0], q[1] - 0.03, q[2]], mat: on ? 'light' : 'dark', bias: -0.6, bevel: 0, panel: 0 }); }
      b.flare({ at: [S * 0.82, -0.8, hz - p.sweep * 0.7], r: 0.3, color: 'hazard', blink: 0.6 });
    });
    // Citadel step.
    const cz = stern + 4.9, y0 = up(cz) - 0.1;
    b.loft(PROFILE.plate, [[y0 - 0.3, 3.5, 6.2, 0, cz], [y0 + 0.55, 3.0, 5.5, 0, cz - 0.1], [y0 + 0.7, 2.7, 5.2, 0, cz - 0.15]], { mat: 'primary', panel: 0.7 });
    b.mirror(() => windows(b, [4.4, 0.34], 20, 2, { at: [1.64, y0 + 0.2, cz], rot: [-14, 90, 0], lit: 0.6 }));
    greeble(b, [1.1, 3.4], { at: [0, y0 + 0.7, cz - 0.9], rot: [-90, 0, 0], unit: 0.28, height: 0.24, density: 0.65, lights: 0.1 });
    const y1 = y0 + 0.7;
    if (p.fins) {
      b.prism([[stern + 2.7, y1 - 0.1], [stern + 1.1, y1 + 2.7], [stern - 0.3, y1 + 2.9], [stern + 0.2, y1 - 0.4]], 0.34, { axis: 'x', mat: 'primary', bevel: 0.12, panel: 0.6 });
      b.prism([[stern + 2.1, y1], [stern + 1.1, y1 + 1.7], [stern + 0.4, y1 + 1.7], [stern + 0.5, y1 - 0.2]], 0.5, { axis: 'x', mat: 'secondary', bevel: 0.06, panel: 0.8 });
      b.mirror(() => b.decal('emblem', [0.8, 0.8], { at: [0.18, y1 + 2.2, stern + 0.62], rot: [0, 90, 0] }));
      b.flare({ at: [0, y1 + 3.0, stern - 0.1], r: 0.4, color: 'hazard', blink: 0.5 });
    }

    /* ---- hardpoints ---- */
    const gun = { accepts: 'battery', default: 'battery.triple', group: 'batteries' } as const;
    const f3 = at(0.37, 0.14), roof = (f: number): number => { const a = at(f, 0.14); return a[4] + a[2] * 0.49; };
    b.mirror(() => barbette(b, 0.9, 0.12, [f3[0], roof(0.37), f3[3] - C * 0.1], { mat: 'secondary' }));
    pair(b, 'fore', { ...gun, at: [f3[0], roof(0.37) + 0.12, f3[3] - C * 0.1], label: 'Brow battery', scale: 1.05, room: [2.8, 3, 5] });
    const sh = skin.point(root - 3.2, 5)[0] + 0.05, sy = skin.point(root - 3.2, 5)[1];
    b.mirror(() => barbette(b, 0.74, 0.5, [sh, sy, root - 3.2], { mat: 'secondary' }));
    pair(b, 'aft', { ...gun, at: [sh, sy + 0.5, root - 3.2], label: 'Shoulder battery', scale: 0.8, room: [2.5, 3, 5] });
    b.socket('ventral', { ...gun, at: [0, 0.1 - T * 0.57, hz - C * 0.06], rot: [0, 0, 180], label: 'Chin battery', scale: 1.05, room: [3.4, 3, 5.6] });
    b.socket('prow', { at: [0, 0.12, hz + C * 0.5], accepts: 'prow', label: 'Prow weapon', default: 'prow.lance', scale: 0.9, room: [6, 6, 8] });
    b.loft(PROFILE.plate, [[y1 - 0.05, 2.9, 3.6, 0, cz + 0.75], [y1 + 0.4, 2.5, 3.1, 0, cz + 0.7]], { mat: 'secondary', panel: 0.9 });
    b.mirror(() => windows(b, [2.0, 0.16], 14, 1, { at: [1.36, y1 + 0.2, cz + 0.72], rot: [-22, 90, 0], lit: 0.75 }));
    b.socket('bridge', { at: [0, y1 + 0.4, cz + 0.7], accepts: 'bridge', label: 'Bridge', default: 'bridge.bunker', scale: 0.9, room: [4.6, 7, 4] });
    b.socket('reactor', { at: [0, up(root - 1.5) - 0.12, root - 1.35], accepts: 'reactor', label: 'Reactor', default: 'reactor.drum', scale: 0.85, room: [2.7, 4, 2.7] });
    b.socket('mast', { at: [0, y1, cz - 1.75], accepts: 'mast', label: 'Mast', default: 'mast.array', scale: 0.9, room: [2.8, 7, 2.2] });
    b.socket('engine', { at: [0, 0.15, stern + 0.05], accepts: 'engine', label: 'Main drive', default: 'engine.bell', scale: 1.05, room: [5, 5, 8] });
    b.socket('keel', { at: [0, belly(stern + 3), stern + 3.4], accepts: 'keel', label: 'Keel', default: 'keel.ram', room: [4, 7, 8] });
    b.socket('escort', { accepts: 'escort', label: 'Escort wing' });
    const hip = (z: number, s: number, out = -0.06): V3 => { const q = skin.point(z, s); return [q[0] + out, q[1], z]; };
    pair(b, 'sponson', { at: hip(root - 3.9, 3.7, 0.1), accepts: 'sponson', label: 'Sponson', default: 'sponson.gallery', scale: 0.72, room: [4.6, 6, 8.2] });
    pair(b, 'wing', { at: hip(stern + 1.5, 1.75), rot: [0, 0, -10], accepts: 'wing', label: 'Wing', default: 'wing.delta', room: [6, 6, 5] });
    pair(b, 'arm', { at: [S * 0.3, -0.85, hz - 0.4], rot: [0, 0, -28], accepts: 'arm', label: 'Manipulator' });
    pair(b, 'silo', { at: [0.98, y1, cz - 1.85], rot: [0, 180, 0], accepts: 'silo', label: 'Missile deck', default: 'silo.cells', group: 'silos', scale: 0.6, room: [1.5, 1.4, 2.8] });
    ([[0.72, 0.05], [0.93, -0.05]] as const).forEach(([f, dz], i) => pair(b, `flak${i + 1}`, { at: [S * f, i ? at(f, 0.36)[4] + at(f, 0.36)[2] * 0.48 : roof(f), at(f)[3] + dz * C + 0.5], accepts: 'flak', label: `Flak ${i + 1}`, default: 'flak.twin', group: 'flak' }));
    const f3z = stern + 3.1, q3 = skin.point(f3z, 5.5);
    b.mirror(() => b.cyl(0.34, 0.5, { at: [q3[0], q3[1], f3z], seg: 10, mat: 'secondary', panel: 0 }));
    pair(b, 'flak3', { at: [q3[0], q3[1] + 0.25, f3z], rot: [0, 65, 0], accepts: 'flak', label: 'Flak 3', default: 'flak.twin', group: 'flak' });
  },
});
