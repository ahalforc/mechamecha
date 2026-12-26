import { choice, definePart, range, toggle } from '#engine';
import { grip, slash } from './_kit.ts';

export const meteor = definePart({
  id: 'weapon.meteor',
  kind: 'weapon',
  name: 'WRECKING HYMN',
  blurb: 'A demolition ball on a leash. Nobody has ever parried it twice.',
  tags: ['goliath', 'bastion', 'vulture', 'blunt'],
  stats: { mass: 11, firepower: 44, mobility: -4 },
  params: {
    links: range('Links', 5, 14, 9, 1),
    ball: range('Ball', 0.6, 1.6, 1),
    spikes: choice('Spikes', ['studs', 'spikes', 'none'], 'spikes'),
    slack: range('Slack', 0, 2, 1),
    molten: toggle('Molten core', true),
  },
  build(b, p) {
    const n = p.links, R = 0.5 * p.ball;
    grip(b, -0.7, 0.44, { mat: 'dark', band: 'hazard', r: 0.08, n: 6 });
    b.cyl(0.14, 0.2, { axis: 'z', at: [0, 0, 0.52], mat: 'primary', seg: 8, bevel: 0.03, panel: 0 });
    b.torus(0.1, 0.035, { axis: 'x', at: [0, 0, 0.7], mat: 'steel', seg: 10, tube: 5, panel: 0 });
    // The chain is wound up short at rest and runs out when it is let go.
    const link = (i: number) => {
      const end = i === n;
      b.joint(`run${i}`, { at: [0, 0, i ? 0.1 : 0.72], slide: 'z', min: 0, max: 0.4, rest: 0, deploy: 0.13, hidden: true }, () => {
        b.joint(`link${i}`, { axis: [1, i % 2 ? 0.5 : -0.5, 0], min: -60, max: 60, rest: end ? 0 : 3, deploy: 0, sway: [2.4 * p.slack, 0.5, -i * 0.1], hidden: true }, () => {
          if (!end) { b.torus(0.085, 0.03, { axis: i % 2 ? 'x' : 'y', at: [0, 0, 0.08], scale: [1, 1, 1.35], mat: 'steel', seg: 10, tube: 5, panel: 0 }); link(i + 1); return; }
          b.group({ at: [0, 0, R + 0.1] }, () => {
            b.torus(0.12, 0.045, { axis: 'x', at: [0, 0, -R - 0.02], mat: 'joint', seg: 10, tube: 5, panel: 0 });
            b.sphere(R, { mat: 'primary', seg: 14, rows: 9, panel: 0.8, crease: 20 });
            b.torus(R * 1.0, 0.06, { axis: 'z', mat: 'secondary', seg: 20, tube: 5, panel: 0 });
            if (p.molten) { b.torus(R * 0.99, 0.035, { axis: 'y', mat: 'heat', seg: 20, tube: 4, panel: 0 }); b.flare({ at: [0, 0, R * 0.8], r: R * 0.9, color: 'heat' }); }
            if (p.spikes !== 'none') {
              const l = p.spikes === 'spikes' ? 0.42 : 0.16, spike = () => b.cyl(p.spikes === 'spikes' ? 0.11 : 0.13, l * p.ball + 0.1, { r2: p.spikes === 'spikes' ? 0.012 : 0.09, at: [0, R + (l * p.ball) / 2 - 0.02, 0], seg: 6, mat: 'steel', panel: 0 });
              b.radial(6, spike, { axis: 'z' });
              for (const tilt of [48, 90, 132]) if (tilt === 90) b.group({ rot: [90, 0, 0] }, spike); else b.radial(4, () => b.group({ rot: [tilt - 90 > 0 ? -46 : 46, 0, 0] }, spike), { axis: 'z', start: 45 });
            }
          });
        });
      });
    };
    link(0);
    slash(b, 0.9 + n * 0.23 + 2 * R, 'heat', 'whip');
  },
});
