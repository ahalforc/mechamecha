import { definePart, greeble, hatch, hose, range, vent, windows, PROFILE, type PartBuilder, type Slot, type V2, type V3 } from '#engine';
import { Skin, barbette, clamp, lerp, pair, span, track } from './_kit.ts';

/**
 * Two half bows on hinges. Closed they make one clipper stem with the gun hidden in the slot,
 * in COMBAT they part like jaws, the flank gunports drop and the accelerator lights up.
 */

/** Outer half of a prong, keel to deck. 4 and 5 are the machinery trench, 8 and 9 the back of the gunport gallery. */
const OUTER: V2[] = [[0, -1.55], [0.44, -1.55], [0.8, -1.2], [0.88, -0.76], [0.6, -0.66], [0.6, -0.22], [1.05, -0.12], [1.12, -0.02], [0.72, 0.02], [0.72, 0.68], [1.12, 0.72], [0.84, 1.06], [0.46, 1.16], [0, 1.16]];
/** The half that faces the other prong, deck to keel, with a slot for the induction rail. */
const INNER: V2[] = [[-0.46, 1.16], [-0.84, 1.06], [-1, 0.8], [-1, 0.52], [-0.72, 0.44], [-0.72, -0.02], [-1, -0.1], [-1, -0.66], [-0.8, -1.2], [-0.44, -1.55]];
const LOW = -1.55, TALL = 2.71;

/** One floor of the tower: tapered block, cornice, pilasters and window bands on three sides. */
function storey(b: PartBuilder, y: number, h: number, w: number, d: number, z: number, mat: Slot, rows = 2) {
  b.loft(PROFILE.plate, [[y, w, d, 0, z], [y + h * 0.9, w * 0.93, d * 0.97, 0, z], [y + h * 0.92, w * 1.05, d * 1.02, 0, z], [y + h, w * 1.02, d, 0, z]], { mat, panel: 0.9, crease: 20 });
  b.loft(PROFILE.plate, [[y + h * 0.985, w * 1.03, d * 1.01, 0, z], [y + h + 0.03, w * 1.03, d * 1.01, 0, z]], { mat: 'white', panel: 0 });
  const bays = Math.max(2, Math.round(d / 0.75));
  b.mirror(() => {
    windows(b, [d * 0.6, h * 0.56], bays * 4, rows, { at: [w * 0.487, y + h * 0.44, z], rot: [-3, 90, 0], lit: 0.72 });
    b.row(bays, [0, 0, (d * 0.62) / (bays - 1)], () => b.box([0.12, h * 0.9, 0.09], { at: [w * 0.49, y + h * 0.45, z], mat: 'tertiary', bevel: 0, panel: 0 }));
    b.box([0.12, h * 0.9, 0.12], { at: [w * 0.31, y + h * 0.45, z + d * 0.485], mat: 'tertiary', bevel: 0, panel: 0 });
  });
  windows(b, [w * 0.52, h * 0.56], Math.max(4, Math.round(w * 4)), rows, { at: [0, y + h * 0.44, z + d * 0.492], rot: [-3, 0, 0], lit: 0.85 });
}

