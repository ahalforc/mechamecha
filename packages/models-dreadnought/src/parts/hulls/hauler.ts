import { PROFILE, antenna, definePart, greeble, hatch, hose, range, strip, toggle, vent, windows, type Slot, type V3 } from '#engine';
import { container, pair, truss } from './_kit.ts';

const PAINT: readonly Slot[] = ['primary', 'primary', 'tertiary', 'hazard', 'white', 'secondary', 'primary', 'gold'];

export const hauler = definePart({
  id: 'hull.hauler',
  kind: 'hull',
  name: 'LONG HAUL 900',
  blurb: 'Insured by the container. The crew are listed under fittings.',
  tags: ['industrial'],
  stats: { mass: 300, armor: 110, crew: 90, power: -20 },
  params: {
    bays: range('Container bays', 2, 11, 6),
    cols: range('Columns', 2, 8, 5),
    tiers: range('Tiers', 1, 6, 4),
    belly: range('Belly tiers', 0, 4, 2),
    load: range('Load', 0.35, 1, 0.88),
    tower: range('Bridge tower', 0.4, 5, 2.6),
    gantry: toggle('Gantry crane', true),
  },
  build(b, p) {
    const cw = 0.94, ch = 0.86, cl = 2.05, bay = cl + 0.34, hold = p.bays * bay, tug = 5.0, drive = 5.4, total = tug + hold + drive;
    const bow = total / 2, stern = -bow, h1 = bow - tug, h0 = h1 - hold, W = p.cols * cw, half = W / 2;
    const bedY = 0.72, bellyY = -0.78, topY = bedY + p.tiers * ch + 0.1;

    /* ---- backbone: one long lattice girder with service lines ---- */
    truss(b, h0 - 0.8, h1 + 0.8, [1.7, 1.2], { r: 0.09, bays: p.bays * 2 });
    b.cyl(0.34, hold + 1, { axis: 'z', at: [0, 0.05, (h0 + h1) / 2], seg: 10, mat: 'steel', panel: 0.4 });
    b.mirror(() => { b.cyl(0.13, hold + 1, { axis: 'z', at: [0.5, -0.26, (h0 + h1) / 2], seg: 7, mat: 'gold', panel: 0 }); b.cyl(0.1, hold + 1, { axis: 'z', at: [0.52, 0.32, (h0 + h1) / 2], seg: 7, mat: 'hazard', panel: 0 }); });

    /* ---- cargo ---- */
    for (let i = 0; i < p.bays; i++) {
      const z = h1 - bay * (i + 0.5);
      // Bed and lashing frames.
      b.box([W + 0.24, 0.14, bay * 0.94], { at: [0, bedY - 0.05, z], mat: 'frame', bevel: 0, panel: 0.8 });
      if (p.belly) b.box([W + 0.24, 0.12, bay * 0.94], { at: [0, bellyY + 0.05, z], mat: 'frame', bevel: 0, panel: 0.8 });
      b.mirror(() => {
        const fz = z + bay / 2, lo = p.belly ? bellyY - p.belly * ch * 0.7 : bellyY + 0.1, hi = bedY + p.tiers * ch * 0.86;
        b.box([0.13, hi - lo, 0.2], { at: [half + 0.1, (hi + lo) / 2, fz], mat: 'joint', bevel: 0, panel: 0 });
        b.box([half + 0.16, 0.13, 0.2], { at: [half / 2 + 0.05, hi, fz], mat: 'hazard', bevel: 0, panel: 0 });
        b.tube([[0.8, -0.1, fz], [half + 0.06, bedY - 0.1, fz]], 0.055, { mat: 'joint', smooth: false, seg: 4, panel: 0 });
        b.box([0.06, 0.06, 0.06], { at: [half + 0.2, hi, fz], mat: 'light', bevel: 0, panel: 0 });
      });
      for (let c = 0; c < p.cols; c++) {
        const x = (c - (p.cols - 1) / 2) * cw, edge = c === 0 || c === p.cols - 1;
        const n = Math.max(b.rng() < p.load ? 1 : 0, Math.round(p.tiers * Math.min(1, b.rand(p.load * 0.9, p.load + 0.35))));
        for (let t = 0; t < n; t++) {
          const mat = PAINT[Math.floor(b.rng() * PAINT.length)]!, at: V3 = [x, bedY + 0.06 + ch * (t + 0.5), z];
          const bare = !edge && t < n - 1 && i > 0 && i < p.bays - 1;
          if (b.rng() < 0.14) { b.cyl(ch * 0.44, cl * 0.92, { axis: 'z', at, seg: 10, bevel: 0.14, mat: 'white', panel: 0 }); b.row(2, [0, 0, cl * 0.6], () => b.box([cw * 0.94, ch * 0.92, 0.09], { at, mat: 'joint', bevel: 0, panel: 0 })); } else container(b, cw * 0.93, ch * 0.93, cl, mat, { at, bare });
        }
        const m = p.belly ? Math.max(1, Math.round(p.belly * Math.min(1, b.rand(p.load * 0.8, p.load + 0.4)))) : 0;
        for (let t = 0; t < m; t++) container(b, cw * 0.93, ch * 0.93, cl, PAINT[Math.floor(b.rng() * PAINT.length)]!, { at: [x, bellyY - ch * (t + 0.5), z], bare: !edge && t < m - 1 && i > 0 && i < p.bays - 1 });
      }
    }

    /* ---- gantry that rides the full length of the hold ---- */
    if (p.gantry) {
      const gy = topY + 0.95, gw = half + 0.62;
      b.mirror(() => { b.box([0.2, 0.12, hold], { at: [gw, bedY - 0.02, (h0 + h1) / 2], mat: 'steel', bevel: 0, panel: 0 }); b.row(p.bays * 2, [0, 0, bay / 2], () => b.box([gw - half + 0.3, 0.1, 0.12], { at: [half + 0.25, bedY - 0.12, (h0 + h1) / 2], mat: 'joint', bevel: 0, panel: 0 })); });
      b.joint('gantry', { at: [0, 0, (h0 + h1) / 2], slide: 'z', min: -hold / 2 + 0.6, max: hold / 2 - 0.6, rest: hold * 0.2, sway: [Math.min(1.6, hold * 0.12), 0.018, 0], label: 'Gantry crane' }, () => {
        b.mirror(() => {
          for (const s of [1, -1]) b.box([0.16, gy - bedY, 0.16], { at: [gw, (gy + bedY) / 2, s * 0.62], mat: 'hazard', bevel: 0, panel: 0 });
          for (const y of [0.25, 0.6]) b.tube([[gw, bedY + (gy - bedY) * y, 0.62], [gw, bedY + (gy - bedY) * (y + 0.35), -0.62]], 0.045, { mat: 'hazard', smooth: false, seg: 4, panel: 0 });
          b.box([0.34, 0.3, 1.7], { at: [gw, bedY + 0.14, 0], mat: 'frame', bevel: 0.03, panel: 0 });
          b.flare({ at: [gw, gy + 0.3, 0.7], r: 0.28, color: 'hazard', blink: 1 });
        });
        for (const s of [1, -1]) b.box([gw * 2 + 0.9, 0.26, 0.2], { at: [0, gy, s * 0.62], mat: 'hazard', bevel: 0, panel: 0 });
        b.joint('trolley', { slide: 'x', min: -half + 0.4, max: half - 0.4, rest: half * 0.3, sway: [half * 0.4, 0.04, 0.3], label: 'Trolley' }, () => {
          b.box([0.9, 0.3, 1.5], { at: [0, gy + 0.2, 0], mat: 'secondary', bevel: 0.04, panel: 0 });
          b.box([0.4, 0.34, 0.4], { at: [0.4, gy - 0.3, 0.3], mat: 'white', bevel: 0.04, panel: 0 });
          b.box([0.3, 0.14, 0.05], { at: [0.4, gy - 0.3, 0.51], mat: 'light', bevel: 0, panel: 0 });
          b.joint('hoist', { slide: 'y', min: -0.9, max: 0.1, rest: -0.12, sway: [0.14, 0.07, 0], label: 'Hoist' }, () => {
            for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) b.box([0.03, 1.1, 0.03], { at: [x * 0.3, gy - 0.25, z * 0.6], mat: 'dark', bevel: 0, panel: 0 });
            container(b, cw * 0.93, ch * 0.86, cl * 0.86, 'gold', { at: [0, gy - 0.88, 0] });
          });
        });
      });
    }

    /* ---- tug: blunt pusher bow with a tall bridge tower ---- */
    const tw = Math.max(3.4, Math.min(5.4, W * 0.86));
    b.prism([[h1 + 0.1, -1.7], [bow - 0.7, -1.7], [bow, -1.1], [bow, 0.35], [bow - 1.0, 1.15], [h1 + 0.1, 1.15]], tw, { axis: 'x', mat: 'primary', bevel: 0.22, panel: 0.5 });
    b.prism([[h1 + 0.4, -1.95], [bow - 1.6, -1.95], [bow - 0.9, -1.4], [bow - 0.9, -0.2], [h1 + 0.4, -0.2]], tw + 0.36, { axis: 'x', mat: 'secondary', bevel: 0.12, panel: 0.7 });
    b.row(3, [tw * 0.33, 0, 0], () => { b.box([tw * 0.24, 1.0, 0.34], { at: [0, -0.4, bow + 0.08], mat: 'dark', bevel: 0.08, panel: 0 }); b.row(4, [0, 0.24, 0], () => b.box([tw * 0.25, 0.06, 0.1], { at: [0, -0.4, bow + 0.26], mat: 'joint', bevel: 0, panel: 0 })); });
    b.decal('stripes', [tw * 0.9, 0.3], { at: [0, 0.3, bow + 0.03], mat: 'hazard' });
    b.group({ at: [0, 0.75, bow - 0.5], rot: [-51, 0, 0] }, () => {
      b.box([tw * 0.8, 0.86, 0.06], { mat: 'secondary', bevel: 0.02, panel: 1 });
      windows(b, [tw * 0.7, 0.56], 20, 4, { at: [0, 0.06, 0.04], lit: 0.55 });
      greeble(b, [tw * 0.74, 0.2], { at: [0, -0.32, 0.03], unit: 0.2, height: 0.14, density: 0.8 });
    });
    b.mirror(() => {
      const sx = tw / 2;
      greeble(b, [tug * 0.66, 0.9], { at: [sx + 0.18, -1.0, h1 + tug * 0.4], rot: [0, 90, 0], unit: 0.3, height: 0.24, density: 0.75, lights: 0.12 });
      windows(b, [tug * 0.5, 0.3], 12, 2, { at: [sx + 0.01, 0.52, h1 + tug * 0.42], rot: [0, 90, 0], lit: 0.6 });
      hatch(b, [0.7, 0.8], { at: [sx + 0.01, 0.2, bow - 1.3], rot: [0, 90, 0], mat: 'secondary' });
      b.decal('number', [1.3, 0.9], { at: [sx + 0.03, 0.14, bow - 1.2], rot: [0, 90, 0] });
      strip(b, [1.4, 0.05], { at: [sx + 0.02, -0.08, bow - 1.5], rot: [0, 90, 0], mat: 'hazard' });
    });
    greeble(b, [tw * 0.86, 1.5], { at: [0, 1.15, h1 + 0.95], rot: [-90, 0, 0], unit: 0.3, height: 0.36, density: 0.75, lights: 0.1 });
    const tz = h1 + 2.0, ty = 1.1 + p.tower;
    truss(b, 1.0, ty, [1.9, 1.5], { at: [0, 0, tz], rot: [-90, 0, 0], r: 0.08, bays: Math.max(1, Math.round(p.tower / 1.1)) });
    b.box([0.8, p.tower, 0.7], { at: [0, 1.1 + p.tower / 2, tz], mat: 'secondary', bevel: 0.05, panel: 1.2 });
    const wx = Math.max(2.35, tw * 0.5 + 0.3); // bridge wings carry the lookout guns clear of the bridge
    b.box([tw * 0.98, 0.22, 2.0], { at: [0, ty, tz], mat: 'primary', bevel: 0.05, panel: 0.8 });
    b.box([wx * 2 + 0.7, 0.14, 0.86], { at: [0, ty - 0.02, tz + 0.2], mat: 'secondary', bevel: 0.03, panel: 0.8 });
    b.mirror(() => { b.tube([[0.95, ty - 0.9, tz], [tw * 0.44, ty - 0.1, tz]], 0.06, { mat: 'joint', smooth: false, seg: 4, panel: 0 }); antenna(b, 1.6, 0.025, { at: [tw * 0.44, ty + 0.1, tz - 0.7], tip: true }); b.box([0.36, 0.3, 0.5], { at: [tw * 0.42, ty + 0.24, tz + 0.5], mat: 'white', bevel: 0.03, panel: 0 }); });

    /* ---- drive section: pressure spheres in a cage, then the engine block ---- */
    const ez = stern + 2.1, sz = (ez + h0) / 2 + 0.1;
    b.mirror(() => {
      for (const y of [0.95, -0.95]) {
        b.sphere(1.0, { at: [1.12, y, sz], mat: 'white', seg: 14, rows: 10, panel: 0.5 });
        b.torus(1.02, 0.06, { axis: 'z', at: [1.12, y, sz], seg: 20, tube: 4, mat: 'hazard', panel: 0 });
        b.torus(1.02, 0.05, { axis: 'y', at: [1.12, y, sz], seg: 20, tube: 4, mat: 'joint', panel: 0 });
      }
      b.box([0.16, 4.1, 0.16], { at: [2.3, 0, sz], mat: 'joint', bevel: 0, panel: 0 });
      for (const y of [2.0, 0, -2.0]) b.box([0.16, 0.16, 3.0], { at: [2.24, y, sz], mat: 'joint', bevel: 0, panel: 0 });
      hose(b, [0.4, 0.3, h0 + 0.2], [1.4, 0.4, ez], [0.9, 0.2, 0], 0.1, 'joint');
    });
    b.loft(PROFILE.oct, [[stern, 3.7, 2.9], [stern + 0.8, 4.9, 3.9], [ez - 0.4, 5.0, 4.0], [ez, 4.4, 3.4]], { axis: 'z', mat: 'primary', panel: 0.6 });
    b.loft(PROFILE.oct, [[stern + 0.95, 5.14, 4.12], [stern + 1.3, 5.14, 4.12]], { axis: 'z', mat: 'hazard', bias: -0.3, panel: 0 });
    b.box([3.0, 0.4, 1.6], { at: [0, 2.05, stern + 1.2], mat: 'secondary', bevel: 0.06 });
    greeble(b, [1.5, 0.7], { at: [0, 2.25, stern + 1.5], rot: [-90, 0, 0], unit: 0.26, height: 0.3, density: 0.7, lights: 0.12 });
    // Reactor flat on top of the tank cage.
    b.box([4.7, 0.16, 2.9], { at: [0, 2.12, sz], mat: 'frame', bevel: 0.02, panel: 0.7 });
    b.box([2.7, 0.12, 2.5], { at: [0, 2.24, sz], mat: 'secondary', bevel: 0.03, panel: 0.9 });
    b.mirror(() => b.row(6, [0, 0, 0.44], () => b.box([0.1, 0.05, 0.2], { at: [2.37, 2.14, sz], mat: 'hazard', bevel: 0, panel: 0 })));
    b.mirror(() => vent(b, [1.0, 0.9], { at: [2.51, 0, stern + 1.62], rot: [0, 90, 0], glow: 'heat', slats: 6 }));

    /* ---- hardpoints ---- */
    const gun = { accepts: 'battery', default: 'battery.triple', group: 'batteries', scale: 0.74 } as const;
    const fx = tw / 2 + 0.25, fz = h1 + 1.5;
    b.mirror(() => { b.cyl(0.72, 0.3, { at: [fx, 1.05, fz], seg: 14, mat: 'secondary', panel: 0 }); b.box([0.9, 0.5, 0.9], { at: [fx - 0.35, 0.82, fz], mat: 'secondary', bevel: 0.06, panel: 0 }); b.cyl(0.66, 0.3, { at: [2.15, 1.72, stern + 1.35], seg: 14, mat: 'secondary', panel: 0 }); });
    pair(b, 'fore', { ...gun, at: [fx, 1.2, fz], label: 'Tug battery', room: [2.6, 2.6, 5] });
    pair(b, 'aft', { ...gun, at: [2.15, 1.87, stern + 1.35], rot: [0, 105, 0], label: 'Stern battery', scale: 0.66, room: [2.5, 3, 5] });
    b.socket('ventral', { ...gun, at: [0, -1.93, h1 + 2], rot: [0, 0, 180], label: 'Chin battery', room: [3.2, 3, 5.6] });
    b.socket('bridge', { at: [0, ty + 0.1, tz], accepts: 'bridge', label: 'Bridge', default: 'bridge.tower', scale: 0.85, room: [5, 7, 4] });
    b.socket('mast', { at: [0, 1.15, bow - 1.2], accepts: 'mast', label: 'Mast', default: 'mast.array', scale: 0.7, room: [2.8, 7, 1.7] });
    b.socket('reactor', { at: [0, 2.3, sz], accepts: 'reactor', label: 'Reactor', default: 'reactor.drum', scale: 0.9, room: [2.9, 4, 2.9] });
    b.socket('engine', { at: [0, 0, stern + 0.05], accepts: 'engine', label: 'Main drive', default: 'engine.stacks', scale: 1.1, room: [5, 4.6, 8] });
    b.socket('prow', { at: [0, -0.4, bow + 0.15], accepts: 'prow', label: 'Prow weapon', default: null, room: [5.5, 6, 8] });
    b.socket('keel', { at: [0, -1.95, stern + 1.3], accepts: 'keel', label: 'Keel', default: null, room: [4, 7, 6] });
    b.socket('escort', { accepts: 'escort', label: 'Escort wing' });
    pair(b, 'sponson', { at: [2.45, 0.1, stern + 1.5], accepts: 'sponson', label: 'Sponson', default: 'sponson.tanks', scale: 0.72, room: [5, 5, 7.6] });
    pair(b, 'wing', { at: [2.15, -1.85, sz - 0.5], rot: [0, 0, -14], accepts: 'wing', label: 'Wing', default: null, scale: 0.8, room: [6, 5, 4] });
    pair(b, 'arm', { at: [tw / 2 + 0.1, -1.0, bow - 1.0], accepts: 'arm', label: 'Manipulator' });
    pair(b, 'silo', { at: [1.88, 2.2, sz], rot: [0, 180, 0], accepts: 'silo', label: 'Missile deck', default: null, group: 'silos', scale: 0.55, room: [1.7, 1.5, 3.6] });
    ([[wx, ty + 0.05, tz + 0.2], [tw * 0.42, 1.14, bow - 1.45], [0.5, 2.24, stern + 0.75]] as V3[]).forEach((at, i) => pair(b, `flak${i + 1}`, { at, rot: [0, i === 2 ? 180 : i ? 0 : 30, 0], accepts: 'flak', label: `Flak ${i + 1}`, default: 'flak.twin', group: 'flak' }));
  },
});
