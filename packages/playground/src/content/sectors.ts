import { BACKGROUNDS, type Livery, type Slot } from '#engine';
import { cities, type City } from './cities.ts';

/** A place to fight in: a city, the hour of the day and the colours of both. */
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
  city: City;
  /** Share of the windows with a light behind them. */
  lit: number;
  /** What bare ground looks like: level, on a hill, and where it is too steep for anything to grow. */
  soil: readonly [level: Slot, hill: Slot, steep: Slot];
  ground: Livery;
  town: Livery;
}

type Paint = Partial<Record<Slot, string>>;
const livery = (colors: Paint, shadow: string): Livery => ({ colors, pattern: 'none', patternAmount: 0, circuit: 0, wear: 0.15, grime: 0.4, shadow });

/**
 * The ground: `primary` is a yard, `secondary` bare rock, `tertiary` earth, `trim` grass, `gold` sand, `frame` asphalt,
 * `joint` pavement, `glass` water. The houses wear the same slots on walls and roofs, and `trim` is every tree.
 */
const place = (glow: string, shadow: string, ground: Paint, town: Paint) => {
  const both: Paint = { dark: '#141318', glow, energy: glow, light: '#ffc56e', heat: '#ff7a35', hazard: '#b5492c' };
  return { ground: livery({ ...both, steel: '#7f8791', ...ground }, shadow), town: livery({ ...both, ...town }, shadow) };
};

