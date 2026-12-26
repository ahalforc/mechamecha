import { bolts, choice, definePart, nozzle, range, vent, type V2 } from '#engine';
import { edge, grip, sample, slash, type Cut } from './_kit.ts';

export const greataxe = definePart({
  id: 'weapon.greataxe',
  kind: 'weapon',
  name: 'MERIDIAN BREAKER',
  blurb: 'Bulkhead axe with a thruster on the back to finish the swing.',
  tags: ['bastion', 'blade'],
  stats: { mass: 9, firepower: 46, thrust: 8, mobility: -6 },
  params: {
    haft: range('Haft', 1.8, 4.6, 2.9),
    head: range('Head size', 0.6, 1.6, 1),
    sweep: range('Blade arc', 60, 160, 112, 1),
    back: choice('Counterweight', ['thruster', 'spike', 'second blade'], 'thruster'),
  },
  build(b, p) {
    const H = p.haft, k = p.head;
    // Haft: square tube with a sleeved grip and a lower butt.
    b.cyl(0.075, H + 1.0, { axis: 'z', at: [0, 0, (H - 1.0) / 2], mat: 'joint', seg: 6, panel: 0 });
    grip(b, -0.5, 0.4, { r: 0.1, band: 'joint', n: 5 });
    b.cyl(0.13, 0.26, { axis: 'z', at: [0, 0, 0.62], r2: 0.1, mat: 'gold', seg: 6, bevel: 0.03, panel: 0 });
    b.loft([[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]], [[-1.28, 0.02, 0.02], [-1.0, 0.22, 0.3], [-0.84, 0.26, 0.34], [-0.76, 0.16, 0.16]], { axis: 'z', mat: 'steel', panel: 0 });
    b.prism([[H * 0.42, 0.11], [H - 0.4, 0.15], [H - 0.4, -0.15], [H * 0.42, -0.11]], 0.22, { axis: 'x', mat: 'secondary', bevel: 0.04 });

    b.joint('headRoll', { at: [0, 0, H], axis: 'z', min: -90, max: 90, rest: 12, label: 'Head roll' }, () => b.group({ scale: k }, () => {
      // Head block the haft runs into.
      b.prism([[-0.5, -0.24], [-0.36, 0.34], [0.36, 0.38], [0.56, 0.1], [0.42, -0.34], [-0.3, -0.4]], 0.44, { axis: 'x', mat: 'frame', bevel: 0.07 });
      b.prism([[-0.3, -0.2], [-0.22, 0.24], [0.24, 0.26], [0.36, 0.06], [0.24, -0.22]], 0.54, { axis: 'x', mat: 'primary', bevel: 0.05 });
      const wing = (s: 1 | -1, size: number) => b.group({ scale: [1, s * size, size] }, () => {
        const half = p.sweep / 2, R = 1.55;
        const arc = (a: number): V2 => [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)];
        // Cheek plate from the block out to the edge.
        const [c0, s0] = arc(-90 - half * 0.72), [c1, s1] = arc(-90 + half * 0.72);
        b.prism([[-0.26, -0.18], [0.34, -0.18], [0.36, -0.55], [c1 * R * 0.8, s1 * R * 0.8], [0.08, -R * 0.86], [c0 * R * 0.8, s0 * R * 0.8], [-0.3, -0.55]], 0.24, { axis: 'x', mat: 'primary', bevel: 0.07 });
        b.prism([[-0.12, -0.3], [0.18, -0.3], [0.22, -0.7], [0.04, -1.16], [-0.16, -0.7]], 0.32, { axis: 'x', mat: 'hazard', bevel: 0.03, panel: 0 });
        b.mirror(() => bolts(b, [[0.36, -0.86], [-0.34, -0.86]], 0.05, { at: [0.12, 0, 0], rot: [0, 90, 0], mat: 'steel' }));
        // Crescent.
        edge(b, sample(12, (t): Cut => {
          const a = -90 - half + p.sweep * t, [c, y] = arc(a), m = Math.abs(t * 2 - 1);
          const r = R * (1 + m * m * 0.12);
          return [c * r, y * r, 0.14 * (1 - m * 0.7), 0.42 * (1 - m * m * 0.94), 0.2 * (1 - m * 0.7)];
        }), { mat: 'steel', bias: 0.4, ridge: 0.46, flat: 0.1 });
      });
      wing(1, 1);
      if (p.back === 'second blade') wing(-1, 0.72);
      else if (p.back === 'spike') {
        b.blade([[0.2, -0.2, 0.24, 0.26], [0.6, -0.16, 0.18, 0.2], [1.5, -0.34, -0.28, 0.02]], { rot: [0, -90, 0], mat: 'steel', panel: 0 });
        b.box([0.4, 0.2, 0.52], { at: [0, 0.4, 0], mat: 'gold', bevel: 0.05, panel: 0 });
      } else {
        b.cyl(0.27, 0.46, { at: [0, 0.48, 0], r2: 0.2, mat: 'secondary', seg: 10, bevel: 0.04 });
        b.mirror(() => b.prism([[-0.26, 0.2], [0.26, 0.24], [0.34, 0.72], [0.0, 0.98], [-0.3, 0.7]], 0.1, { axis: 'x', at: [0.27, 0, 0], mat: 'primary', bevel: 0.03 }));
        nozzle(b, 0.27, 0.42, { at: [0, 0.66, 0], rot: [90, 0, 0], mat: 'steel', flame: 1.5 });
      }
      b.mirror(() => vent(b, [0.4, 0.26], { at: [0.27, 0.06, 0], rot: [0, 90, 0], slats: 3 }));
      // Top spike out of the haft.
      b.blade([[0.4, -0.13, 0.13, 0.14], [0.62, -0.17, 0.17, 0.12], [1.05, -0.01, 0.01, 0.01]], { rot: [90, 0, 0], mat: 'steel', panel: 0 });
    }));
    slash(b, H + k, 'heat', 'great');
  },
});
