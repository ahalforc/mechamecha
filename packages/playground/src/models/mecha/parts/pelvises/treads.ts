import { PROFILE, bolts, choice, definePart, greeble, hatch, nozzle, range, toggle, vent, type V2 } from '#engine';
import { waist } from './_waist.ts';

export const treadPelvis = definePart({
  id: 'pelvis.treads',
  kind: 'pelvis',
  name: 'LANDSHIP',
  blurb: 'No legs, no knees, no falling over. Forty tonnes of track and an opinion about fences.',
  tags: ['bastion'],
  stats: { mass: 34, armor: 40, mobility: 6 },
  params: {
    length: range('Track length', 0.75, 1.4, 1),
    gauge: range('Track gauge', 0.85, 1.4, 1),
    riser: range('Turret riser', 0, 1.2, 0.4),
    guards: choice('Side guards', ['plates', 'schurzen', 'bare'], 'plates'),
    dozer: toggle('Dozer blade', false),
  },
  build(b, p) {
    const len = 1.95 * p.length, x0 = 1.18 * p.gauge, tw = 0.62;
    const deck = -0.55 - p.riser; // top of the hull
    const base = deck - 1.42; // ground line
    waist(b, () => {
      // Turret ring and neck.
      b.cyl(0.56, 0.2, { at: [0, -0.02, 0], mat: 'joint', seg: 18, bevel: 0.04, panel: 0 });
      b.loft(PROFILE.oct, [[-0.06, 1.0, 0.94], [-0.3, 1.26, 1.2], [deck + 0.02, 1.7, 1.9, 0, -0.06]], { mat: 'secondary' });
      b.radial(4, () => b.box([0.16, 0.24, 0.2], { at: [0, -0.24, 0.62], rot: [-20, 0, 0], mat: 'tertiary', bevel: 0.03, panel: 0 }), { start: 45 });

      // Hull: sloped glacis, raised engine deck.
      const L = len * 0.94;
      b.prism([[-L, deck - 0.12], [-L * 0.9, deck + 0.02], [L * 0.42, deck + 0.02], [L * 0.98, deck - 0.5], [L * 0.86, deck - 0.86], [L * 0.5, deck - 1.06], [-L * 0.86, deck - 1.06], [-L * 1.02, deck - 0.6]], (x0 - tw / 2) * 2 + 0.06, { axis: 'x', mat: 'primary', bevel: 0.07 });
      b.box([0.86 * p.gauge, 0.05, 0.6], { at: [0, deck - 0.215, L * 0.7], rot: [42, 0, 0], mat: 'secondary', bevel: 0.02 });
      b.box([0.5, 0.07, 0.12], { at: [0, deck - 0.08, L * 0.52], rot: [42, 0, 0], mat: 'glass', bevel: 0.02, panel: 0 });
      hatch(b, [0.42, 0.42], { at: [-0.45 * p.gauge, deck + 0.03, L * 0.24], rot: [-90, 0, 0], mat: 'secondary' });
      greeble(b, [1.3 * p.gauge, L * 0.5], { at: [0, deck + 0.0, -L * 0.62], rot: [-90, 0, 0], unit: 0.3, height: 0.16, density: 0.75 });
      vent(b, [1.1 * p.gauge, 0.3], { at: [0, deck - 0.36, -L * 0.995], rot: [-8, 180, 0], slats: 3, glow: 'heat' });
      b.mirror(() => nozzle(b, 0.12, 0.3, { at: [0.36 * p.gauge, deck + 0.02, -L * 0.92], rot: [38, 0, 0], flame: 0.7 }));

      b.mirror((s) => {
        b.group({ at: [x0, 0, 0] }, () => {
          // Track belt: front climbs, so the tank looks ready to bite.
          const path: V2[] = [];
          const arc = (cz: number, cy: number, r: number, from: number, to: number, n: number) => { for (let i = 0; i <= n; i++) { const a = ((from + ((to - from) * i) / n) * Math.PI) / 180; path.push([cz + Math.cos(a) * r, cy + Math.sin(a) * r]); } };
          const fr = 0.43, front: V2 = [len, base + 0.86], rear: V2 = [-len * 0.96, base + 0.72];
          arc(front[0], front[1], fr, 80, -52, 4);
          arc(len * 0.62, base + fr, fr, -58, -90, 1);
          arc(-len * 0.7, base + fr, fr, -90, -124, 1);
          arc(rear[0], rear[1], fr, -130, -272, 4);
          // Resample into links of equal length.
          const pts = [...path, path[0]!];
          const cum = [0];
          for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1]! + Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]));
          const total = cum[cum.length - 1]!, n = Math.round(total / 0.21);
          b.group({}, () => {
            for (let i = 0; i < n; i++) {
              const d = (i / n) * total;
              let k = 1;
              while (cum[k]! < d) k++;
              const t = (d - cum[k - 1]!) / (cum[k]! - cum[k - 1]!), a = pts[k - 1]!, c = pts[k]!;
              const ang = (Math.atan2(c[1] - a[1], c[0] - a[0]) * 180) / Math.PI;
              b.group({ at: [0, a[1] + (c[1] - a[1]) * t, a[0] + (c[0] - a[0]) * t], rot: [-ang, 0, 0] }, () => {
                b.box([tw, 0.07, 0.19], { mat: 'dark', bevel: 0.015, panel: 0, bias: 0.7 });
                b.box([tw * 1.04, 0.06, 0.06], { at: [0, -0.05, 0], mat: 'joint', bevel: 0, panel: 0 });
              });
            }
          });
          // Running gear. Small enough that the turning bones never dip below the belt.
          const wheel = (id: string, z: number, y: number, r: number, teeth: number) => b.joint(`${id}${s}`, { at: [0, y, z], axis: 'x', spin: 40, hidden: true }, () => {
            b.cyl(r, tw * 0.86, { axis: 'x', seg: 14, bevel: 0.03, mat: 'secondary', panel: 0 });
            b.cyl(r * 0.72, tw * 0.94, { axis: 'x', seg: 14, mat: 'frame', panel: 0 });
            b.radial(5, () => b.box([tw * 0.98, r * 0.2, r * 0.2], { at: [0, r * 0.46, 0], mat: 'joint', bevel: 0, panel: 0 }), { axis: 'x' });
            b.cyl(r * 0.24, tw * 1.04, { axis: 'x', seg: 6, mat: 'gold', panel: 0 });
            if (teeth) b.radial(teeth, () => b.box([tw * 0.5, 0.1, 0.09], { at: [0, r + 0.02, 0], mat: 'steel', bevel: 0, panel: 0 }), { axis: 'x' });
          });
          wheel('drive', front[0], front[1], 0.34, 10);
          wheel('idler', rear[0], rear[1], 0.33, 8);
          const m = 5;
          for (let i = 0; i < m; i++) wheel(`road${i}`, len * 0.62 - (i * (len * 1.32)) / (m - 1), base + 0.43, 0.3, 0);

          // Fender and flank armour.
          b.prism([[len * 1.12, base + 1.36], [len * 0.7, base + 1.5], [-len * 0.9, base + 1.4], [-len * 1.2, base + 1.2], [-len * 1.18, base + 1.13], [-len * 0.9, base + 1.31], [len * 0.7, base + 1.4], [len * 1.3, base + 1.12], [len * 1.34, base + 1.18]], tw + 0.16, { axis: 'x', mat: 'primary', bevel: 0.02 });
          if (p.guards !== 'bare') {
            const k = 5, seg = (len * 1.7) / k;
            for (let i = 0; i < k; i++) {
              if (p.guards === 'schurzen' && i === 3 && s === 'R') continue; // lost in action
              const z = len * 0.68 - i * seg - seg / 2 + 0.1, h = p.guards === 'schurzen' ? 1.0 : 0.62;
              b.prism([[z - seg * 0.48, 0], [z + seg * 0.48, 0], [z + seg * 0.48, -h * 0.8], [z + seg * 0.34, -h], [z - seg * 0.4, -h], [z - seg * 0.48, -h * 0.86]], 0.08, { axis: 'x', at: [tw / 2 + 0.1, base + 1.36, 0], rot: [0, 0, 5], mat: i % 2 ? 'secondary' : 'primary', bevel: 0.025 });
            }
            bolts(b, Array.from({ length: k * 2 }, (_, i) => [len * 0.62 - i * seg * 0.5, 0] as const), 0.032, { at: [tw / 2 + 0.15, base + 1.28, 0], rot: [0, 90, 0] });
            b.decal('number', [0.42, 0.42], { at: [tw / 2 + 0.165, base + 1.06, len * 0.02], rot: [0, 90, 0], mat: 'white' });
          }
          b.box([0.3, 0.2, 0.62], { at: [0.05, base + 1.52, -len * 0.42], mat: 'tertiary', bevel: 0.03 });
          b.box([0.18, 0.14, 0.12], { at: [0.05, base + 1.5, len * 0.86], mat: 'frame', bevel: 0.03, panel: 0 });
          b.box([0.12, 0.09, 0.03], { at: [0.05, base + 1.5, len * 0.86 + 0.07], mat: 'light', bevel: 0, panel: 0 });
          b.flare({ at: [0.05, base + 1.5, len * 0.86 + 0.12], r: 0.16, color: 'light' });
        });
        b.socket(`hip.${s}`, { at: [0.72 * p.gauge, deck + 0.3 + p.riser * 0.2, -0.1], accepts: 'hip', label: `Side skirt ${s}` });
      });

      if (p.dozer) b.joint('dozer', { at: [0, base + 0.56, len * 0.8], axis: 'x', min: -30, max: 8, rest: 0, deploy: -18, label: 'Dozer blade' }, () => {
        b.mirror(() => b.box([0.12, 0.14, 0.9], { at: [0.62 * p.gauge, 0, 0.36], mat: 'joint', bevel: 0.02, panel: 0 }));
        b.prism([[0.82, 0.46], [0.94, 0.46], [0.86, 0.1], [0.96, -0.36], [1.1, -0.44], [0.9, -0.42], [0.76, 0.08]], 3.4 * p.gauge, { axis: 'x', mat: 'hazard', bevel: 0.02 });
        b.row(6, [0.5 * p.gauge, 0, 0], () => b.box([0.09, 0.8, 0.12], { at: [0, 0.02, 0.78], mat: 'secondary', bevel: 0.01, panel: 0 }));
        // Cutting edge, corner wings and a painted top rail.
        b.row(9, [0.36 * p.gauge, 0, 0], () => b.prism([[-0.12, 0.1], [0.12, 0.1], [0.07, -0.16], [-0.07, -0.16]], 0.07, { at: [0, -0.4, 1.05], rot: [-38, 0, 0], mat: 'steel', bevel: 0.015, panel: 0 }));
        b.box([3.44 * p.gauge, 0.1, 0.18], { at: [0, 0.47, 0.88], mat: 'secondary', bevel: 0.02, panel: 0 });
        b.mirror(() => {
          b.prism([[0.7, 0.62], [1.04, 0.5], [1.14, -0.46], [0.74, -0.4]], 0.1, { axis: 'x', at: [1.72 * p.gauge, 0, 0], mat: 'primary', bevel: 0.03, panel: 0 });
          b.decal('stripes', [0.9 * p.gauge, 0.24], { at: [1.12 * p.gauge, 0.24, 0.935], rot: [11, 0, 0], mat: 'dark' });
        });
      });
      b.socket('tail', { at: [0, deck - 0.3, -len * 0.98], accepts: 'tail', label: 'Tail', trails: true });
    }, { pitch: 4 });
  },
});
