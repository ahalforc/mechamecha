import { definePart, greeble, hatch, range, strip, vent, windows, PROFILE, type PartBuilder, type Slot, type V2, type V3 } from '#engine';
import { Skin, clamp, dashes, lerp, pair, rail, span, track, truss } from './_kit.ts';

/** Deck-parked strike craft, wings folded. Nose toward +Z. */
function craft(b: PartBuilder, at: V3, yaw: number, mat: Slot, folded = true) {
  b.group({ at, rot: [0, yaw, 0], scale: 1.35, panel: 0 }, () => {
    b.prism([[0, 0.42], [0.09, 0.1], [0.1, -0.34], [-0.1, -0.34], [-0.09, 0.1]], 0.13, { axis: 'y', at: [0, 0.1, 0], mat, bevel: 0.03 });
    b.box([0.07, 0.06, 0.16], { at: [0, 0.18, 0.1], mat: 'glass', bevel: 0.01 });
    b.mirror(() => {
      if (folded) b.prism([[-0.3, 0], [0.12, 0], [-0.12, 0.3], [-0.3, 0.3]], 0.03, { axis: 'x', at: [0.13, 0.1, 0], rot: [0, 0, -14], mat, bevel: 0 });
      else b.prism([[0.08, 0.14], [0.46, -0.2], [0.46, -0.3], [0.08, -0.28]], 0.03, { axis: 'y', at: [0, 0.1, 0], mat, bevel: 0 });
    });
    b.box([0.16, 0.08, 0.03], { at: [0, 0.1, -0.35], mat: 'heat', bias: -1.5, bevel: 0 });
  });
}