export const leviathan = definePart({
  id: 'hull.leviathan',
  kind: 'hull',
  name: 'LEVIATHAN',
  blurb: 'Twin-prong siege dreadnought. The gap between the prongs is the gun.',
  tags: ['leviathan'],
  stats: { mass: 420, armor: 320, crew: 2400, power: -60, firepower: 40 },
  params: {
    prongs: range('Prong length', 8, 20, 14, 0.5),
    gap: range('Prong gap', 0.3, 2.4, 0.9),
    jaw: range('Jaw opening', 0, 12, 7, 0.5),
    citadel: range('Citadel length', 7, 14, 9.5, 0.5),
    beam: range('Citadel beam', 0.8, 1.5, 1),
    tower: range('Tower height', 0.5, 1.6, 1),
    ribs: range('Armour bands', 0, 9, 5),
    clutter: range('Machinery', 0.2, 1, 0.75),
  },
  build(b, p) {
    const back = -p.citadel, tip = p.prongs, w = p.beam, gap = p.gap, L = p.citadel;
    const px = gap / 2 + 1, nose = Math.min(5.4, tip * 0.4), rake = nose * 0.42;
    const g0 = tip * 0.17, g1 = tip - nose, t1 = g1 + nose * 0.18; // gunport gallery and trench ends

    const grain = Math.max(1, (tip + L) / 25); // coarser clutter on the longest ships keeps them inside the budget

    /* ---- prong surface ---- */
    const shape = (z: number, pts: readonly V2[]): V2[] => {
      const d = tip - z, rise = 1 - clamp(d / (nose * 1.5)), lo = LOW + 0.5 * rise ** 1.6, hi = LOW + TALL + 0.3 * rise ** 2, floor = Math.max(0, 1 - d / rake);
      return pts.map(([x, y]) => {
        const v = Math.max((y - LOW) / TALL, floor), k = Math.max(0.05, Math.sin(clamp((d - rake * (1 - v)) / nose) * (Math.PI / 2)));
        return [-1 + (x + 1) * k, lerp(lo, hi, v)];
      });
    };
    const outer = (z: number) => {
      const cut = z > g0 && z < g1, dig = z < t1;
      return shape(z, OUTER.map((q, i): V2 => (i === 8 || i === 9) && !cut ? [1.12, q[1]] : (i === 4 || i === 5) && !dig ? [i === 4 ? 0.92 : 1.02, q[1]] : q));
    };
    const e = 0.004, zs = [0.3, g0 - e, g0 + e, ...span(g0, g1, 5).slice(1, -1), g1 - e, g1 + e, t1 - e, t1 + e, ...span(t1, tip - rake, 5).slice(1), ...span(tip - rake, tip - 0.03, 5).slice(1)];
    const skin = new Skin(zs, outer);
    const deck = (z: number) => skin.point(z, 13)[1];
    const side = { one: true } as const;

    b.mirror((s) => b.joint(`jaw${s}`, { at: [px, 0, -0.5], axis: 'y', min: -2, max: 16, rest: 0, deploy: p.jaw, label: `Prong ${s}` }, () => b.group({ at: [0, 0, 0.5] }, () => {
      b.loft([...outer(0.3), ...shape(0.3, INNER)], zs.map((t) => ({ t, s: [1, 1] as V2, profile: [...outer(t), ...shape(t, INNER)] })), { axis: 'z', mat: 'primary', crease: 24, panel: 0.45 });
      b.cyl(0.72, 0.9, { axis: 'z', at: [0, 0, 0], seg: 12, mat: 'frame', panel: 0 });
      for (const z of [-0.12, 0.12]) b.torus(0.74, 0.07, { axis: 'z', at: [0, 0, z], seg: 14, tube: 4, mat: 'steel', panel: 0 });

      // Shoulder: two long rows of windows under a pale sheer line, broken by frames.
      skin.belt(b, { ...side, z: [0.5, tip - 0.1], s: [11.0, 11.35], t: 0.06, mat: 'white', panel: 0, soft: 0.02 });
      const lit = Math.round(((g1 - 0.6) * 4.6) / grain);
      skin.ports(b, { ...side, z: [0.9, g1 + 0.4], s: 10.32, n: lit, lit: 0.62, size: [0.13, 0.07] });
      skin.ports(b, { ...side, z: [0.9, g1 + 0.4], s: 10.68, n: lit, lit: 0.72, size: [0.13, 0.07] });
      const frames = Math.max(3, Math.round(tip / 2.2));
      for (const z of span(0.7, g1 + 0.6, frames)) skin.belt(b, { ...side, z: [z - 0.09, z + 0.09], s: [10.05, 12.3], t: 0.09, mat: 'secondary', panel: 0, soft: 0.02 });

      // Trench: machinery between bulkheads, two service mains running the full length.
      skin.machinery(b, { ...side, z: [0.5, t1 - 0.1], s: [4.05, 4.95], unit: 0.24 * grain, height: 0.2, density: p.clutter, lights: 0.2 });
      for (const [y, r, m] of [[-0.32, 0.055, 'gold'], [-0.54, 0.075, 'joint']] as const) b.cyl(r, t1 - 0.5, { axis: 'z', at: [0.8, y, (t1 + 0.5) / 2], seg: 6, mat: m, panel: 0 });
      for (const z of span(0.9, t1 - 0.4, frames + 3)) b.prism([[0.56, -0.68], [0.92, -0.8], [1.06, -0.1], [0.56, -0.18]], 0.13, { at: [0, 0, z], mat: 'secondary', bevel: 0, panel: 0 });
      skin.belt(b, { ...side, z: [0.5, t1], s: [6.1, 6.9], t: 0.05, mat: 'trim', panel: 0, soft: 0.02 });

      // Skirt: separate armour slabs with a window row beneath, then a ribbed belly with a landing strip.
      const slabs = Math.max(2, Math.round(t1 / 2.3)), pitch = (t1 - 0.6) / slabs;
      for (let i = 0; i < slabs; i++) skin.belt(b, { ...side, z: [0.6 + pitch * i + 0.09, 0.6 + pitch * (i + 1) - 0.09], s: [1.85, 3.0], t: 0.09, mat: 'tertiary', bias: -0.4, panel: 0.6 });
      b.mirror(() => skin.ports(b, { ...side, z: [0.9, t1 + 0.3], s: 1.42, n: Math.round(t1 * 3.4), lit: 0.6, size: [0.14, 0.09] }));
      for (const z of span(0.9, t1 - 0.2, frames + 1)) b.box([1.0, 0.16, 0.2], { at: [0, skin.point(z, 0)[1] + 0.02, z], mat: 'secondary', bevel: 0.03, panel: 0 });
      b.row(Math.round(t1 / 0.75), [0, 0, 0.75], () => b.box([0.09, 0.04, 0.34], { at: [0, LOW - 0.01, (t1 + 0.6) / 2], mat: 'glow', bias: -0.6, bevel: 0, panel: 0 }));
      b.flare({ at: [0, skin.point(t1, 0)[1] - 0.12, t1], r: 0.3, color: 'hazard', blink: 0.6 });

      // Gunport gallery: coils and conductors behind armour that drops open.
      const long = g1 - g0, mid = (g0 + g1) / 2, x0 = 0.74;
      b.box([0.05, 0.6, long], { at: [x0, 0.35, mid], mat: 'dark', bevel: 0, panel: 0 });
      for (const y of [0.2, 0.5]) b.cyl(0.07, long, { axis: 'z', at: [x0 + 0.13, y, mid], seg: 6, mat: 'glow', bias: -0.4, panel: 0 });
      b.row(Math.round(long / 0.42), [0, 0, 0.42], (i) => b.box([0.26, 0.64, 0.13], { at: [x0 + 0.11, 0.35, mid], mat: i % 3 ? 'joint' : 'gold', bevel: 0, panel: 0 }));
      const n = p.ribs, ports = n || 3, pl = long / ports;
      for (let i = 0; i < ports; i++) {
        const z = g0 + pl * (i + 0.5);
        b.muzzle({ at: [1.3, 0.4, z], rot: [-14, 90, 0], shot: 'homing', rate: 0.4, delay: i * 0.22, size: 0.8, color: 'glow' });
        if (n) b.joint(`port${s}${i}`, { at: [1.11, 0.0, z], axis: 'z', min: -115, max: 0, rest: 0, ...(i ? { follow: [`port${s}0`, 1] as const, hidden: true } : { deploy: -84 }), label: `Gunports ${s}` }, () => {
          b.box([0.14, 0.7, pl - 0.09], { at: [-0.02, 0.35, 0], mat: 'tertiary', bevel: 0.04, panel: 0.7 });
          b.box([0.17, 0.1, pl - 0.3], { at: [-0.02, 0.56, 0], mat: 'white', bevel: 0, panel: 0 });
          b.row(3, [0, 0, pl * 0.3], () => b.box([0.05, 0.56, 0.09], { at: [-0.1, 0.34, 0], mat: 'joint', bevel: 0, panel: 0 }));
          b.box([0.04, 0.06, pl - 0.3], { at: [-0.1, 0.62, 0], mat: 'glow', bevel: 0, panel: 0 });
          if (i === 0) b.decal('code', [pl * 0.7, 0.26], { at: [0.055, 0.26, 0], rot: [0, 90, 0] });
        });
      }

      // Bow: painted band, hull number as tall as a tower block, one long lit eye under a brow.
      skin.belt(b, { ...side, z: [t1 + 0.12, t1 + 0.62], s: [1.2, 12.6], t: 0.05, mat: 'white', panel: 0, soft: 0.02 });
      skin.belt(b, { ...side, z: [t1 + 0.72, t1 + 0.88], s: [1.2, 12.6], t: 0.05, mat: 'hazard', panel: 0, soft: 0.02 });
      skin.belt(b, { ...side, z: [t1 + 1.0, tip - 0.35], s: [10.0, 10.9], t: 0.1, mat: 'secondary', panel: 0.8, soft: 0.1 });
      skin.belt(b, { ...side, z: [t1 + 1.1, tip - 0.7], s: [9.35, 9.62], t: 0.05, mat: 'glow', panel: 0, soft: 0.02 });
      b.decal('number', [nose * 0.36, nose * 0.27], skin.frame(t1 + 1.05 + nose * 0.18, 5.5, 0.07));
      b.prism([[tip - rake * 1.25, lerp(LOW, 1.2, 0.1)], [tip + 0.2, 1.24], [tip + 0.34, 1.62], [tip - 0.4, 1.52], [tip - nose * 0.7, 1.3], [tip - 1.1, 1.0], [tip - rake * 1.05, 0.0]], 0.12, { axis: 'x', at: [-0.95, 0, 0], mat: 'white', bevel: 0.02, panel: 0 });

      // Inner face: induction rail with coil packs, live only when the jaws are open.
      const rail = tip - rake - 0.9;
      b.box([0.16, 0.34, rail], { at: [-0.8, 0.21, rail / 2 + 0.7], mat: 'joint', bevel: 0, panel: 0 });
      b.box([0.06, 0.1, rail], { at: [-0.91, 0.21, rail / 2 + 0.7], mat: 'glow', bevel: 0, panel: 0 });
      b.row(Math.round(rail / 0.9), [0, 0, 0.9], () => b.box([0.24, 0.62, 0.2], { at: [-0.85, 0.21, rail / 2 + 0.7], mat: 'gold', bevel: 0, panel: 0 }));
      greeble(b, [tip * 0.7, 0.4], { at: [-1, -0.38, tip * 0.42], rot: [0, -90, 0], unit: 0.24 * grain, height: 0.07, density: p.clutter * 0.8, lights: 0.2 });
      b.beam({ at: [-0.98, 0.21, 1.2], r: 0.022, len: rail - 0.8, color: 'glow', deployed: true });
      for (let i = 0; i < 3; i++) { const z = lerp(tip * 0.34, tip - 1.6, i / 2.6); b.arc([-1, 0.25, z], [-1, 0.25, z + tip * 0.2], { amp: 0.3, color: 'glow', deployed: true }); }
      b.flare({ at: [-1.0, 0.3, tip - rake * 0.8], r: 0.45, color: 'energy', deployed: true });

      // Charging spines lie flat along the slot and stand up with the gun.
      const spines = Math.max(3, Math.round(tip / 2.8));
      span(tip * 0.4, tip - 1.2, spines).forEach((z, i) => b.joint(`spine${s}${i}`, { at: [-0.8, deck(z) - 0.06, z], axis: 'x', min: 0, max: 100, rest: 2, ...(i ? { follow: [`spine${s}0`, 1 - i * 0.05] as const, hidden: true } : { deploy: 66 }), label: `Charging spines ${s}` }, () => {
        b.prism([[0.08, -0.06], [0.1, 0.05], [-0.9, 0.2], [-1.6, 0.13], [-0.8, -0.06]], 0.11, { axis: 'x', mat: 'white', bevel: 0.02, panel: 0 });
        b.box([0.13, 0.04, 0.8], { at: [0, 0.07, -0.62], rot: [-6, 0, 0], mat: 'glow', bevel: 0, panel: 0 });
      }));

      // Weather deck.
      b.box([0.5, 0.05, g1 - tip * 0.36], { at: [0.08, 1.18, (g1 + tip * 0.36) / 2 + 0.2], mat: 'frame', bevel: 0, panel: 1.4 });
      greeble(b, [0.42, tip * 0.2], { at: [0.08, 1.19, tip * 0.56], rot: [-90, 0, 0], unit: 0.17, height: 0.13, density: p.clutter, lights: 0.16 });
      hatch(b, [0.4, 0.5], { at: [0.08, 1.2, tip * 0.42], rot: [-90, 0, 0], mat: 'secondary' });
      const gun = tip * 0.27;
      barbette(b, 0.78, 0.2, [0.06, 1.12, gun], { mat: 'secondary' });

      b.socket(`fore.${s}`, { at: [0.06, 1.33, gun], accepts: 'battery', label: `Fore battery ${s}`, default: 'battery.triple', group: 'batteries', scale: 0.8, room: [2.8, 2.4, 5.4] });
      b.socket(`wing.${s}`, { at: [0.9, -1.0, tip * 0.12 + 1], accepts: 'wing', label: `Wing ${s}`, default: 'wing.stabilator', room: [6, 5, 5] });
      for (let i = 0; i < 3; i++) {
        const z = lerp(tip * 0.47, tip - nose * 0.42, i / 2), q = skin.point(z, 11.6);
        b.cyl(0.3, 0.3, { at: [q[0] - 0.12, q[1] - 0.06, z], seg: 10, mat: 'secondary', panel: 0 });
        b.socket(`flak${i + 1}.${s}`, { at: [q[0] - 0.12, q[1] + 0.09, z], rot: [0, 0, -12], accepts: 'flak', label: `Flak ${i + 1} ${s}`, default: 'flak.twin', group: 'flak' });
      }
    })));

    /* ---- accelerator track in the slot, under the spinal gun ---- */
    const run = tip * 0.6, R = clamp(gap * 0.42, 0.13, 0.95);
    b.box([Math.min(0.5, gap * 0.7), 0.3, run + 1], { at: [0, -0.86, run / 2], mat: 'frame', bevel: 0.04, panel: 1.2 });
    b.box([Math.min(0.16, gap * 0.3), 0.05, run], { at: [0, -0.7, run / 2 + 0.4], mat: 'glow', bias: -0.6, bevel: 0, panel: 0 });
    b.box([Math.min(0.62, gap * 0.8), 0.62, 0.5], { at: [0, -0.74, run + 0.6], mat: 'secondary', bevel: 0.08, panel: 0 });
    const hoops = Math.max(4, Math.round(run / 1.5));
    span(1.6, run + 0.6, hoops).forEach((z, i) => {
      b.torus(R, 0.07, { axis: 'z', at: [0, 0.2, z], arc: 210, start: 165, seg: 16, tube: 5, mat: i % 2 ? 'gold' : 'steel', panel: 0 });
      b.box([0.14, 1.0 - R, 0.2], { at: [0, -0.3 - R / 2, z], mat: 'joint', bevel: 0, panel: 0 });
      b.halo({ at: [0, 0.2, z], r: R + 0.12 + 0.62 * (i / hoops) ** 1.3, w: 0.045, color: i % 2 ? 'glow' : 'energy', dashes: 10, speed: i % 2 ? 0.7 : -0.7, deployed: true });
    });

    /* ---- hinge drums and shoulder armour ---- */
    b.mirror(() => {
      b.cyl(0.86, 2.5, { at: [px, -0.06, -0.6], seg: 16, bevel: 0.08, mat: 'joint', panel: 0.8 });
      for (const y of [0.85, 0, -0.85]) b.torus(0.88, 0.07, { at: [px, y, -0.6], seg: 18, tube: 4, mat: y ? 'steel' : 'gold', panel: 0 });
      const x = Math.max(px + 1.62, 2.72 * w);
      b.prism([[-3.4, 1.36], [-0.9, 1.5], [0.35, 1.36], [0.35, 1.2], [-3.4, 1.12]], x - px + 1.1, { axis: 'x', at: [(x + px - 0.9) / 2, 0, 0], mat: 'secondary', bevel: 0.05, panel: 0.8 });
      // Shoulder deck: machinery wells, a lift hatch and landing marks.
      const sx = (x + px - 0.9) / 2 + 0.12;
      greeble(b, [x - px - 0.1, 1.0], { at: [sx, 1.43, -2.45], rot: [-94, 0, 0], unit: 0.26, height: 0.24, density: p.clutter, lights: 0.2 });
      hatch(b, [0.9, 0.8], { at: [sx, 1.5, -1.3], rot: [-94, 0, 0], mat: 'primary' });
      b.decal('stripes', [x - px + 0.2, 0.26], { at: [sx, 1.485, -0.62], rot: [-84, 0, 0], mat: 'hazard' });
      windows(b, [x - px, 0.14], 9, 1, { at: [sx, 1.29, 0.36], lit: 0.8 });
      const pad: V2[] = [[-3.3, -0.5], [-3.5, 1.1], [-2.2, 1.86], [0.2, 1.66], [1.35, 0.86], [1.15, 0.36], [0.1, 0.26], [-0.8, -0.72], [-2.4, -0.92]];
      b.prism(pad, 0.44, { axis: 'x', at: [x, 0, 0], mat: 'primary', bevel: 0.1, panel: 0.6 });
      b.prism([[-2.9, 0.1], [-3.0, 1.02], [-2.1, 1.56], [0.0, 1.4], [0.9, 0.82], [0.0, 0.62], [-1.0, 0.1]], 0.58, { axis: 'x', at: [x, 0, 0], mat: 'tertiary', bevel: 0.05, panel: 0.8 });
      b.decal('emblem', [0.86, 0.86], { at: [x + 0.3, 0.86, -1.85], rot: [0, 90, 0] });
      windows(b, [1.6, 0.24], 11, 2, { at: [x + 0.3, 0.98, -0.5], rot: [0, 90, 0], lit: 0.75 });
      b.box([0.5, 0.07, 1.5], { at: [x, -0.76, -1.9], rot: [2, 0, 0], mat: 'white', bevel: 0, panel: 0 });
      b.flare({ at: [x + 0.3, -0.55, -2.9], r: 0.34, color: 'hazard', blink: 0.7 });
      hose(b, [px - 0.4, 1.1, -2.2], [px - 0.2, 0.8, 0.4], [-0.3, 0.3, 0], 0.09, 'joint');
      hose(b, [px + 0.2, -1.0, -2.2], [px + 0.2, -0.9, 0.4], [0.1, -0.5, 0], 0.11, 'dark');
    });

    /* ---- citadel: broad armoured body under the tower ---- */
    const lines = track([[back, 0.66, 0.8], [back + 1.4, 0.86, 0.96], [back + L * 0.34, 1, 1], [-2.6, 1, 1], [-1.5, 0.82, 0.9]]);
    const CIT: V2[] = [[0, -1.5], [1.5, -1.5], [2.3, -1.14], [2.62, -0.52], [2.3, -0.4], [2.3, 0.26], [2.86, 0.36], [2.98, 0.92], [2.56, 1.46], [2.2, 1.6], [0, 1.6]];
    const body = new Skin([back, back + 0.5, back + 1.4, ...span(back + L * 0.34, -2.6, 5), -1.5], (z) => { const [kx, ky] = lines(z) as [number, number]; return CIT.map(([x, y]) => [x * w * kx, y * ky]); });
    const roof = (z: number) => body.point(z, 10)[1], f0 = back + 0.25, f1 = -3.0, fm = (f0 + f1) / 2, fl = f1 - f0;
    body.shell(b, { mat: 'secondary', panel: 0.5, crease: 24 });
    const plates = Math.max(3, Math.round(fl / 1.7));
    for (let i = 0; i < plates; i++) {
      const z: V2 = [f0 + (fl * i) / plates + 0.07, f0 + (fl * (i + 1)) / plates - 0.07];
      body.belt(b, { z, s: [6.05, 7.0], t: 0.1, mat: i % 3 === 1 ? 'tertiary' : 'primary', panel: 0.7 });
      body.belt(b, { z, s: [1.15, 2.85], t: 0.1, mat: 'primary', bias: -0.3, panel: 0.6 });
    }
    body.machinery(b, { z: [f0, -2.2], s: [4.05, 4.95], unit: 0.28 * grain, height: 0.3, density: p.clutter, lights: 0.2 });
    for (const [s, c] of [[7.35, 0.7], [7.7, 0.6]] as const) body.ports(b, { z: [f0 + 0.3, f1 + 0.5], s, n: Math.round((fl * 4.6) / grain), lit: c, size: [0.13, 0.08] });
    body.belt(b, { z: [f0, -1.7], s: [8.05, 8.4], t: 0.07, mat: 'white', panel: 0, soft: 0.02 });
    greeble(b, [L * 0.62, 0.9 * w], { at: [2.0 * w, roof(fm), fm + 0.2], rot: [-90, 90, 0], unit: 0.3 * grain, height: 0.24, density: p.clutter * 0.8, lights: 0.14 });
    greeble(b, [L * 0.62, 0.9 * w], { at: [-2.0 * w, roof(fm), fm + 0.2], rot: [-90, 90, 0], unit: 0.3 * grain, height: 0.24, density: p.clutter * 0.8, lights: 0.14 });
    b.mirror(() => {
      vent(b, [1.5, 0.5], { ...body.frame(back + 1.2, 7.3, 0.06), glow: 'heat', slats: 5 });
      b.decal('name', [2.6, 0.64], body.frame(f0 + fl * 0.28, 6.5, 0.12));
    });

    // Belly: a dark dock between lit streets, framed by ribs. This is what the KEEL view looks up at.
    const by = -1.52, dock = fl * 0.86;
    b.box([1.5 * w, 0.06, dock], { at: [0, by, fm], mat: 'dark', bevel: 0, panel: 0 });
    greeble(b, [1.4 * w, dock * 0.96], { at: [0, by - 0.02, fm], rot: [90, 0, 0], unit: 0.32 * grain, height: 0.3, density: p.clutter * 0.8, lights: 0.25 });
    b.mirror(() => {
      b.box([0.2, 0.3, dock + 0.3], { at: [0.86 * w, by - 0.06, fm], mat: 'primary', bevel: 0.05, panel: 0.8 });
      windows(b, [dock * 0.94, 0.2], Math.round(dock * 4.4), 2, { at: [0.75 * w, by - 0.1, fm], rot: [0, -90, 0], lit: 0.7 });
      b.row(Math.round(dock * 4), [0, 0, 0.25], () => { const on = b.rng() < 0.6; b.box([0.09, 0.04, 0.12], { at: [1.16 * w, by - 0.0, fm], mat: on ? 'light' : 'dark', bias: -0.5, bevel: 0, panel: 0 }); });
      b.box([0.06, 0.05, dock], { at: [0.98 * w, by - 0.08, fm], mat: 'glow', bias: -0.8, bevel: 0, panel: 0 });
      for (const z of [f0 + 0.6, f1 - 0.2]) b.flare({ at: [1.5 * w, by - 0.08, z], r: 0.26, color: 'light', blink: 0.4 });
    });
    b.row(plates, [0, 0, fl / plates], () => b.box([2.9 * w, 0.22, 0.2], { at: [0, by - 0.06, fm], mat: 'secondary', bevel: 0.04, panel: 0 }));
    for (const z of [f1 + 0.5, f1 + 0.8]) b.box([2.2 * w, 0.05, 0.12], { at: [0, by, z], mat: 'hazard', bevel: 0, panel: 0 });

    /* ---- the tower: four storeys, each set back from the last ---- */
    const cz = back + L * 0.45, th = 0.82 * p.tower, tz = (k: number) => lerp(cz - 0.3, cz, k);
    storey(b, roof(cz) - 0.06, th, 2.5 * w, L * 0.7, tz(0) - L * 0.02, 'primary');
    storey(b, roof(cz) + th - 0.04, th * 0.9, 2.1 * w, L * 0.5, tz(0.5), 'secondary');
    storey(b, roof(cz) + th * 1.9, th * 0.76, 1.75 * w, L * 0.36, tz(0.9), 'primary', 1);
    const top = roof(cz) + th * 2.66, mastY = roof(cz) + th * 1.0;
    b.loft(PROFILE.plate, [[top, 1.5 * w, 2.5, 0, cz], [top + 0.26, 1.9 * w, 3.0, 0, cz], [top + 0.34, 1.9 * w, 3.0, 0, cz]], { mat: 'tertiary', panel: 0.8 });
    b.mirror(() => {
      // Flying braces and funnels lean against the tower.
      for (const f of [0.26, 0.6]) b.prism([[1.2 * w, 0], [1.75 * w, 0], [1.05 * w, th * 1.9], [0.8 * w, th * 1.9]], 0.16, { at: [0, roof(cz), lerp(cz - L * 0.3, cz + L * 0.26, f)], mat: 'tertiary', bevel: 0.02, panel: 0 });
      b.box([0.1, 0.05, L * 0.42], { at: [1.12 * w, roof(cz) + th + 0.03, tz(0.5)], mat: 'glow', bias: -0.8, bevel: 0, panel: 0 });
      b.cyl(0.03, 1.5 * p.tower, { r2: 0.01, at: [0.86 * w, top + 0.9 * p.tower, cz - 1.25], rot: [-10, 0, -8], seg: 4, mat: 'steel', panel: 0 });
    });

    /* ---- stern vanes: the crown of the silhouette, they splay in combat ---- */
    b.mirror((s) => {
      const root: V3 = [1.62 * w, roof(back + 1.4) - 0.2, back + 1.0];
      b.joint(`vane${s}`, { at: root, axis: 'z', min: -70, max: 10, rest: -12, deploy: -38, label: `Stern vane ${s}` }, () => {
        b.prism([[1.25, -0.1], [0.62, 0.9], [-0.9, 3.5], [-1.75, 4.1], [-1.35, 2.4], [-1.1, 0.8], [-1.2, -0.1]], 0.2, { axis: 'x', mat: 'primary', bevel: 0.07, panel: 0.7 });
        b.prism([[0.7, 0], [0.3, 0.8], [-0.62, 2.4], [-0.86, 2.2], [-0.8, 0]], 0.32, { axis: 'x', mat: 'secondary', bevel: 0.05, panel: 0.8 });
        b.prism([[-0.86, 3.38], [-1.75, 4.14], [-1.52, 3.1]], 0.24, { axis: 'x', mat: 'hazard', bevel: 0.02, panel: 0 });
        b.prism([[-1.12, 0.7], [-1.36, 2.3], [-1.5, 2.9], [-1.62, 2.9], [-1.46, 2.2], [-1.24, 0.7]], 0.08, { axis: 'x', mat: 'glow', bevel: 0, panel: 0 });
        b.flare({ at: [0, 4.14, -1.74], r: 0.4, color: 'hazard', blink: 0.5 });
      });
      b.joint(`fin${s}`, { at: [1.5 * w, -1.05, back + 1.2], axis: 'z', min: -10, max: 60, rest: 18, deploy: 34, hidden: true }, () => {
        b.prism([[1.1, 0.1], [-0.4, -1.5], [-1.3, -1.8], [-1.0, 0.1]], 0.18, { axis: 'x', mat: 'primary', bevel: 0.06, panel: 0.7 });
        b.prism([[-0.4, -1.5], [-1.3, -1.82], [-1.2, -1.3], [-0.6, -1.2]], 0.22, { axis: 'x', mat: 'hazard', bevel: 0.02, panel: 0 });
      });
    });

    /* ---- hardpoints ---- */
    barbette(b, 1.05, 0.16, [0, roof(-1.6) - 0.1, -1.75], { mat: 'secondary' });
    b.socket('bridge', { at: [0, top + 0.34, cz], accepts: 'bridge', label: 'Bridge', default: 'bridge.pagoda', room: [4.9, 7, 4] });
    b.socket('engine', { at: [0, 0.05, back], accepts: 'engine', label: 'Main drive', default: 'engine.quad', scale: 0.95, room: [6, 5, 7.6] });
    b.socket('spinal', { at: [0, 0.2, 0.9], accepts: 'prow', label: 'Spinal gun', default: 'prow.lance', room: [1.5, 1.7, 9] });
    b.socket('prow', { at: [0, 0.2, tip - rake * 0.9], accepts: 'prow', label: 'Prow weapon', room: [5, 6, 9] });
    b.socket('reactor', { at: [0, roof(-1.6) + 0.06, -1.75], accepts: 'reactor', label: 'Reactor', default: 'reactor.drum', room: [2.9, 4, 2.7] });
    b.mirror(() => barbette(b, 0.78, 0.3, [2.12 * w, roof(back + 2.9) - 0.1, back + 2.9], { mat: 'primary' }));
    pair(b, 'aft', { at: [2.12 * w, roof(back + 2.9) + 0.2, back + 2.9], accepts: 'battery', label: 'Aft battery', default: 'battery.triple', group: 'batteries', scale: 0.8, room: [2.8, 3, 5.4] });
    pair(b, 'sponson', { at: [2.84 * w, 0.1, back * 0.55], accepts: 'sponson', label: 'Sponson', default: 'sponson.nacelle', scale: 0.9, room: [5, 6.6, 7] });
    pair(b, 'silo', { at: [2.06 * w, roof(-3.6), Math.max(back * 0.36, -4.2)], accepts: 'silo', label: 'Missile deck', default: 'silo.cells', group: 'silos', scale: 0.8, room: [1.9, 1.4, 2.6] });
    pair(b, 'arm', { at: [px + 1.0 + (w - 1) * 1.6, -1.1, -1.7], accepts: 'arm', label: 'Manipulator' });
    b.socket('ventral', { at: [0, by - 0.05, -2.0], rot: [0, 0, 180], accepts: 'battery', label: 'Ventral battery', default: 'battery.triple', group: 'batteries', room: [3.4, 3, 5.6] });
    b.socket('keel', { at: [0, by - 0.1, back * 0.68], accepts: 'keel', label: 'Keel', default: 'keel.fin', room: [4.2, 8, 6] });
    b.socket('mast', { at: [0, mastY, back + 1.55], accepts: 'mast', label: 'Mast', default: 'mast.array', room: [2.7, 7, 2.4] });
    b.socket('escort', { at: [0, 0, 0], accepts: 'escort', label: 'Escort wing' });
  },
});
