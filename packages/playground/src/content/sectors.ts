import { BACKGROUNDS, type Livery } from '#engine';

/** A place to fight in: sky, light and the colours of the ground. */
export interface Sector {
  id: string;
  name: string;
  jp: string;
  /** Sky straight up, sky at the horizon, and the glow around the sun. */
  zenith: string;
  haze: string;
  glow: string;
  /** Disc of the sun or moon: top, bottom, radius in radians. `bars` cuts slots into the lower half. */
  disc: { high: string; low: string; size: number; bars: boolean };
  /** Direction of the disc, in degrees. Shadows fall away from it, but the light stands higher so that shapes stay readable. */
  sun: readonly [yaw: number, pitch: number];
  light: number;
  stars: number;
  aurora: number;
  ground: Livery;
}

const land = (primary: string, secondary: string, tertiary: string, glow: string, shadow: string): Livery => ({
  colors: { primary, secondary, tertiary, white: '#b9b2a4', trim: tertiary, frame: '#2c2a30', joint: '#5b5a60', steel: '#7f8791', dark: '#141318', gold: '#8c6f45', glow, energy: glow, light: '#ffc56e', heat: '#ff7a35', hazard: '#b5492c', glass: '#26323f' },
  pattern: 'none', patternAmount: 0, circuit: 0, wear: 0.5, grime: 0.5, shadow,
});

export const sectors: Sector[] = [
  {
    id: 'basin', name: 'RED BASIN', jp: '赤盆地', zenith: '#0b0a1e', haze: '#64281f', glow: '#c2572a',
    disc: { high: '#ffd98a', low: '#ff5a3c', size: 0.17, bars: true }, sun: [28, 9], light: 34, stars: 0.5, aurora: 0,
    ground: land('#6b4336', '#3b2830', '#94664a', '#ff8a3c', '#1c1038'),
  },
  {
    id: 'harbor', name: 'COLD HARBOR', jp: '凍港', zenith: '#03050f', haze: '#17324a', glow: '#3f7fa0',
    disc: { high: '#f2fbff', low: '#9fc7dc', size: 0.1, bars: false }, sun: [-36, 21], light: 44, stars: 1, aurora: 1,
    ground: land('#4a5a6c', '#262f42', '#7d92a0', '#5fe0ff', '#10143c'),
  },
  {
    id: 'verdigris', name: 'VERDIGRIS', jp: '緑青', zenith: '#050f12', haze: '#38452a', glow: '#93933a',
    disc: { high: '#f6ffc0', low: '#b6c04a', size: 0.12, bars: true }, sun: [150, 14], light: 40, stars: 0.25, aurora: 0.35,
    ground: land('#4f5b40', '#2a3331', '#7f7d4c', '#c8ff4a', '#0f1f36'),
  },
];

