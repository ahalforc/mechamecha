import { antenna, definePart, greeble, hose, range, squircle, strip, vent, windows, PROFILE, type Slot, type V3 } from '#engine';
import { barbette, pair, span, truss } from './_kit.ts';

export const ark = definePart({
  id: 'hull.ark',
  kind: 'hull',
  name: 'SLOW ORBIT',
  blurb: 'Ninety thousand sleepers, one spinning city, and guns for whoever wakes them.',
  tags: ['industrial', 'cathedral'],
  stats: { mass: 520, armor: 160, crew: 6000, power: -90, sensors: 30 },
  params: {
    radius: range('Ring radius', 3.4, 8, 5.4),
    width: range('Ring width', 1, 3.6, 2.1),
    rings: range('Rings', 1, 3, 1),
    spokes: range('Spokes', 2, 8, 4),
    spine: range('Spine length', 0, 10, 4.5, 0.5),
    shield: range('Bow shield', 1.4, 5, 2.9),
    city: range('City height', 0.2, 1.6, 1.05),
  },
  build(b, p) {
    const R = p.radius, W = p.width, pitch = W + 0.7, zone = p.rings * pitch + 1.6;
    const foreL = 7 + p.spine * 0.5, aftL = 8.4 + p.spine * 0.5, total = foreL + zone + aftL;
    const bow = total / 2, stern = -bow, z1 = bow - foreL, z0 = z1 - zone; // rings live between z0 and z1

    /* ---- core tube through the rings ---- */
    b.cyl(0.85, zone + 2, { axis: 'z', at: [0, 0, (z0 + z1) / 2], seg: 16, mat: 'frame', panel: 0.6 });
    b.radial(6, () => b.cyl(0.13, zone + 1.6, { axis: 'z', at: [0, 0.94, (z0 + z1) / 2], seg: 6, mat: 'steel', panel: 0 }), { axis: 'z' });

    /* ---- rings ---- */
    // Big multi-ring arks thin out the small lights and lanes to stay inside the triangle budget.
    const thin = Math.min(1, 1.25 / Math.sqrt(p.rings)) * Math.min(1, 6 / R);
    for (let k = 0; k < p.rings; k++) {
      const z = z1 - 0.8 - pitch * (k + 0.5);
      b.torus(1.12, 0.2, { axis: 'z', at: [0, 0, z + W * 0.3], band: [0.3, 0.3], seg: 20, mat: 'gold', panel: 0 });
      b.torus(1.12, 0.2, { axis: 'z', at: [0, 0, z - W * 0.3], band: [0.3, 0.3], seg: 20, mat: 'gold', panel: 0 });
      b.joint(`ring${k + 1}`, { at: [0, 0, z], axis: 'z', spin: k % 2 ? -5 : 5, label: `Habitat ring ${k + 1}`, min: -180, max: 180 }, () => {
        b.pipe(1.42, 1.0, W * 0.44, { axis: 'z', seg: 16, mat: 'primary', panel: 1 });
        b.torus(1.45, 0.05, { axis: 'z', seg: 24, tube: 4, mat: 'light', bias: -1, panel: 0 });
        // Rim: a deep channel, armoured outside, open to the hub.
        b.torus(R, 0.1, { axis: 'z', band: [0.42, W], seg: 56, mat: 'primary', crease: 20, panel: 0.6 });
        for (const s of [1, -1]) {
          b.torus(R - 0.24, 0.1, { axis: 'z', at: [0, 0, s * W * 0.5], band: [0.74, 0.14], seg: 56, mat: 'secondary', crease: 20, panel: 0.8 });
          b.torus(R + 0.14, 0.05, { axis: 'z', at: [0, 0, s * W * 0.5], seg: 56, tube: 4, mat: 'trim', panel: 0 });
          const n = Math.round(R * 11 * thin);
          b.radial(n, () => { const on = b.rng() < 0.62; b.box([0.12, 0.07, 0.05], { at: [0, R - 0.12, s * (W * 0.5 + 0.06)], mat: on ? 'light' : 'dark', bias: on ? b.rand(-1.2, 0.2) : 0, bevel: 0, panel: 0 }); if (b.rng() < 0.6) b.box([0.1, 0.06, 0.05], { at: [0.05, R - 0.34, s * (W * 0.5 + 0.06)], mat: 'light', bias: -1, bevel: 0, panel: 0 }); }, { axis: 'z' });
        }
        // Outer armour in separate slabs with machinery in the gaps.
        const slabs = Math.max(8, Math.round(R * 2.6));
        b.radial(slabs, (i) => {
          b.torus(R + 0.26, 0.1, { axis: 'z', band: [0.18, W * 0.82], arc: (360 / slabs) * 0.76, start: 90, seg: 60, mat: i % 5 === 2 ? 'tertiary' : 'primary', crease: 20, panel: 0.7 });
          b.group({ rot: [0, 0, -(360 / slabs) * 0.12] }, () => { b.box([0.3, 0.26, W * 0.7], { at: [0, R + 0.26, 0], mat: 'frame', bevel: 0, panel: 0 }); b.cyl(0.08, W * 0.6, { axis: 'z', at: [0, R + 0.42, 0], seg: 6, mat: 'joint', panel: 0 }); });
        }, { axis: 'z' });
        // The city: towers on the inner face, all pointing at the hub.
        const plots = Math.round(R * 7 * thin), mats: Slot[] = ['white', 'tertiary', 'secondary', 'primary', 'joint'];
        b.radial(plots, (i) => {
          for (const lane of [-1, 0, 1]) {
            if (lane === 0 && i % 3) continue;
            const h = p.city * (lane ? b.rand(0.25, 0.85) : b.rand(0.8, 1.5)), w = b.rand(0.16, 0.32) / thin, d = b.rand(0.2, W * 0.22);
            b.box([w, h, d], { at: [0, R - 0.2 - h / 2, lane * W * 0.27 + b.rand(-0.06, 0.06)], mat: mats[Math.floor(b.rng() * 5)]!, bevel: 0, panel: 1.8 });
            if (b.rng() < 0.8) b.box([w * 1.04, 0.05, d * 0.6], { at: [0, R - 0.24 - h * b.rand(0.3, 0.8), lane * W * 0.27], mat: 'light', bias: b.rand(-1.4, 0), bevel: 0, panel: 0 });
          }
        }, { axis: 'z' });
        b.torus(R - 0.215, 0.02, { axis: 'z', band: [0.02, 0.1], seg: 56, mat: 'light', bias: -1.4, panel: 0 });
        // Spokes: lift shafts in lattice sleeves.
        b.radial(p.spokes, (i) => {
          b.cyl(0.2, R - 1.5, { r2: 0.17, at: [0, (R + 1.0) / 2, 0], seg: 8, mat: 'tertiary', panel: 0.8 });
          truss(b, 1.3, R - 0.3, [0.62, 0.62], { rot: [-90, 0, 0], r: 0.03, bays: Math.max(3, Math.round(R * 1.1 * thin * thin)) });
          b.box([0.8, 0.34, 0.9], { at: [0, R - 0.42, 0], mat: 'secondary', bevel: 0.06, panel: 0 });
          b.joint(`lift${k}_${i}`, { at: [0, R * 0.55, 0.24], slide: 'y', min: -R * 0.3, max: R * 0.28, sway: [R * 0.28, 0.05, i / p.spokes], hidden: true }, () => b.box([0.22, 0.24, 0.1], { mat: 'light', bias: -0.6, bevel: 0, panel: 0 }));
        }, { axis: 'z', start: 45 });
        if (k === 0) b.radial(4, (i) => b.socket(`rim${i + 1}`, { at: [0, R + 0.34, 0], accepts: ['flak', 'battery', 'mast'], label: `Ring mount ${i + 1}`, default: 'flak.twin', group: 'flak' }), { axis: 'z' });
        b.radial(3, () => b.flare({ at: [0, R + 0.5, W * 0.5], r: 0.3, color: 'hazard', blink: 0.5 }), { axis: 'z', start: 20 });
      });
    }

    /* ---- forward hull: command drum behind a debris shield ---- */
    const round = squircle(3, 16), fz = z1 + 0.2;
    b.loft(round, [[fz, 1.9, 1.9], [fz + 0.7, 3.0, 2.8], [bow - 3.2, 3.2, 3.0], [bow - 2.4, 2.4, 2.3], [bow - 1.0, 1.7, 1.7]], { axis: 'z', mat: 'primary', crease: 40, panel: 0.45 });
    for (const z of span(fz + 1.0, bow - 3.6, 3 + Math.round(p.spine / 4))) b.loft(round, [[z, 3.24, 3.04], [z + 0.24, 3.24, 3.04]], { axis: 'z', mat: 'secondary', panel: 0 });
    const S = p.shield;
    b.lathe([[0.5, -0.9], [S * 0.72, -0.52], [S * 0.98, -0.72], [S, -0.62], [S * 0.8, -0.22], [S * 0.42, 0.06], [0.44, 0.14]], { axis: 'z', at: [0, 0, bow], seg: 24, mat: 'white', crease: 40, panel: 0.6 });
    b.torus(S * 0.78, 0.06, { axis: 'z', at: [0, 0, bow - 0.16], seg: 28, tube: 4, mat: 'hazard', panel: 0 });
    b.radial(8, () => { b.tube([[0, 0.9, bow - 2.2], [0, S * 0.74, bow - 0.7]], 0.06, { mat: 'joint', smooth: false, seg: 5, panel: 0 }); b.box([0.12, S * 0.3, 0.08], { at: [0, S * 0.7, bow - 0.12], rot: [28, 0, 0], mat: 'joint', bevel: 0, panel: 0 }); }, { axis: 'z', start: 22.5 });
    b.decal('emblem', [S * 0.5, S * 0.5], { at: [0, S * 0.5, bow + 0.03], rot: [-16, 0, 0], mat: 'secondary' });
    const fm = (fz + bow - 2.6) / 2 + 0.3, fl = bow - 3.4 - fz;
    b.mirror(() => {
      windows(b, [fl * 0.86, 0.62], Math.round(fl * 4), 3, { at: [1.61, 0.36, fm], rot: [0, 90, 0], lit: 0.6 });
      greeble(b, [fl * 0.86, 0.8], { at: [1.42, -0.74, fm], rot: [26, 90, 0], unit: 0.3, height: 0.24, density: 0.7, lights: 0.12 });
      strip(b, [fl * 0.6, 0.05], { at: [1.63, -0.16, fm], rot: [0, 90, 0] });
      antenna(b, 2.6, 0.03, { at: [1.3, 0.6, bow - 2.8], rot: [10, 0, -50], tip: true });
      b.cyl(0.78, 0.5, { at: [2.0, 0.62, fz + 1.7], seg: 14, mat: 'secondary', panel: 0 });
      b.box([1.4, 0.5, 1.2], { at: [1.5, 0.5, fz + 1.7], mat: 'secondary', bevel: 0.08, panel: 0 });
    });
    b.loft(PROFILE.plate, [[1.3, 1.9, fl * 0.92, 0, fm], [1.78, 1.6, fl * 0.84, 0, fm]], { mat: 'secondary', panel: 0.8 });

    /* ---- aft: tank farm and drive block ---- */
    const db = stern + 3.8;
    const tz = (db + z0) / 2, tl = z0 - db;
    truss(b, db - 0.2, z0 + 0.4, [2.1, 2.1], { r: 0.06, bays: Math.max(2, Math.round(tl / 1.6)) });
    b.radial(6, (i) => {
      const n = Math.max(1, Math.round(tl / 2.3));
      b.row(n, [0, 0, tl / n], () => {
        b.sphere(0.72, { at: [0, 1.62, tz], squash: [1, 1, Math.min(1.45, (tl / n) * 0.62)], mat: i % 3 ? 'white' : 'tertiary', seg: 12, rows: 8, panel: 0.6 });
        b.torus(0.74, 0.05, { axis: 'z', at: [0, 1.62, tz], seg: 14, tube: 4, mat: 'hazard', panel: 0 });
      });
    }, { axis: 'z', start: 30 });
    b.loft(round, [[stern, 3.2, 2.6], [stern + 0.6, 4.0, 3.2], [db - 0.6, 4.2, 3.4], [db, 3.4, 2.8]], { axis: 'z', mat: 'primary', crease: 40, panel: 0.5 });
    b.loft(PROFILE.plate, [[1.5, 2.5, 3.7, 0, stern + 2], [2.0, 2.2, 3.3, 0, stern + 2]], { mat: 'secondary', panel: 0.8 });
    greeble(b, [0.7, 1.0], { at: [0, 2.0, stern + 1.0], rot: [-90, 0, 0], unit: 0.26, height: 0.3, density: 0.7, lights: 0.1 });
    greeble(b, [2.8, 2.6], { at: [0, -1.6, stern + 2], rot: [90, 0, 0], unit: 0.36, height: 0.3, density: 0.6 });
    b.mirror(() => {
      vent(b, [2.0, 0.7], { at: [2.08, 0.4, stern + 2.1], rot: [0, 90, 0], glow: 'heat', slats: 5 });
      greeble(b, [2.8, 0.6], { at: [2.0, -0.5, stern + 2.1], rot: [6, 90, 0], unit: 0.26, height: 0.22, density: 0.8, lights: 0.15 });
      b.decal('number', [1.3, 1.0], { at: [1.63, 0.0, fz + 1.2], rot: [0, 90, 0] });
      hose(b, [1.0, 1.0, z0 + 0.3], [1.5, 1.3, db], [0.5, 0.4, 0], 0.1, 'joint');
    });

    /* ---- hardpoints: everything that aims stays on the still parts ---- */
    const gun = { accepts: 'battery', default: 'battery.triple', group: 'batteries', scale: 0.82 } as const;
    // Toed out so that shots clear the debris shield.
    pair(b, 'fore', { ...gun, at: [2.0, 0.86, fz + 1.7], rot: [0, 18, 0], label: 'Fore battery', room: [2.6, 3, 5] });
    b.mirror(() => barbette(b, 0.56, 0.62, [1.92, 1.2, db - 0.5], { mat: 'secondary' }));
    pair(b, 'aft', { ...gun, at: [1.92, 1.82, db - 0.5], rot: [0, 90, 0], label: 'Aft battery', scale: 0.68, room: [2.6, 3, 5] });
    b.prism([[fm - 1.1, -1.2], [fm + 1.1, -1.2], [fm + 0.8, -2.1], [fm - 0.86, -1.5]], 1.5, { axis: 'x', mat: 'secondary', bevel: 0.08, panel: 0.8 });
    b.socket('ventral', { ...gun, at: [0, -1.82, fm], rot: [-20, 0, 180], label: 'Ventral battery', room: [3, 2.6, 5] });
    b.socket('bridge', { at: [0, 1.76, fm + fl * 0.2], accepts: 'bridge', label: 'Bridge', default: 'bridge.dome', scale: 0.86, room: [4, 7, 3.6] });
    b.socket('mast', { at: [0, 1.76, fm - fl * 0.36], accepts: 'mast', label: 'Mast', default: 'mast.array', scale: 0.8, room: [2.6, 7, 1.8] });
    b.socket('reactor', { at: [0, 2.0, stern + 2.75], accepts: 'reactor', label: 'Reactor', default: 'reactor.drum', scale: 0.9, room: [3, 4, 2.4] });
    b.socket('engine', { at: [0, 0, stern + 0.05], accepts: 'engine', label: 'Main drive', default: 'engine.cluster', scale: 1.05, room: [5.4, 5.4, 8] });
    b.socket('prow', { at: [0, 0, bow + 0.1], accepts: 'prow', label: 'Prow weapon', default: null, room: [6, 7, 8] });
    b.socket('keel', { at: [0, -1.55, stern + 2.2], accepts: 'keel', label: 'Keel', default: 'keel.spine', scale: 0.8, room: [4.4, 8, 8.6] });
    b.socket('escort', { accepts: 'escort', label: 'Escort wing' });
    pair(b, 'sponson', { at: [2.0, -0.1, stern + 1.75], accepts: 'sponson', label: 'Sponson', default: 'sponson.radiator', scale: 0.8, room: [5, 7, 6.6] });
    pair(b, 'wing', { at: [1.5, -0.2, bow - 4.3], accepts: 'wing', label: 'Wing', default: null, room: [6.4, 6, 4.6] });
    b.mirror(() => b.cyl(0.42, 0.5, { axis: 'x', at: [1.5, -0.2, bow - 4.3], seg: 12, mat: 'secondary', panel: 0 }));
    pair(b, 'arm', { at: [1.1, -1.2, bow - 4.0], accepts: 'arm', label: 'Manipulator' });
    pair(b, 'silo', { at: [0.72, 2.0, stern + 0.95], rot: [0, 180, 0], accepts: 'silo', label: 'Missile deck', default: null, group: 'silos', scale: 0.55, room: [1.7, 1.4, 2.4] });
    const nests: V3[] = [[1.36, 0.98, bow - 4.45], [1.36, 0.98, bow - 3.25], [1.62, 1.36, stern + 0.9]];
    nests.forEach((at, i) => pair(b, `flak${i + 1}`, { at, rot: [0, i === 2 ? 140 : 80, i === 2 ? 0 : -20], accepts: 'flak', label: `Flak ${i + 1}`, default: 'flak.twin', group: 'flak' }));
  },
});