export const carrier = definePart({
  id: 'hull.carrier',
  kind: 'hull',
  name: 'TARMAC QUEEN',
  blurb: 'Nine hectares of flight deck over a hangar that never shuts its mouth.',
  tags: ['industrial', 'naval'],
  stats: { mass: 440, armor: 190, crew: 5200, power: -70, sensors: 20, thrust: 60 },
  params: {
    length: range('Length', 20, 34, 27, 0.5),
    deck: range('Deck width', 0.75, 1.5, 1),
    angle: range('Runway angle', 0, 18, 10, 0.5),
    hangar: range('Hangar height', 1.2, 4, 2.3),
    jaw: range('Loading ramp', 0, 4, 2.2),
    lifts: range('Deck lifts', 0, 3, 2),
    parked: range('Parked craft', 0, 18, 11),
  },
  build(b, p) {
    const L = p.length, h = L / 2, d = p.deck, top = 1.42, under = 1.02, floor = under - p.hangar, base = floor - 0.8;
    const mouth = h - 6.2, lip = h - 0.9, H = under - base;

    /* ---- lower hull: slab-sided box that necks in toward the drives ---- */
    const lines = track([[-h, 1.9, 2.0], [-h + 3, 2.35, 2.7], [-L * 0.1, 2.5, 3.1], [mouth, 2.5, 3.0], [lip, 2.45, 2.7]]);
    const skin = new Skin([...span(-h, mouth, 12), lip], (z) => {
      const [w, f] = lines(z) as [number, number], lift = 0.5 * clamp((-h + 4 - z) / 4) * H * 0.4;
      const y = (t: number) => lerp(base + lift, under, t);
      return [[0, y(0)], [w * 0.62, y(0)], [w * 0.92, y(0.15)], [w, y(0.38)], [w, y(0.72)], [f, y(1)], [0, y(1)]];
    });
    const hullZ = skin.zs.slice(0, -1), body = new Skin(hullZ, skin.section);
    body.shell(b, { mat: 'primary', panel: 0.5, crease: 25 });
    // Forward third is a channel: floor and walls around an open hangar.
    const ring = skin.section(mouth), iw = 1.92;
    const channel = (z: number): V2[] => {
      const half = skin.section(z).slice(0, -1).map(([x, y]) => [x, Math.min(y, under)] as V2);
      return [...half, [iw, under], [iw, floor], [0, floor]];
    };
    b.mirror(() => {
      b.loft(channel(mouth), [mouth, lerp(mouth, lip, 0.5), lip].map((t) => ({ t, s: [1, 1] as V2, profile: channel(t) })), { axis: 'z', mat: 'primary', panel: 0.5, crease: 25 });
      // Interior: ribs, wall lights and stacked bays.
      b.row(5, [0, 0, 1.05], (i) => {
        b.box([0.14, p.hangar, 0.16], { at: [iw - 0.05, floor + p.hangar / 2, (mouth + lip) / 2], mat: i % 2 ? 'hazard' : 'joint', bevel: 0, panel: 0 });
        b.box([0.05, 0.07, 0.5], { at: [iw - 0.06, floor + p.hangar * 0.72, (mouth + lip) / 2 + 0.5], mat: 'light', bevel: 0, panel: 0 });
      });
      greeble(b, [4.6, p.hangar * 0.45], { at: [iw, floor + p.hangar * 0.34, (mouth + lip) / 2], rot: [0, -90, 0], unit: 0.34, height: 0.24, density: 0.6, lights: 0.2 });
      b.box([0.09, 0.03, 6.2 + p.jaw * 0.7], { at: [0.85, floor + 0.02, mouth + 3 + p.jaw * 0.35], mat: 'glow', bevel: 0, panel: 0 });
      // Mouth frame in hazard paint, and the clamshell doors.
      b.box([0.42, p.hangar + 0.5, 0.34], { at: [iw + 0.22, floor + p.hangar / 2, lip + 0.05], mat: 'secondary', bevel: 0.06, panel: 0 });
      b.box([0.12, p.hangar * 0.9, 0.06], { at: [iw + 0.18, floor + p.hangar / 2, lip + 0.24], mat: 'hazard', bevel: 0, panel: 0 });
    });
    b.mirror((s) => b.joint(`gate${s}`, { at: [2.42, floor + p.hangar / 2, lip + 0.12], axis: 'y', min: -8, max: 118, rest: 62, deploy: 104, label: `Bow door ${s}` }, () => {
      b.prism([[0.1, -p.hangar * 0.56], [0.1, p.hangar * 0.52], [-1.5, p.hangar * 0.52], [-2.3, p.hangar * 0.34], [-2.3, -p.hangar * 0.36], [-1.6, -p.hangar * 0.56]], 0.3, { at: [0, 0, 0.18], mat: 'primary', bevel: 0.07, panel: 0.8 });
      b.row(4, [0, p.hangar * 0.24, 0], () => b.box([1.7, 0.07, 0.12], { at: [-1.0, 0, 0.0], mat: 'joint', bevel: 0, panel: 0 }));
      b.decal('stripes', [1.5, 0.34], { at: [-1.0, -p.hangar * 0.36, 0.34], mat: 'hazard' });
    }));
    b.box([iw * 2, p.hangar, 0.1], { at: [0, floor + p.hangar / 2, mouth + 0.02], mat: 'dark', bevel: 0, panel: 0 });
    windows(b, [3.3, p.hangar * 0.7], 9, 4, { at: [0, floor + p.hangar * 0.52, mouth + 0.1], lit: 0.6 });
    b.prism([[mouth, floor - 0.02], [lip + p.jaw, floor - 0.22], [lip + p.jaw + 0.25, floor - 0.42], [lip + p.jaw * 0.35, base], [mouth, base]], 3.0, { axis: 'x', mat: 'secondary', bevel: 0.08, panel: 0.6 });
    b.row(4, [0.7, 0, 0], () => b.box([0.3, 0.05, 0.06], { at: [0, floor - 0.2, lip + p.jaw + 0.02], mat: 'hazard', bevel: 0, panel: 0 }));
    craft(b, [-0.75, floor + 0.04, lip - 1.3], 0, 'white', false);
    craft(b, [0.75, floor + 0.04, lip - 2.7], 0, 'tertiary', false);
    if (p.jaw > 1) craft(b, [0.1, floor - 0.08, lip + p.jaw * 0.35], 0, 'white', false);

    /* ---- sides: smooth plating with a sunken service gallery under the overhang ---- */
    body.belt(b, { z: [-h + 0.4, mouth], s: [2.1, 3.1], t: 0.1, mat: 'secondary', panel: 0.6 });
    body.machinery(b, { z: [-h + 1, mouth + 0.2], s: [4.0, 4.7], unit: 0.32, height: 0.3, density: 0.75, lights: 0.14, n: 7 });
    body.ports(b, { z: [-h + 2.2, mouth - 0.5], s: 3.35, n: 30, lit: 0.6 });
    body.ports(b, { z: [-h + 2.2, mouth - 0.5], s: 3.62, n: 30, lit: 0.45 });
    b.mirror(() => {
      b.group(skin.frame(mouth + 2.2, 3.5, 0.02), () => b.decal('number', [2.4, 1.7]));
      vent(b, [1.8, 0.7], { ...skin.frame(-h + 2.6, 3.4, 0.03), glow: 'heat', slats: 5 });
    });
    // Belly: lit dock streets either side of a works trench, and ready fighters hung nose down the ship.
    greeble(b, [1.3, L * 0.5], { at: [0, base, -L * 0.12], rot: [90, 0, 0], unit: 0.36, height: 0.3, density: 0.7, lights: 0.16 });
    for (const s of [1.3, 1.62]) body.ports(b, { z: [-h + 3.4, mouth + 0.4], s, n: 44, lit: 0.62, lift: 0.03, size: [0.15, 0.1] });
    const rack = span(-h * 0.52, mouth - 0.9, 5);
    b.mirror(() => {
      b.box([0.16, 0.12, L * 0.56], { at: [0.76, base - 0.03, -L * 0.1], mat: 'secondary', bevel: 0.02, panel: 0.8 });
      dashes(b, [-h + 3.6, mouth + 4.6], 0.94, (z) => (z > mouth ? base : skin.point(z, 0.5)[1]) - 0.03, { step: 0.7 });
      for (const z of rack) {
        b.box([0.7, 0.05, 1.3], { at: [1.28, base - 0.02, z], mat: 'dark', bevel: 0, panel: 0 });
        b.box([0.1, 0.2, 0.7], { at: [1.28, base - 0.1, z], mat: 'hazard', bevel: 0, panel: 0 });
        b.group({ rot: [0, 0, 180] }, () => craft(b, [-1.28, -base + 0.16, z], 0, 'white', false));
      }
      b.flare({ at: [1.5, base - 0.1, mouth + 5.0], r: 0.32, color: 'hazard', blink: 0.8 });
    });

    /* ---- flight deck ---- */
    const tan = Math.tan((p.angle * Math.PI) / 180), rz = L * 0.17, rx0 = -0.7 * d, run = rz + h;
    const rx = (z: number) => rx0 + (z + h) * tan; // runway centre line
    const half = 1.45 * d, port = Math.max(3.3 * d, rx(rz) + half * 0.95), stbd = -3.6 * d;
    const plan: V2[] = [[-2.5 * d, h], [2.4 * d, h], [2.9 * d, h - 2.6], [2.95 * d, rz + 1.6], [port, rz - 0.6], [port, rz - 3.2], [Math.max(2.8 * d, rx(-h * 0.6) + half + 0.4), -h * 0.7], [2.5 * d, -h - 0.5], [-2.6 * d, -h - 0.5], [-2.9 * d, -h * 0.72], [stbd, -h * 0.42], [stbd, L * 0.16], [-2.9 * d, L * 0.24]];
    b.prism(plan, top - under, { axis: 'y', at: [0, (top + under) / 2, 0], mat: 'secondary', bevel: 0.08, panel: 0.4 });
    b.prism(plan.map(([x, z]) => [x * 0.965, z * 0.985] as V2), 0.06, { axis: 'y', at: [0, top + 0.01, 0], mat: 'frame', bevel: 0.01, panel: 0.35, bias: 0.4 });
    // Edge walkway and its bracing.
    b.mirror(() => span(-h + 1.5, h - 2, 12).forEach((z) => b.tube([[2.42, 0.1, z], [3.0 * d, under + 0.02, z]], 0.05, { mat: 'joint', smooth: false, seg: 4, panel: 0 })));
    const edge = (i: number, j: number) => { const a = plan[i]!, c = plan[j]!, n = 5; rail(b, span(0, 1, n).map((t): V3 => [lerp(a[0], c[0], t) * 1.02, top - 0.2, lerp(a[1], c[1], t)]), 0.12); };
    edge(3, 4); edge(4, 5); edge(5, 6); edge(6, 7); edge(9, 10); edge(11, 12);

    const y = top + 0.055;
    b.group({ at: [rx0, 0, -h], rot: [0, p.angle, 0] }, () => {
      const len = run / Math.cos((p.angle * Math.PI) / 180);
      b.box([half * 1.86, 0.05, len], { at: [0, y - 0.02, len / 2 - 0.2], mat: 'joint', bevel: 0, panel: 0.35, bias: -1.1 });
      const n = Math.round(len / 1.15);
      b.row(n, [0, 0, len / n], () => b.box([0.09, 0.03, 0.55], { at: [0, y + 0.015, len / 2], mat: 'light', bevel: 0, panel: 0 }));
      b.mirror(() => { b.box([0.06, 0.03, len - 0.6], { at: [half * 0.86, y + 0.012, len / 2], mat: 'white', bevel: 0, panel: 0 }); b.row(n, [0, 0, len / n], () => b.box([0.07, 0.05, 0.07], { at: [half * 0.96, y + 0.02, len / 2], mat: 'glow', bevel: 0, panel: 0 })); });
      b.row(6, [half * 0.27, 0, 0], () => b.box([0.16, 0.03, 0.9], { at: [0, y + 0.015, 0.75], mat: 'white', bevel: 0, panel: 0 }));
      for (let i = 0; i < 4; i++) b.box([half * 1.5, 0.03, 0.04], { at: [0, y + 0.02, 2.2 + i * 0.6], mat: 'joint', bevel: 0, panel: 0 });
      b.flare({ at: [0, y + 0.1, 0], r: 0.35, color: 'glow', blink: 1 });
    });
    // Bow catapults with raised blast shields.
    b.mirror(() => {
      b.box([0.1, 0.03, 6.4], { at: [1.1 * d, y + 0.01, h - 3.7], mat: 'joint', bevel: 0, panel: 0 });
      b.row(8, [0, 0, 0.8], () => b.box([0.05, 0.035, 0.12], { at: [1.36 * d, y + 0.012, h - 3.7], mat: 'light', bevel: 0, panel: 0 }));
      b.box([1.1 * d, 0.06, 0.62], { at: [1.1 * d, y + 0.2, h - 7.1], rot: [48, 0, 0], mat: 'hazard', bevel: 0.01, panel: 0 });
    });
    b.decal('number', [2.0 * d, 2.0], { at: [0, y + 0.03, h - 1.7], rot: [-90, 0, 0] });

    /* ---- lifts, parked wing, island ---- */
    const lz = -h * 0.52, liftAt: V3[] = [[-3.4 * d, 0, L * 0.2], [-3.4 * d, 0, -L * 0.27], [rx(lz) + half + 1.15 * d, 0, lz]];
    for (let i = 0; i < p.lifts; i++) b.joint(`lift${i + 1}`, { at: liftAt[i]!, slide: 'y', min: -2.6, max: 0, deploy: -1.3, sway: [0.5, 0.02, i * 0.4], label: `Deck lift ${i + 1}` }, () => {
      b.box([2.0 * d, 0.22, 2.3], { at: [0, top - 0.02, 0], mat: 'joint', bevel: 0.04, panel: 1 });
      b.box([1.8 * d, 0.03, 0.08], { at: [0, top + 0.11, 1.0], mat: 'hazard', bevel: 0, panel: 0 });
      b.box([1.8 * d, 0.03, 0.08], { at: [0, top + 0.11, -1.0], mat: 'hazard', bevel: 0, panel: 0 });
      craft(b, [0, top + 0.1, 0], i < 2 ? 90 : -90, 'white');
    });
    for (let i = 0; i < p.parked; i++) {
      const row = i % 2, z = -h * 0.84 + Math.floor(i / 2) * 1.2;
      const x = i < 10 ? -2.5 * d + row * 1.05 : lerp(1.9, 2.5, row) * d;
      craft(b, [x, y, i < 10 ? z : L * 0.23 + Math.floor((i - 10) / 2) * 0.95], i < 10 ? 38 : -30, i % 5 === 2 ? 'tertiary' : 'white');
    }
    const ix = -3.0 * d;
    b.loft(PROFILE.plate, [[under, 1.9, 6.6, ix, 0.6], [top + 0.75, 1.75, 6.2, ix, 0.6], [top + 0.9, 1.6, 5.9, ix, 0.6]], { mat: 'primary', panel: 0.9 });
    b.loft(PROFILE.plate, [[top + 0.85, 1.3, 2.2, ix, -1.4], [top + 1.5, 1.1, 1.8, ix, -1.45]], { mat: 'secondary', panel: 1 });
    windows(b, [5.0, 0.4], 22, 2, { at: [ix + 0.92, top + 0.45, 0.6], rot: [-5, 90, 0], lit: 0.6 });
    windows(b, [5.0, 0.4], 22, 2, { at: [ix - 0.92, top + 0.45, 0.6], rot: [-5, -90, 0], lit: 0.6 });
    greeble(b, [1.2, 1.4], { at: [ix, top + 0.9, 0.2], rot: [-90, 0, 0], unit: 0.24, height: 0.24, density: 0.6 });
    strip(b, [1.0, 0.06], { at: [ix, top + 0.5, 3.76], rot: [-5, 0, 0] });
    truss(b, 0, 2.4, [0.4, 0.4], { at: [ix, top + 0.95, -2.9], rot: [-90, 0, 0], r: 0.035 });
    b.flare({ at: [ix, top + 3.4, -2.9], r: 0.4, color: 'hazard', blink: 0.7 });

    /* ---- stern gallery and gun tubs hung off the deck edge ---- */
    b.box([3.6, 0.7, 0.3], { at: [0, 0.55, -h - 0.05], mat: 'dark', bevel: 0, panel: 0 });
    windows(b, [3.4, 0.5], 14, 2, { at: [0, 0.55, -h - 0.22], rot: [0, 180, 0], lit: 0.6 });
    const tub = (x: number, z: number) => b.mirror(() => {
      b.cyl(1.0, 0.34, { at: [x, 0.78, z], seg: 14, r2: 1.08, mat: 'primary', panel: 0.8 });
      b.cyl(0.3, 0.9, { r2: 0.95, at: [x, 0.18, z], seg: 12, mat: 'frame', panel: 0 });
      b.box([1.6, 0.26, 1.0], { at: [x - 0.9, 0.76, z], mat: 'secondary', bevel: 0.04, panel: 0 });
    });
    const fx = 3.65 * d, fz = h - 4.2, ax = 3.55 * d + 0.25, az = -h + 1.6;
    tub(fx, fz); tub(ax, az);

    pair(b, 'fore', { at: [fx, 0.95, fz], accepts: 'battery', label: 'Fore tub', default: 'battery.triple', group: 'batteries', scale: 0.78, room: [2.8, 3, 5] });
    pair(b, 'aft', { at: [ax, 0.95, az], rot: [0, 60, 0], accepts: 'battery', label: 'Aft tub', default: 'battery.triple', group: 'batteries', scale: 0.78, room: [2.8, 3, 5] });
    b.socket('ventral', { at: [0, base, mouth - 0.4], rot: [0, 0, 180], accepts: 'battery', label: 'Ventral battery', default: 'battery.triple', group: 'batteries', room: [3.2, 3, 5.6] });
    b.socket('bridge', { at: [ix, top + 0.88, 2.1], accepts: 'bridge', label: 'Island bridge', default: 'bridge.pagoda', scale: 0.92, room: [3.6, 7, 3.4] });
    b.socket('mast', { at: [ix, top + 1.48, -1.45], accepts: 'mast', label: 'Mast', default: 'mast.array', scale: 0.9, room: [2.8, 7, 2] });
    b.socket('reactor', { at: [ix + 0.1, top, -L * 0.17 - 0.6], accepts: 'reactor', label: 'Reactor', default: 'reactor.drum', scale: 0.85, room: [2.9, 4, 2.9] });
    b.socket('engine', { at: [0, lerp(base, under, 0.46), -h + 0.05], accepts: 'engine', label: 'Main drive', default: 'engine.quad', scale: [1.05, Math.min(1.35, Math.max(0.8, H / 2.9)), 1.1], room: [5, 4.4, 8] });
    b.socket('prow', { at: [0, base + 0.25, lip - 0.6], accepts: 'prow', label: 'Prow weapon', room: [4.4, 5, 8] });
    b.socket('keel', { at: [0, base, -L * 0.2], accepts: 'keel', label: 'Keel', default: 'keel.fin', room: [3.4, 7, 6] });
    b.socket('escort', { accepts: 'escort', label: 'Escort wing' });
    const wall = ring[3]![0];
    pair(b, 'sponson', { at: [wall - 0.05, lerp(base, under, 0.3), -L * 0.07], accepts: 'sponson', label: 'Sponson', scale: 0.9, room: [5, 5, 8.4] });
    pair(b, 'wing', { at: [2.3, lerp(base, under, 0.2), -h * 0.68], accepts: 'wing', label: 'Wing', default: 'wing.stabilator', room: [6, 5, 5] });
    pair(b, 'arm', { at: [wall - 0.1, lerp(base, under, 0.24), L * 0.12], accepts: 'arm', label: 'Manipulator' });
    pair(b, 'silo', { at: [2.35 * d, top + 0.02, h - 4.8], accepts: 'silo', label: 'Missile deck', group: 'silos', scale: 0.7, room: [1.8, 1.5, 3] });
    [h - 1.0, h - 6.6, -h * 0.62].forEach((z, i) => {
      const x = 2.72 * d + (i === 2 ? 0.4 : i === 1 ? 0.32 : 0);
      b.mirror(() => b.cyl(0.36, 0.2, { at: [x, top - 0.32, z], seg: 10, mat: 'primary', panel: 0 }));
      pair(b, `flak${i + 1}`, { at: [x, top - 0.22, z], accepts: 'flak', label: `Flak ${i + 1}`, default: 'flak.twin', group: 'flak' });
    });
    hatch(b, [0.6, 0.6], { at: [0, base + 0.4, -h - 0.01], rot: [0, 180, 0] });
  },
});