const RAD = Math.PI / 180;
const vec = (v: readonly number[]) => `vec3(${v.map((x) => x.toFixed(5)).join(',')})`;
const rgb = (hex: string) => { const n = parseInt(hex.slice(1), 16); return vec([(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]); };

/** Colour of the air near the horizon. The sky and the fog over the land share it, so the far edge of the ground disappears. */
export const hazeGlsl = (s: Sector) => {
  const a = s.sun[0] * RAD;
  return /* glsl */ `vec3 haze_${s.id}(vec3 d){ float s = max(0., dot(normalize(d.xz + 1e-5), vec2(${Math.sin(a).toFixed(5)}, ${Math.cos(a).toFixed(5)}))); return mix(${rgb(s.haze)}, ${rgb(s.glow)}, pow(s, 7.) * .7); }`;
};

for (const s of sectors) {
  const [yaw, pitch] = [s.sun[0] * RAD, s.sun[1] * RAD];
  const sun = vec([Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)]);
  BACKGROUNDS[s.id] = {
    label: s.name,
    glsl: /* glsl */ `
${hazeGlsl(s)}
vec3 bg_${s.id}(vec2 frag, vec3 ro, vec3 rd, float by){
  vec3 d = normalize(rd), air = haze_${s.id}(d);
  vec2 round = normalize(d.xz + 1e-5);
  float h = d.y;
  vec3 col = mix(air, ${rgb(s.zenith)}, floor(smoothstep(-.02, .62, h) * 12. + by) / 12.);
  // Stars are one art pixel each.
  vec2 st = vec2(atan(d.x, d.z) * 90., h * 100.), cell = floor(st);
  float star = hash2(cell);
  if (star > .955) { vec2 e = abs(st - cell - .5) / (2. * uHalf.y / uRes.y * 100.); col += vec3(.7,.8,1.) * step(max(e.x, e.y), .5) * smoothstep(.08, .4, h) * (.35 + .65 * fract(star * 311.)) * (.7 + .3 * sin(uTime * 2. + star * 900.)) * ${s.stars.toFixed(2)}; }
  // Curtains of light.
  float fold = noise3(vec3(round * 3.5, uTime * .05)) * .5, curtain = noise3(vec3(round * 26. + fold * 9., uTime * .12));
  float veil = smoothstep(.12 + fold * .35, .2 + fold * .5, h) * smoothstep(.85, .25, h) * smoothstep(.35, .8, curtain) * smoothstep(.35, .7, noise3(vec3(round * 1.7, 4.)));
  col += ${rgb(s.ground.colors.glow!)} * floor(veil * 5. + by) / 5. * .34 * ${s.aurora.toFixed(2)};
  // The disc, and light bleeding out of it.
  float a = acos(clamp(dot(d, ${sun}), -1., 1.)), R = ${s.disc.size.toFixed(3)}, v = (d.y - ${Math.sin(pitch).toFixed(5)}) / R;
  col += ${rgb(s.glow)} * floor(exp(-a * 5.) * 6. + by) / 6. * .8;
  if (a < R) {
    float slot = ${s.disc.bars ? 'v < .15 ? step(.18 + (.15 - v) * .42, fract(v * 4.6)) : 1.' : '1. - .22 * step(.56, noise3(vec3(d.xy * 26., 3.)))'};
    col = mix(col, mix(${rgb(s.disc.low)}, ${rgb(s.disc.high)}, clamp(v * .5 + .5 + by * .12, 0., 1.)) * 1.15, slot);
  }
  // Long flat clouds, lit from below.
  float cloud = noise3(vec3(round * 3.2 + uTime * .002, h * 19.)) * .6 + noise3(vec3(round * 9., h * 48. + 7.)) * .4;
  float bank = smoothstep(.52, .72, cloud) * smoothstep(.02, .1, h) * smoothstep(.5, .16, h);
  col = mix(col, mix(air * .55, ${rgb(s.glow)}, .3 * exp(-a * 2.5)), floor(bank * 4. + by) / 4. * .8);
  // Two ranges of far hills with dead towers on them.
  for (int i = 0; i < 2; i++) {
    float k = float(i), n = noise3(vec3(round * (4. + k * 5.), k * 9.)) * .6 + noise3(vec3(round * (15. + k * 11.), k * 5.)) * .3 + noise3(vec3(round * 60., k)) * .1;
    float top = (n - .28) * (.17 - k * .06), turn = atan(d.x, d.z) * (46. + k * 30.), id = floor(turn), r = hash1(id + k * 71.);
    if (r > .86 && abs(fract(turn) - .5) < .16 + .2 * fract(r * 57.)) top += .02 + .07 * fract(r * 91.) * (1. - k * .4);
    if (h < top) { col = air * (.5 + k * .24) * (.8 + .2 * smoothstep(top - .06, top, h)); if (r > .86 && top - h < .004 && fract(uTime * .4 + r * 9.) > .5) col += vec3(.9,.2,.1) * .5; }
  }
  return h < 0. ? air : col;
}`,
  };
}
