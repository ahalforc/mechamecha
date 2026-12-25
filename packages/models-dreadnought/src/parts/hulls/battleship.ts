import { definePart, greeble, hatch, range, squircle, strip, toggle, vent, windows, PROFILE, type V2, type V3 } from '#engine';
import { Skin, barbette, dashes, funnel, inline, pair, rail, smooth, span, track } from './_kit.ts';

export const battleship = definePart({
  id: 'hull.battleship',
  kind: 'hull',
  name: 'IRON SOVEREIGN',
  blurb: 'Clipper bow, stepped main guns, and a keel laid before the war was declared.',
  tags: ['naval'],
  stats: { mass: 460, armor: 360, crew: 2900, power: -50, thrust: 90 },
  params: {
    length: range('Length', 21, 34, 28, 0.5),
    beam: range('Beam', 0.7, 1.5, 1),
    sheer: range('Bow sheer', 0, 3.4, 1.6),
    rake: range('Clipper rake', 0.6, 6, 3.4),
    steps: range('Gun step height', 0.2, 1.8, 0.95),
    third: toggle('Third turret, bow and stern', false),
    casemates: range('Casemates', 0, 7, 4),
  },
  build(b, p) {
    const k = p.length / 28, w = p.beam, bow = p.length * 0.53, aft = bow - p.length;
    const stem = bow - p.rake; // where the keel starts climbing toward the deck
    // z, waterline half width, deck half width, deck height
    const lines = track([
      [aft, 1.4 * w, 1.7 * w, 1.25],
      [aft + 3 * k, 2.3 * w, 2.4 * w, 1.15],
      [-4 * k, 3.0 * w, 2.8 * w, 1.05],
      [3 * k, 2.95 * w, 2.78 * w, 1.1],
      [8 * k, 2.0 * w, 2.5 * w, 1.22 + p.sheer * 0.22],
      [stem, 0.8 * w, 1.66 * w, 1.35 + p.sheer * 0.6],
      [bow, 0.03, 0.12, 1.5 + p.sheer],
    ]);
    const keel = (z: number, dk: number) => {
      if (z > stem) return -1.9 + (dk + 1.55) * Math.min(1, ((z - stem) / p.rake)) ** 0.55;
      return -1.9 + 0.85 * (1 - smooth(aft, aft + 5 * k, z));
    };
    const zs = [...span(aft, stem, 16), ...span(0.04, 1, 9).map((t) => stem + p.rake * t ** 1.5)];
    const skin = new Skin(zs, (z) => {
      const [wl, dw, dk] = lines(z) as [number, number, number];
      const lo = keel(z, dk), h = dk - lo, y = (t: number) => lo + h * t;
      return [[0, lo], [wl * 0.45, y(0.03)], [wl * 0.86, y(0.16)], [wl * 1.04, y(0.34)], [wl, y(0.52)], [wl + (dw - wl) * 0.4, y(0.78)], [dw, dk - h * 0.05], [dw * 0.98, dk], [dw * 0.5, dk + 0.05 * w], [0, dk + 0.07 * w]];
    });
    const deck = (z: number) => skin.point(z, 9)[1];

    /* ---- hull: polished side, lead-painted bottom, armour belt ---- */
    skin.shell(b, { mat: 'primary', panel: 0.42, crease: 34 });
    skin.belt(b, { z: [aft + 0.2, bow - p.rake * 0.35], s: [0, 3.5], t: 0.035, mat: 'tertiary', panel: 0.4, bias: -0.7 });
    skin.belt(b, { z: [aft + 0.1, bow - 0.5], s: [3.62, 3.78], t: 0.05, mat: 'trim', panel: 0, soft: 0.02 });
    skin.belt(b, { z: [-9.6 * k, 7.6 * k], s: [4.0, 4.72], t: 0.2, mat: 'primary', panel: 0.6, bias: 0.2, soft: 0.5 });
    skin.belt(b, { z: [aft + 0.6, bow - 0.7], s: [7.1, 9], t: 0.03, mat: 'secondary', panel: 0.35, bias: 0.3 });
    // Machinery gallery cut between the belt and the weather deck.
    skin.belt(b, { z: [-9 * k, 6.6 * k], s: [4.86, 5.5], t: 0.02, mat: 'dark', panel: 0 });
    skin.machinery(b, { z: [-8.8 * k, 6.4 * k], s: [4.86, 5.5], unit: 0.26, height: 0.16, density: 0.8, lights: 0.1 });
    skin.ports(b, { z: [6.9 * k, bow - 2.2], s: 6.0 - 0.3, n: 16, lit: 0.75 });
    skin.ports(b, { z: [aft + 0.8, -9.4 * k], s: 5.5, n: 9, lit: 0.7 });
    // Belly: a works trench down the keel, lit galleries on both chines, docking marks and bilge keels.
    const kz: V2 = [aft + 4.6 * k, stem - 3.8];
    skin.belt(b, { z: kz, s: [0.62, 0.98], t: 0.13, mat: 'secondary', panel: 0.5 });
    b.box([1.5 * w, 0.06, kz[1] - kz[0]], { at: [0, -1.9, (kz[0] + kz[1]) / 2], mat: 'dark', bevel: 0, panel: 0 });
    greeble(b, [1.35 * w, kz[1] - kz[0] - 0.3], { at: [0, -1.92, (kz[0] + kz[1]) / 2], rot: [90, 0, 0], unit: 0.36, height: 0.26, density: 0.7, lights: 0.16 });
    skin.ports(b, { z: [kz[0], kz[1] + 1], s: 1.42, n: 46, lit: 0.62, lift: 0.05, size: [0.15, 0.1] });
    skin.ports(b, { z: [kz[0], kz[1] + 1], s: 1.62, n: 46, lit: 0.72, lift: 0.05, size: [0.15, 0.1] });
    skin.ports(b, { z: [aft + 3 * k, kz[1] + 2], s: 2.72, n: 30, lit: 0.45, lift: 0.05, size: [0.2, 0.08] });
    for (const z of span(kz[0] + 1.2 * k, kz[1] - 0.6, 6)) skin.belt(b, { z: [z - 0.16, z + 0.16], s: [1.02, 3.3], t: 0.12, mat: 'secondary', panel: 0, soft: 0.02 });
    b.mirror(() => {
      dashes(b, [kz[0] + 0.4, kz[1] - 0.4], 0.98 * w, (z) => skin.point(z, 0.8)[1] - 0.16, { step: 0.75 });
      span(kz[0] + 1.6 * k, kz[1] - 1.6 * k, 7).forEach((z, i, all) => { const f = skin.frame(z, 2.2, 0.16), l = all[1]! - all[0]!; b.box([0.06, 0.34, l * 1.02], { at: [f.at[0], f.at[1] - 0.06, z], rot: [0, 0, 40], mat: 'primary', bevel: 0, panel: 0 }); });
      b.group(skin.frame(stem - 1.0, 2.35, 0.06), () => b.decal('number', [1.7, 1.2]));
    });
    // Ram bulb under the forefoot.
    b.loft(squircle(2.2, 12), [[stem - 3.4, 0.5 * w, 0.9, 0, -1.4], [stem - 1.4, 1.1 * w, 1.15, 0, -1.4], [stem + 0.5, 1.0 * w, 1.0, 0, -1.38], [stem + 1.2, 0.5 * w, 0.5, 0, -1.36], [stem + 1.35, 0.1, 0.1, 0, -1.36]], { axis: 'z', mat: 'tertiary', crease: 60, bias: -0.4, panel: 0.4 });
    // Gilded stem post and crest.
    skin.belt(b, { z: [stem + 0.4, bow], s: [0, 0.8], t: 0.07, mat: 'trim', panel: 0 });
    b.prism([[0.13, 0.24], [0.32, 0], [0, -0.55], [-0.32, 0], [-0.13, 0.24]], 0.14, { at: [0, deck(bow) - 0.55, bow - 0.02], rot: [-20, 0, 0], mat: 'gold', bevel: 0.05, panel: 0 });

    /* ---- foredeck and quarterdeck furniture ---- */
    const fz = bow - Math.max(3, p.rake * 0.9);
    b.mirror(() => {
      b.prism([[0, 0.5], [1.25 * w, -0.25], [1.25 * w, -0.4], [0, 0.32]], 0.42, { axis: 'y', at: [0, deck(fz - 1.6) + 0.2, fz - 1.6], mat: 'primary', bevel: 0.02, panel: 0 });
      b.cyl(0.14, 0.24, { at: [0.36 * w, deck(fz) + 0.1, fz], seg: 8, mat: 'steel', panel: 0 });
      b.tube([[0.36 * w, deck(fz) + 0.12, fz], [0.5 * w, deck(fz + 1) + 0.12, fz + 1], [0.62 * w, deck(fz + 1.6) + 0.05, fz + 1.6]], 0.045, { mat: 'joint', seg: 4, panel: 0 });
      const hawse = skin.frame(fz + 0.9, 5.5, 0.03);
      b.group(hawse, () => { b.cyl(0.2, 0.08, { axis: 'z', seg: 10, mat: 'dark', panel: 0 }); b.box([0.12, 0.5, 0.12], { at: [0, -0.18, 0.06], mat: 'steel', bevel: 0.02, panel: 0 }); b.box([0.46, 0.13, 0.12], { at: [0, -0.42, 0.06], mat: 'steel', bevel: 0.03, panel: 0 }); });
      const edge = (z: number): V3 => { const e = skin.point(z, 7); return [e[0] - 0.06, e[1], z]; };
      rail(b, span(7.4 * k, bow - 0.4, 9).map(edge));
      rail(b, span(aft + 0.3, -10 * k, 6).map(edge));
      b.decal('number', [1.3, 1.0], skin.frame(stem - 0.4, 5.35, 0.05));
      b.group(skin.frame(aft + 1.6 * k, 5.0, 0.05), () => b.decal('name', [1.9, 0.48]));
    });

    /* ---- superstructure: a long stepped island with everything stacked on it ---- */
    const y0 = 1.08, sh = 0.7;
    b.loft(PROFILE.plate, [[y0 - 0.2, 4.1 * w, 10.6 * k, 0, -0.9 * k], [y0 + sh * 0.9, 3.75 * w, 10.2 * k, 0, -0.9 * k], [y0 + sh, 3.55 * w, 9.9 * k, 0, -0.9 * k]], { mat: 'primary', panel: 0.8 });
    b.loft(PROFILE.plate, [[y0 + sh - 0.05, 2.7 * w, 7.8 * k, 0, -0.4 * k], [y0 + sh * 2, 2.35 * w, 7.2 * k, 0, -0.4 * k]], { mat: 'secondary', panel: 0.9 });
    const y1 = y0 + sh, y2 = y0 + sh * 2;
    greeble(b, [3.0 * w, 1.5 * k], { at: [0, y1, -5 * k], rot: [-90, 0, 0], unit: 0.28, height: 0.26, density: 0.7, lights: 0.1 });
    greeble(b, [2.0 * w, 1.0 * k], { at: [0, y2, -3.3 * k], rot: [-90, 0, 0], unit: 0.28, height: 0.34, density: 0.7, lights: 0.1 });
    b.mirror(() => {
      windows(b, [7.6 * k, 0.32], 34, 2, { at: [1.97 * w, y0 + sh * 0.5, -0.9 * k], rot: [-6, 90, 0], lit: 0.55 });
      windows(b, [5.4 * k, 0.14], 22, 1, { at: [1.27 * w, y1 + sh * 0.55, -0.4 * k], rot: [-12, 90, 0], lit: 0.7 });
      greeble(b, [8 * k, 0.5], { at: [1.58 * w, y1 + 0.02, -1.4 * k], rot: [-90, 90, 0], unit: 0.3, height: 0.32, density: 0.6 });
      // Boats in davits.
      for (let i = 0; i < 3; i++) b.group({ at: [1.98 * w, y1 + 0.2, (-1.9 - i * 1.15) * k] }, () => {
        b.loft(squircle(2.4, 8), [[-0.42, 0.1, 0.12], [-0.25, 0.26, 0.24], [0.2, 0.28, 0.26], [0.45, 0.05, 0.12]], { axis: 'z', mat: 'white', panel: 0 });
        b.torus(0.3, 0.025, { axis: 'z', arc: 150, start: 10, at: [-0.12, 0, 0.3], seg: 10, tube: 4, mat: 'joint', panel: 0 });
        b.torus(0.3, 0.025, { axis: 'z', arc: 150, start: 10, at: [-0.12, 0, -0.3], seg: 10, tube: 4, mat: 'joint', panel: 0 });
      });
      // Casemate guns in a row of armoured drums.
      span(3.2 * k, -6.6 * k, p.casemates).forEach((z) => {
        const f = skin.frame(z, 5.75);
        b.group({ at: [f.at[0], f.at[1] + 0.1, z] }, () => {
          b.cyl(0.46, 0.5, { at: [-0.06, 0, 0], seg: 12, bevel: 0.06, mat: 'primary', panel: 0 });
          b.box([0.12, 0.2, 0.3], { at: [0.36, 0.02, 0.12], rot: [0, -20, 0], mat: 'dark', bevel: 0, panel: 0 });
          b.cyl(0.055, 1.0, { axis: 'z', at: [0.62, 0.04, 0.46], rot: [0, 34, 0], seg: 6, mat: 'steel', panel: 0 });
        });
      });
      vent(b, [1.5 * k, 0.34], { at: [1.26 * w, y1 + sh * 0.5, -3.2 * k], rot: [-12, 90, 0], slats: 3, glow: 'heat' });
      hatch(b, [0.5, 0.36], { at: [1.99 * w, y0 + sh * 0.42, 3.4 * k], rot: [-6, 90, 0], mat: 'secondary' });
      strip(b, [2.4 * k, 0.045], { ...skin.frame(9.4 * k, 6.0 - 0.6, 0.04) });
    });
    funnel(b, 1.35 * w, 1.8 * k, 2.6, { at: [0, y2 - 0.05, -1.2 * k], mat: 'primary', rake: 0.34, bands: 1 });
    // Aircraft crane and catapult on the quarterdeck.
    b.group({ at: [0, deck(aft + 0.9), aft + 0.9] }, () => {
      b.cyl(0.16, 0.7, { at: [0, 0.35, 0], seg: 8, mat: 'frame', panel: 0 });
      b.joint('crane', { at: [0, 0.7, 0], axis: 'y', min: -150, max: 150, rest: 38, sway: [6, 0.03, 0.2], label: 'Stern crane' }, () => {
        b.tube([[0, 0, 0], [0, 0.85, -1.5]], 0.06, { mat: 'hazard', smooth: false, panel: 0 });
        b.tube([[0, 0.5, 0.2], [0, 0.85, -1.5]], 0.02, { mat: 'joint', smooth: false, seg: 3, panel: 0 });
        b.box([0.24, 0.3, 0.34], { at: [0, 0.12, 0.1], mat: 'frame', bevel: 0.03, panel: 0 });
      });
    });
    b.flare({ at: [0, deck(bow) + 0.25, bow - 0.1], r: 0.4, color: 'glow', blink: 0.5 });
    b.flare({ at: [0, deck(aft) + 0.3, aft], r: 0.4, color: 'hazard', blink: 0.5 });

    /* ---- barbettes: each inboard turret stands one step above the next ---- */
    const s = 1.34 * (0.7 + 0.3 * w), n = p.third ? 3 : 2, gapZ = 3.15 * k;
    const foreZ = (i: number) => (p.third ? 5.2 : 6.0) * k + i * gapZ * (p.third ? 0.86 : 1), aftZ = (i: number) => (p.third ? -7.2 : -7.6) * k - i * gapZ * (p.third ? 0.72 : 0.95);
    const gun = { accepts: 'battery', default: 'battery.triple', group: 'batteries', scale: s, room: [2.8, 2.2, 5] } as const;
    const seat = (z: number, step: number, dir: 1 | -1): V3 => {
      const base = deck(z), h = 0.16 + step * p.steps;
      barbette(b, 0.86 * s, h, [0, base, z]);
      if (step > 0) b.prism([[1.15 * w, dir * 0.5], [0.7 * w, dir * 1.05], [-0.7 * w, dir * 1.05], [-1.15 * w, dir * 0.5], [-1.3 * w, -dir * 1.6], [1.3 * w, -dir * 1.6]], h * 0.6, { axis: 'y', at: [0, base + h * 0.3, z], mat: 'secondary', bevel: 0.05 });
      return [0, base + h, z];
    };
    const fore = Array.from({ length: n }, (_, i) => seat(foreZ(i), n - 1 - i, 1));
    const rear = Array.from({ length: n }, (_, i) => seat(aftZ(i), n - 1 - i, -1));
    inline(b, 'fore', gun, fore[n - 1]!, fore[n - 2]!, ['Turret A, bow', 'Turret B, superfiring']);
    b.group({ rot: [0, 180, 0] }, () => { const turn = (v: V3): V3 => [-v[0], v[1], -v[2]]; inline(b, 'aft', gun, turn(rear[n - 1]!), turn(rear[n - 2]!), ['Turret Y, stern', 'Turret X, superfiring']); if (p.third) b.socket('mid2', { ...gun, at: turn(rear[0]!), label: 'Turret W' }); });
    if (p.third) b.socket('mid1', { ...gun, at: fore[0]!, label: 'Turret C' });
    const sz = 3.1 * k, sy = deck(sz);
    b.mirror(() => barbette(b, 0.52, y1 - sy + 0.1, [2.3 * w, sy, sz], { mat: 'secondary' }));
    pair(b, 'side', { at: [2.3 * w, y1 + 0.1, sz], rot: [0, 34, 0], accepts: ['battery', 'flak'], label: 'Secondary battery', default: 'battery.triple', group: 'secondaries', scale: 0.54, room: [2.4, 2.4, 4] });

    b.socket('bridge', { at: [0, y2, 1.9 * k], accepts: 'bridge', label: 'Bridge', default: 'bridge.pagoda', scale: 1.2, room: [3.5, 7, 3.5] });
    b.socket('reactor', { at: [0, y1, -5.0 * k], accepts: 'reactor', label: 'Reactor', default: 'reactor.drum', scale: 0.86, room: [3.2, 4, 2.4] });
    b.socket('mast', { at: [0, y2, -3.05 * k], accepts: 'mast', label: 'Mast', default: 'mast.array', scale: 0.95, room: [2.8, 7, 1.7] });
    b.socket('engine', { at: [0, 0.1, aft + 0.1], accepts: 'engine', label: 'Main drive', default: 'engine.quad', scale: [0.95 * w, 1.0, 1.05], room: [4.6, 4.4, 8] });
    b.socket('prow', { at: [0, 0.15 + p.sheer * 0.3, stem + p.rake * 0.35], accepts: 'prow', label: 'Prow weapon', default: null, room: [5, 6, 8] });
    b.socket('keel', { at: [0, -1.86, -3 * k], accepts: 'keel', label: 'Keel', default: 'keel.gondola', scale: 1.2, room: [3.6, 6, 7] });
    b.socket('ventral', { at: [0, -1.86, 3.6 * k], rot: [0, 0, 180], accepts: 'battery', label: 'Ventral battery', default: 'battery.triple', group: 'batteries', scale: 0.9, room: [3.2, 3, 5.6] });
    b.socket('escort', { accepts: 'escort', label: 'Escort wing' });
    const hip = (z: number, sv: number): V3 => { const q = skin.point(z, sv); return [q[0] - 0.08, q[1], z]; };
    pair(b, 'sponson', { at: hip(-4.4 * k, 4.2), accepts: 'sponson', label: 'Sponson', room: [5, 6, 9] });
    pair(b, 'wing', { at: hip(-10.5 * k, 3.4), accepts: 'wing', label: 'Wing', default: 'wing.stabilator', room: [6, 6, 4.8] });
    pair(b, 'arm', { at: hip(6.2 * k, 3.2), accepts: 'arm', label: 'Manipulator' });
    pair(b, 'silo', { at: [0.95 * w, y1, 3.85 * k], rot: [0, 90, 0], accepts: 'silo', label: 'Missile deck', default: null, group: 'silos', scale: 0.54, room: [1.7, 1.5, 1.9] });
    const nest: V2[] = [[0.6, 1.72], [-6.6, 2.4], [8.2, 2.0]];
    nest.forEach(([z, x], i) => {
      const y = i ? deck(z * k) : y1;
      pair(b, `flak${i + 1}`, { at: [i ? Math.min(x * w, skin.point(z * k, 7)[0] - 0.32) : x * w, y, z * k], rot: [0, i === 2 ? 0 : 80, 0], accepts: 'flak', label: `Flak ${i + 1}`, default: 'flak.twin', group: 'flak' });
    });
  },
});
