import { definePart, greeble, range, strip, toggle, windows, PROFILE, type V2, type V3 } from '#engine';
import { Skin, arch, lancet, lerp, pair, rose, saint, smooth, span, spire, track } from './_kit.ts';

const GLASS = ['light', 'glow', 'light', 'heat', 'light', 'energy'] as const;

export const cathedral = definePart({
  id: 'hull.cathedral',
  kind: 'hull',
  name: 'SEVENTH BASILICA',
  blurb: 'Four thousand monks sing to the reactor. It has never dared to stop.',
  tags: ['cathedral'],
  stats: { mass: 470, armor: 260, crew: 4200, power: -40, sensors: 20 },
  params: {
    bays: range('Nave bays', 5, 12, 9),
    nave: range('Nave height', 1.4, 5, 3),
    pitch: range('Roof pitch', 0.6, 3, 1.7),
    spires: range('Spire height', 1.5, 9, 5),
    reach: range('Buttress reach', 0.7, 3.6, 2.2),
    prow: range('Prow length', 4, 12, 8.4, 0.25),
    figure: toggle('Figurehead', true),
  },
  build(b, p) {
    const bay = 1.24, len = p.bays * bay, shift = (4.6 - p.prow) / 2, zf = len / 2 + shift, za = -len / 2 + shift;
    const stern = za - 4.6, bow = zf + p.prow, nw = 1.15, R = p.reach, out = nw + R, deckW = out + 0.42, H = p.nave, dk = 0.4;

    /* ---- lower hull: an inverted pointed vault ---- */
    const lines = track([
      [stern, 1.75, dk + 0.1, -2.0],
      [za - 1, deckW * 0.94, dk, -2.8],
      [za + 1, deckW, dk, -3.1],
      [zf, deckW, dk, -3.1],
      [lerp(zf, bow, 0.45), lerp(deckW, 1.3, 0.55), dk + 0.12, -2.5],
      [bow, 0.09, dk + 0.7, -0.4],
    ]);
    const skin = new Skin([...span(stern, zf, 14), ...span(zf + 0.6, bow, 10)], (z) => {
      const [w, t, lo] = lines(z) as [number, number, number], y = (f: number) => lerp(lo, t, f);
      return [[0, lo], [w * 0.2, y(0.1)], [w * 0.5, y(0.32)], [w * 0.76, y(0.58)], [w * 0.9, y(0.8)], [w * 0.96, t - 0.3], [w, t - 0.2], [w, t], [0, t]];
    });
    const deck = (z: number) => skin.point(z, 7)[1], side = (z: number) => skin.point(z, 7)[0];
    skin.shell(b, { mat: 'primary', panel: 0.5, crease: 26 });
    skin.belt(b, { z: [stern + 0.1, bow - 0.1], s: [5.6, 7.05], t: 0.09, mat: 'white', panel: 0, soft: 0.02 });
    skin.belt(b, { z: [stern + 0.2, bow - 0.6], s: [2.0, 2.12], t: 0.08, mat: 'gold', panel: 0, soft: 0.02 });
    // Ribs run from keel to gunwale, one per bay, with lancets glowing between them.
    const ribs = [...span(za, zf, p.bays + 1), ...span(zf + bay, bow - 1.6, Math.max(2, Math.round((p.prow - 3) / 1.2))), za - 1.5, za - 3];
    for (const z of ribs) skin.belt(b, { z: [z - 0.14, z + 0.14], s: [0.3, 5.7], t: 0.28, mat: 'tertiary', panel: 0, soft: 0.05 });
    const bars = p.bays > 11 ? 0 : 1; // long naves drop the glazing bars to stay in budget
    for (let i = 0; i < p.bays; i++) {
      const z = za + bay * (i + 0.5);
      b.mirror(() => {
        const f = skin.frame(z, 3.55, 0.02);
        b.group(f, () => b.row(2, [0.5, 0, 0], (k) => { lancet(b, 0.2, 0.52, { at: [0, 0.02, 0], glass: GLASS[(i + k) % 6]!, bars }); b.box([0.14, 0.09, 0.05], { at: [0, -0.2, 0], mat: k ? 'light' : 'dark', bias: -1, bevel: 0, panel: 0 }); b.box([0.14, 0.09, 0.05], { at: [0, -0.42, 0], mat: i % 3 ? 'light' : 'dark', bias: -1, bevel: 0, panel: 0 }); }));
      });
    }
    skin.machinery(b, { z: [za - 0.2, zf + 1], s: [0.5, 1.8], unit: 0.4, height: 0.24, density: 0.55, mats: ['frame', 'joint', 'secondary'] });
    skin.ports(b, { z: [zf + 1, bow - 2.6], s: 4.4, n: 14, lit: 0.7 });
    // Rostrum: a gilded ram under the figurehead.
    const ky = (z: number) => lines(z)[2]!;
    b.prism([[bow - 4.4, ky(bow - 4.4) + 0.3], [bow - 3.2, ky(bow - 3.2) - 0.55], [bow - 0.6, ky(bow) - 0.75], [bow + 2.4, ky(bow) + 0.35], [bow + 0.4, ky(bow) + 0.55], [bow - 1.6, ky(bow) + 0.3]], 0.3, { axis: 'x', mat: 'tertiary', bevel: 0.1, panel: 0.6 });
    b.prism([[bow - 3.2, ky(bow - 3.2) - 0.62], [bow - 0.6, ky(bow) - 0.84], [bow + 2.6, ky(bow) + 0.35], [bow - 0.6, ky(bow) - 0.62], [bow - 3.1, ky(bow - 3.2) - 0.4]], 0.2, { axis: 'x', mat: 'gold', bevel: 0.03, panel: 0 });

    /* ---- nave ---- */
    const y1 = dk + H;
    b.box([nw * 2, H + 0.3, len], { at: [0, dk + H / 2 - 0.1, (za + zf) / 2], mat: 'tertiary', bevel: 0.04, panel: 0.9 });
    b.prism([[-nw * 1.18, y1 - 0.06], [nw * 1.18, y1 - 0.06], [0, y1 + p.pitch]], len + 0.1, { axis: 'z', at: [0, 0, (za + zf) / 2], mat: 'secondary', bevel: 0.02, panel: 1.6 });
    b.box([0.1, 0.1, len], { at: [0, y1 + p.pitch, (za + zf) / 2], mat: 'gold', bevel: 0, panel: 0 });
    b.row(p.bays * 2, [0, 0, bay / 2], () => b.cyl(0.05, 0.3, { r2: 0.004, at: [0, y1 + p.pitch + 0.18, (za + zf) / 2], seg: 4, mat: 'gold', panel: 0 }));
    // Aisles: a lower lean-to roof that catches the light under the arches.
    b.mirror(() => {
      const ah = H * 0.34;
      b.prism([[nw - 0.05, dk - 0.05], [nw + R * 0.62, dk - 0.05], [nw + R * 0.62, dk + ah * 0.62], [nw - 0.05, dk + ah]], len - 0.1, { axis: 'z', at: [0, 0, (za + zf) / 2], mat: 'primary', bevel: 0.03, panel: 1 });
      for (let i = 0; i < p.bays; i++) {
        const z = za + bay * (i + 0.5);
        b.group({ at: [nw + 0.01, dk + ah, z], rot: [0, 90, 0] }, () => {
          b.row(2, [0.36, 0, 0], (k) => lancet(b, 0.24, H * 0.4, { at: [0, H * 0.15, 0], glass: GLASS[(i * 2 + k) % 6]!, bars }));
          windows(b, [0.86, 0.14], 4, 1, { at: [0, H * 0.08, 0.03], lit: 0.7 });
          b.cyl(0.13, 0.08, { axis: 'z', at: [0, H * 0.6, 0.02], seg: 8, mat: 'white', panel: 0 });
          b.cyl(0.08, 0.1, { axis: 'z', at: [0, H * 0.6, 0.03], seg: 6, mat: 'glow', bias: -1, panel: 0 });
        });
        windows(b, [0.8, ah * 0.3], 3, 1, { at: [nw + R * 0.62 + 0.01, dk + ah * 0.32, z], rot: [0, 90, 0], lit: 0.8 });
      }
      for (let i = 0; i <= p.bays; i++) {
        const z = za + bay * i, px = out, py = dk + H * 0.74;
        // Pier, pinnacle and two flights of arch.
        b.box([0.4, py - dk + 0.3, 0.42], { at: [px, (py + dk) / 2 - 0.1, z], mat: 'tertiary', bevel: 0.03, taper: [0.72, 0.8], panel: 0 });
        b.box([0.44, 0.09, 0.46], { at: [px, dk + (py - dk) * 0.52, z], mat: 'white', bevel: 0, panel: 0 });
        b.cyl(0.2, 0.9 + p.spires * 0.06, { r2: 0.01, at: [px, py + 0.5, z], seg: 4, mat: 'white', panel: 0 });
        b.box([0.05, 0.16, 0.05], { at: [px, py + 1.0 + p.spires * 0.03, z], mat: 'gold', bevel: 0, panel: 0 });
        const flight = (ya: number, yb: number) => {
          const under: V2[] = span(0, 1, 5).map((t) => { const a = (t * Math.PI) / 2; return [px - (px - nw) * Math.sin(a) * 1.0, ya - 0.24 + (yb - ya) * (1 - Math.cos(a)) * 0.9 - 0.02] as V2; });
          b.prism([[px, ya], ...[...under], [nw - 0.02, yb + 0.05]], 0.17, { axis: 'z', at: [0, 0, z], mat: 'white', bevel: 0, panel: 0 });
        };
        flight(py - 0.02, y1 - 0.12);
        if (H > 1.8) flight(lerp(dk, py, 0.55), lerp(dk, y1, 0.62));
      }
    });

    /* ---- west front: twin towers around a rose ---- */
    const tx = 1.62, th = H + p.pitch * 0.55 + 0.7, tw = 1.24;
    b.box([tx * 2, H + 0.6, 0.6], { at: [0, dk + H / 2 + 0.1, zf + 0.1], mat: 'tertiary', bevel: 0.04, panel: 1 });
    b.prism([[-nw * 1.1, 0], [nw * 1.1, 0], [0, p.pitch * 1.1]], 0.4, { axis: 'z', at: [0, dk + H + 0.35, zf + 0.12], mat: 'tertiary', bevel: 0.03, panel: 1 });
    const rr = Math.min(0.92, H * 0.3);
    rose(b, rr, { at: [0, dk + H * 0.72, zf + 0.44] });
    // Nested portal arches, door left open to the lit nave.
    for (let i = 0; i < 4; i++) b.prism(arch(1.3 - i * 0.24, H * 0.42 - i * 0.07), 0.16, { at: [0, dk, zf + 0.52 - i * 0.05], mat: i === 3 ? 'light' : i % 2 ? 'white' : 'secondary', bias: i === 3 ? -1.2 : 0, bevel: 0, panel: 0 });
    b.box([1.8, 0.14, 1.0], { at: [0, dk + 0.04, zf + 0.9], mat: 'white', bevel: 0, panel: 0 });
    b.mirror(() => {
      b.box([tw, th, tw], { at: [tx, dk + th / 2 - 0.1, zf + 0.12], mat: 'tertiary', bevel: 0.06, panel: 1 });
      for (const f of [0.34, 0.68]) b.box([tw * 1.1, 0.1, tw * 1.1], { at: [tx, dk + th * f, zf + 0.12], mat: 'white', bevel: 0, panel: 0 });
      for (const [f, h] of [[0.4, 0.24], [0.72, 0.22]] as const) {
        lancet(b, 0.34, th * h, { at: [tx, dk + th * f, zf + 0.12 + tw / 2], glass: 'light', bars: 1 });
        lancet(b, 0.34, th * h, { at: [tx + tw / 2, dk + th * f, zf + 0.12], rot: [0, 90, 0], glass: 'light', bars: 1 });
      }
      for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) b.cyl(0.1, 0.7 + p.spires * 0.08, { r2: 0.006, at: [tx + x * tw * 0.44, dk + th + 0.3, zf + 0.12 + z * tw * 0.44], seg: 4, mat: 'white', panel: 0 });
      spire(b, tw * 0.42, p.spires, { at: [tx, dk + th - 0.15, zf + 0.12], shaft: 0.16, light: false, mat: 'tertiary' });
      b.flare({ at: [tx, dk + th + p.spires * 1.06, zf + 0.12], r: 0.35, color: 'light', blink: 0.3 });
    });

    /* ---- transept and crossing tower, which carries the bridge ---- */
    const zc = za + len * 0.3, tr = Math.min(out - 0.1, nw + R * 0.85);
    b.box([tr * 2, H + 0.2, 1.7], { at: [0, dk + H / 2, zc], mat: 'tertiary', bevel: 0.04, panel: 1 });
    b.prism([[-0.98, 0], [0.98, 0], [0, p.pitch * 0.9]], tr * 2, { axis: 'x', at: [0, y1 + 0.02, zc], mat: 'secondary', bevel: 0.02, panel: 1.6 });
    b.mirror(() => { rose(b, Math.min(0.6, H * 0.24), { at: [tr + 0.01, dk + H * 0.72, zc], rot: [0, 90, 0], petals: 8 }); lancet(b, 0.3, H * 0.36, { at: [tr, dk + H * 0.06, zc - 0.38], rot: [0, 90, 0] }); lancet(b, 0.3, H * 0.36, { at: [tr, dk + H * 0.06, zc + 0.38], rot: [0, 90, 0] }); });
    const yb = y1 + p.pitch * 0.92;
    b.loft(PROFILE.oct, [[y1 - 0.3, 2.3, 2.3], [yb + 0.1, 2.1, 2.1]], { at: [0, 0, zc], mat: 'tertiary', panel: 1 });
    b.loft(PROFILE.oct, [[yb + 0.05, 2.5, 2.5], [yb + 0.2, 2.5, 2.5]], { at: [0, 0, zc], mat: 'white', panel: 0 });

    /* ---- apse: rounded end with its own ring of windows ---- */
    b.cyl(nw * 0.99, H + 0.2, { at: [0, dk + H / 2, za], seg: 14, mat: 'tertiary', panel: 1 });
    b.cyl(nw * 1.18, p.pitch * 0.96, { r2: 0.02, at: [0, y1 - 0.04 + p.pitch * 0.48, za], seg: 14, mat: 'secondary', panel: 0 });
    b.radial(5, (i) => lancet(b, 0.34, H * 0.5, { at: [0, dk + H * 0.36, nw * 0.98], glass: GLASS[i]!, bars: 1 }), { start: 108, arc: 144 });
    b.radial(5, () => { b.box([0.2, H * 0.6, 0.7], { at: [0, dk + H * 0.28, nw + 0.4], mat: 'tertiary', bevel: 0.02, panel: 0, shift: [0, -0.3] }); b.cyl(0.12, 0.7, { r2: 0.005, at: [0, dk + H * 0.58 + 0.3, nw + 0.22], seg: 4, mat: 'white', panel: 0 }); }, { start: 90, arc: 180 });
    greeble(b, [2.6, 2.0], { at: [0, deck(za - 3), za - 3.1], rot: [-90, 0, 0], unit: 0.3, height: 0.3, density: 0.7, lights: 0.1 });

    /* ---- foredeck: processional way, balustrade, figurehead ---- */
    strip(b, [0.1, p.prow * 0.5], { at: [0, deck(zf + 3) + 0.02, zf + 1.6 + p.prow * 0.25], rot: [-90, 0, 0], mat: 'light', bias: -1 });
    b.mirror(() => {
      for (const z of span(zf + 1.2, bow - 1.0, 9)) b.cyl(0.05, 0.34, { r2: 0.02, at: [side(z) - 0.08, deck(z) + 0.16, z], seg: 4, mat: 'white', panel: 0 });
      b.group(skin.frame(lerp(zf, bow, 0.3), 5.0, 0.05), () => b.decal('emblem', [1.1, 1.1], { mat: 'gold' }));
      b.group(skin.frame(za - 2.4, 4.6, 0.03), () => b.decal('number', [1.2, 0.9], { mat: 'gold' }));
    });
    if (p.figure) {
      b.loft(PROFILE.oct, [[0, 0.9, 1.1], [0.3, 0.7, 0.9], [0.34, 0.95, 1.15], [0.46, 0.95, 1.15]], { at: [0, deck(bow - 0.4) - 0.3, bow - 0.35], mat: 'gold', panel: 0 });
      saint(b, { at: [0, deck(bow - 0.4) + 0.26, bow - 0.3], scale: 2.7 });
    }
    else b.cyl(0.16, 1.6, { r2: 0.01, axis: 'z', at: [0, deck(bow) - 0.2, bow + 0.6], seg: 6, mat: 'gold', panel: 0 });

    /* ---- hardpoints ---- */
    const gun = { accepts: 'battery', default: 'battery.triple', group: 'batteries', scale: 0.86 } as const;
    const drum = (x: number, z: number, h: number) => { b.cyl(0.8, h + 0.3, { at: [x, deck(z) + h / 2 - 0.15, z], seg: 16, mat: 'tertiary', panel: 0 }); b.cyl(0.9, 0.09, { at: [x, deck(z) + h - 0.03, z], seg: 16, mat: 'white', panel: 0 }); };
    // One gun either side of the processional way, so they fire past the figurehead.
    const zg = Math.min(zf + 3.1, bow - 2.8), xg = Math.max(0.8, Math.min(1.42, side(zg) - 0.8));
    b.mirror(() => drum(xg, zg, 0.45));
    pair(b, 'fore', { ...gun, at: [xg, deck(zg) + 0.45, zg], rot: [0, 4, 0], label: 'Parvis gun', scale: 0.78, room: [2.6, 3, 5] });
    const ax = Math.min(out - 0.2, 1.9);
    b.mirror(() => drum(ax, za - 1.5, 0.2));
    pair(b, 'aft', { ...gun, at: [ax, deck(za - 1.5) + 0.2, za - 1.5], rot: [0, 90, 0], label: 'Chevet battery', scale: 0.74, room: [2.6, 3, 5] });
    b.socket('ventral', { ...gun, at: [0, lines(zf - 1)[2]! + 0.1, zf - 1], rot: [0, 0, 180], label: 'Crypt battery', room: [3.2, 3, 5.4] });
    b.socket('bridge', { at: [0, yb + 0.2, zc], accepts: 'bridge', label: 'Bridge', default: 'bridge.spires', scale: 0.95, room: [4, 9, 4] });
    b.socket('reactor', { at: [0, deck(za - 3), za - 2.9], accepts: 'reactor', label: 'Reactor', default: 'reactor.drum', scale: 0.9, room: [2.6, 4, 2.6] });
    b.socket('mast', { at: [0, y1 + p.pitch - 0.05, zf - 1.6], accepts: 'mast', label: 'Ridge mast', default: null, scale: 0.7, room: [2.6, 7, 2.6] });
    b.socket('engine', { at: [0, lerp(lines(stern)[2]!, dk, 0.52), stern + 0.05], accepts: 'engine', label: 'Main drive', default: 'engine.ring', scale: 0.92, room: [6, 6, 8] });
    b.socket('prow', { at: [0, lerp(lines(bow - 1.4)[2]!, dk, 0.45), bow - 1.2], accepts: 'prow', label: 'Prow weapon', default: null, scale: 0.8, room: [4, 6, 8] });
    b.socket('keel', { at: [0, lines(zc)[2]! + 0.15, zc], accepts: 'keel', label: 'Keel', default: 'keel.city', scale: 0.9, room: [4.4, 9, 7] });
    b.socket('escort', { accepts: 'escort', label: 'Escort wing' });
    const hip = (z: number, s: number, out = -0.05): V3 => { const q = skin.point(z, s); return [q[0] + out, q[1], z]; };
    pair(b, 'sponson', { at: hip(za + len * 0.45, 4.15, 0.2), accepts: 'sponson', label: 'Sponson', default: null, scale: 0.9, room: [5, 6, 8.4] });
    pair(b, 'wing', { at: hip(za - 2.4, 3.6), accepts: 'wing', label: 'Wing', default: 'wing.blades', room: [6, 6, 5] });
    pair(b, 'arm', { at: hip(zf + 1.2, 2.6), accepts: 'arm', label: 'Manipulator' });
    pair(b, 'silo', { at: [Math.max(0.9, deckW * 0.5), deck(zf + 1.2) + 0.02, zf + 1.25], rot: [0, 90, 0], accepts: 'silo', label: 'Missile deck', default: null, group: 'silos', scale: 0.6, room: [2, 1.6, 2.8] });
    [zf + 0.95, Math.min(zf + 4.9, bow - 1.6), za - 3.4].forEach((z, i) => pair(b, `flak${i + 1}`, { at: [side(z) - 0.32, deck(z), z], rot: [0, i === 2 ? 130 : i ? 0 : 40, 0], accepts: 'flak', label: `Flak ${i + 1}`, default: 'flak.twin', group: 'flak' }));
    void smooth;
  },
});