/** In the order in which the battle passes through them. After the last one it starts over. */
export const sectors: Sector[] = [
  {
    id: 'tokyo', name: 'TOKYO', jp: '東京', city: cities.tokyo, lit: 0.42, soil: ['primary', 'trim', 'secondary'], zenith: '#070718', haze: '#3b2050', glow: '#b8437c',
    disc: { high: '#fff0d8', low: '#ff9ab0', size: 0.11, bars: false }, sun: [52, 17], light: 42, stars: 0.5, aurora: 0,
    ...place('#ff5fb0', '#14103c',
      { primary: '#4b4c5a', secondary: '#322f42', tertiary: '#5b5564', trim: '#38563f', gold: '#94836a', frame: '#25262f', joint: '#6d6d7b', white: '#b9b6c4', glass: '#1a2c48' },
      { primary: '#6f7486', secondary: '#33384e', tertiary: '#8f8b98', white: '#bfbbc8', trim: '#3f6a4c', frame: '#252733', joint: '#5d6070', steel: '#70849c', gold: '#a88a52', glass: '#1c2942', energy: '#5fdcff', hazard: '#d8432f' }),
  },
  {
    // The sun goes down at the end of the cross streets, as it does twice a year.
    id: 'newyork', name: 'NEW YORK', jp: '紐育', city: cities.newyork, lit: 0.24, soil: ['primary', 'tertiary', 'secondary'], zenith: '#1a2244', haze: '#8c4c38', glow: '#f2964c',
    disc: { high: '#fff0b8', low: '#ff9a4a', size: 0.13, bars: true }, sun: [61, 8], light: 34, stars: 0.15, aurora: 0,
    ...place('#ffb04a', '#1d1640',
      { primary: '#6d665f', secondary: '#3d373a', tertiary: '#7d6b53', trim: '#58693c', gold: '#a28c64', frame: '#2d2d35', joint: '#878079', white: '#cfc7b8', glass: '#2b4866' },
      { primary: '#8c503b', secondary: '#4b3c3a', tertiary: '#b59c7e', white: '#b9ae9b', trim: '#5f6e42', frame: '#2f2d35', joint: '#7a746f', steel: '#8b9cab', gold: '#b8924e', glass: '#2b4058', light: '#ffd58a', hazard: '#a2432e' }),
  },
  {
    id: 'paris', name: 'PARIS', jp: '巴里', city: cities.paris, lit: 0.26, soil: ['primary', 'trim', 'secondary'], zenith: '#1b2148', haze: '#96647a', glow: '#ffb48c',
    disc: { high: '#fff2d8', low: '#ffb08a', size: 0.12, bars: false }, sun: [-118, 11], light: 36, stars: 0.3, aurora: 0,
    ...place('#ffcf7a', '#1b1a4a',
      { primary: '#857c70', secondary: '#4d4a55', tertiary: '#94866c', trim: '#526c46', gold: '#b7a27c', frame: '#3a3c48', joint: '#a09788', white: '#d8d0c0', glass: '#35506e' },
      { primary: '#b59d7c', secondary: '#4e5b72', tertiary: '#c3b08f', white: '#d9cdb4', trim: '#4f6e46', frame: '#3b4254', joint: '#90897e', steel: '#7c8aa0', gold: '#9a7748', glass: '#2d3c58', hazard: '#a85a40' }),
  },
  {
    id: 'sanfrancisco', name: 'SAN FRANCISCO', jp: '桑港', city: cities.sanfrancisco, lit: 0.12, soil: ['primary', 'tertiary', 'secondary'], zenith: '#34506e', haze: '#93a0a4', glow: '#ffdcae',
    disc: { high: '#fffbe8', low: '#ffe2ae', size: 0.08, bars: false }, sun: [104, 24], light: 48, stars: 0, aurora: 0,
    ...place('#ffd98a', '#2b3260',
      { primary: '#77736a', secondary: '#5a544c', tertiary: '#94834f', trim: '#5f7a48', gold: '#c4b083', frame: '#40434b', joint: '#98948a', white: '#e4dfd2', glass: '#2f6076' },
      { primary: '#bd786c', secondary: '#5d5864', tertiary: '#8ea7b8', white: '#dfd9ce', trim: '#648a62', frame: '#454751', joint: '#8d8b88', steel: '#93a6b4', gold: '#d8b264', glass: '#31485e', hazard: '#c8452c' }),
  },
  {
    id: 'hongkong', name: 'HONG KONG', jp: '香港', city: cities.hongkong, lit: 0.5, soil: ['primary', 'trim', 'secondary'], zenith: '#03101a', haze: '#12444c', glow: '#3aa890',
    disc: { high: '#e8fff4', low: '#9adcc8', size: 0.1, bars: false }, sun: [-28, 26], light: 46, stars: 0.35, aurora: 0.25,
    ...place('#46ffd0', '#08163c',
      { primary: '#4a5558', secondary: '#33443f', tertiary: '#54605a', trim: '#2f5a42', gold: '#94896a', frame: '#20282c', joint: '#667276', white: '#b4c2c0', glass: '#0f3546' },
      { primary: '#73807f', secondary: '#33444c', tertiary: '#9a9a8c', white: '#b8c4c0', trim: '#33684a', frame: '#1f2a2e', joint: '#57666a', steel: '#6a8c98', gold: '#b09a5a', glass: '#17303a', energy: '#ff5f8a', hazard: '#d24a38' }),
  },
  {
    id: 'london', name: 'LONDON', jp: '倫敦', city: cities.london, lit: 0.3, soil: ['primary', 'trim', 'secondary'], zenith: '#28323f', haze: '#66727a', glow: '#b9a88e',
    disc: { high: '#fdf6e0', low: '#d8c8a8', size: 0.07, bars: false }, sun: [170, 18], light: 44, stars: 0, aurora: 0,
    ...place('#ffd27a', '#1b2244',
      { primary: '#66686a', secondary: '#474a4c', tertiary: '#6c6757', trim: '#4f6b45', gold: '#a39675', frame: '#33363c', joint: '#85888a', white: '#cfd2d0', glass: '#3a4c50' },
      { primary: '#84503f', secondary: '#454853', tertiary: '#a5a093', white: '#c4c2b8', trim: '#4d6b45', frame: '#33363f', joint: '#777a7e', steel: '#7f929c', gold: '#ad925c', glass: '#2c3d48', hazard: '#a63a2e' }),
  },
  {
    id: 'rio', name: 'RIO DE JANEIRO', jp: '里約', city: cities.rio, lit: 0.26, soil: ['primary', 'trim', 'secondary'], zenith: '#16183f', haze: '#a8453f', glow: '#ff9c40',
    disc: { high: '#ffe58a', low: '#ff6a4a', size: 0.16, bars: true }, sun: [126, 10], light: 34, stars: 0.35, aurora: 0,
    ...place('#ffe05a', '#1f1046',
      { primary: '#7a6e62', secondary: '#55484c', tertiary: '#7d7148', trim: '#34663e', gold: '#d8b57e', frame: '#33303a', joint: '#948879', white: '#e2d6c2', glass: '#1f5a70' },
      { primary: '#c06a4c', secondary: '#5a4450', tertiary: '#c4a888', white: '#dccfba', trim: '#3a7044', frame: '#34303a', joint: '#857a74', steel: '#8398a4', gold: '#dca850', glass: '#2a4256', energy: '#5fe0c8', hazard: '#c2452f' }),
  },
  {
    id: 'cairo', name: 'CAIRO', jp: '開羅', city: cities.cairo, lit: 0.14, soil: ['tertiary', 'gold', 'secondary'], zenith: '#453a48', haze: '#b07c48', glow: '#ffd486',
    disc: { high: '#fff6d0', low: '#ffd890', size: 0.1, bars: false }, sun: [84, 15], light: 38, stars: 0, aurora: 0,
    ...place('#ffcf6a', '#33204a',
      { primary: '#9a7f5e', secondary: '#7a5a44', tertiary: '#a98a62', trim: '#5f7440', gold: '#c9a268', frame: '#4c4440', joint: '#a8957a', white: '#e0cfae', glass: '#3a6a68' },
      { primary: '#a57c56', secondary: '#6d5446', tertiary: '#c4a67c', white: '#d6c4a0', trim: '#5f7a42', frame: '#55483f', joint: '#a08c70', steel: '#8a9390', gold: '#cda566', glass: '#4a4038', hazard: '#a85436' }),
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
