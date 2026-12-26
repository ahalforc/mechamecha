import { SLOTS } from '../model/slots.ts';
import { DECAL_GRID, PANEL_UNITS } from './textures.ts';
import { MAX_ROWS, RAMP_STEPS } from './palette.ts';

/** GLSL shared by several passes. */
export const COMMON = /* glsl */ `
precision highp float;
precision highp int;
#define SLOTS ${SLOTS.length}
#define STEPS ${RAMP_STEPS}.0
#define RAMP_H ${(SLOTS.length * MAX_ROWS).toFixed(1)}
float hash1(float p){ p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
float hash2(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float hash3(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float noise3(vec3 x){
  vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f);
  return mix(mix(mix(hash3(i), hash3(i+vec3(1,0,0)), f.x), mix(hash3(i+vec3(0,1,0)), hash3(i+vec3(1,1,0)), f.x), f.y),
             mix(mix(hash3(i+vec3(0,0,1)), hash3(i+vec3(1,0,1)), f.x), mix(hash3(i+vec3(0,1,1)), hash3(i+vec3(1,1,1)), f.x), f.y), f.z);
}
float noise2(vec2 x){
  vec2 i = floor(x), f = fract(x); f = f*f*(3.-2.*f);
  return mix(mix(hash2(i), hash2(i+vec2(1,0)), f.x), mix(hash2(i+vec2(0,1)), hash2(i+vec2(1,1)), f.x), f.y);
}
float fbm2(vec2 p){ float a = .5, s = 0.; for (int i=0;i<4;i++){ s += a*noise2(p); p = p*2.03+17.1; a *= .5; } return s; }
/* 4x4 ordered dither, 0..1, locked to low-res pixels. */
float bayer4(vec2 frag){
  ivec2 p = ivec2(frag) & 3;
  int v = ((p.x ^ p.y) & 1) * 8 + (p.y & 1) * 4 + (((p.x ^ p.y) >> 1) & 1) * 2 + ((p.y >> 1) & 1);
  return (float(v) + .5) / 16.;
}
`;

/* ------------------------------------- G-buffer ---------------------------------- */

export const HULL_VERT = /* glsl */ `
precision highp float;
in vec3 position; in vec3 normal; in vec2 uv; in vec4 aDat;
uniform mat4 modelMatrix, viewMatrix, projectionMatrix;
uniform mat3 normalMatrix;
out vec3 vN; out vec3 vP; out vec3 vO; out vec2 vUv; flat out vec4 vDat; out float vZ;
void main(){
  vec4 w = modelMatrix * vec4(position, 1.);
  vec4 v = viewMatrix * w;
  vP = w.xyz; vO = position; vUv = uv; vDat = aDat; vZ = -v.z;
  vN = transpose(mat3(viewMatrix)) * (normalMatrix * normal);
  gl_Position = projectionMatrix * v;
}`;

/**
 * Writes surface facts, not colour. Lighting happens later on whole pixels, so
 * outlines, shadows and dither can all move a pixel along its colour ramp.
 */
export const HULL_FRAG = /* glsl */ `
${COMMON}
in vec3 vN; in vec3 vP; in vec3 vO; in vec2 vUv; flat in vec4 vDat; in float vZ;
layout(location=0) out vec4 g0; // world normal, view distance
layout(location=1) out vec4 g1; // slot + 16*row, ramp bias, emissive, part id
layout(location=2) out vec4 g2; // shadow, gloss, seam, spare
uniform sampler2D uPanel, uDecal, uShadow;
uniform mat4 uShadowMat;
uniform vec3 uSurf[SLOTS];
uniform float uPart, uRow, uTime, uFlipDecal;
uniform float uPanelAmt, uPanelScale, uCircuit, uWear, uGrime, uPatternAmt, uPower;
uniform int uPattern;
uniform vec3 uLight;

/* Livery patterns repaint the primary slot. Returns 0 keep, 1 secondary, 2 tertiary, 3 trim. */
int pattern(vec3 p){
  float a = uPatternAmt;
  if (uPattern == 1) { // splinter
    float v = 0.; vec3 q = p * .9;
    for (int i = 0; i < 3; i++) { vec3 d = normalize(vec3(hash1(float(i)*7.1+1.)-.5, hash1(float(i)*3.7+2.)-.5, hash1(float(i)*5.3+3.)-.5)); v += sign(sin(dot(q, d) * (4.+float(i)*2.3) + float(i)*2.)); }
    return v > 3. - a*4. ? 1 : v < -3. + a*2.5 ? 2 : 0;
  }
  if (uPattern == 2) { // tiger
    float w = sin(p.y*5. + noise3(p*2.2)*6. + abs(p.x)*2.);
    return w > 1. - a*1.4 ? 1 : 0;
  }
  if (uPattern == 3) { // digital
    float n = noise3(floor(p*7.)/7.*2.3 + 3.) + .25*hash3(floor(p*7.));
    return n > 1.02 - a*.62 ? 1 : n < .1 + a*.22 ? 2 : 0;
  }
  if (uPattern == 4) return sin((p.y + p.z*.6) * 7.) > 1. - a*1.7 ? 1 : 0;      // chevron bands
  if (uPattern == 5) { float n = noise3(p*1.4+9.); return n > .92 - a*.65 ? 1 : 0; } // blotch
  if (uPattern == 6) { vec3 q = abs(fract(p*1.7)-.5); return max(q.x, max(q.y,q.z)) > .5 - a*.16 ? 3 : 0; } // lattice
  return 0;
}

void main(){
  int slot = int(vDat.x + .5);
  float bias = vDat.y;
  vec3 n = normalize(vN);

  if (vDat.w > .5) {
    float cell = floor(vDat.w - .5);
    vec2 uv = vec2(uFlipDecal > .5 ? 1. - vUv.x : vUv.x, vUv.y);
    vec2 grid = vec2(${DECAL_GRID[0]}., ${DECAL_GRID[1]}.);
    vec2 c = vec2(mod(cell, grid.x), floor(cell / grid.x));
    vec2 at = vec2((c.x + uv.x) / grid.x, 1. - (c.y + 1. - uv.y) / grid.y);
    if (texture(uDecal, at).a < .42) discard;
  }

  vec3 surf = uSurf[slot];
  float emissive = surf.z;
  float seam = 0.;
  float worn = noise3(vO * 5.3 + 11.) * .6 + noise3(vO * 17.) * .4;

  if (vDat.w > -.5 && vDat.w < .5 && emissive == 0.) {
    if (slot == 0 && uPattern > 0) {
      int k = pattern(vO);
      if (k > 0) { slot = k; surf = uSurf[slot]; }
    }
    vec4 t = texture(uPanel, vUv * uPanelScale / ${PANEL_UNITS.toFixed(1)});
    float amt = surf.y * uPanelAmt;
    seam = smoothstep(.3, .62, t.r) * amt;
    bias += (t.g - .48) * 1.5 * amt;
    bias += smoothstep(.4, .8, t.a) * .8 * amt;
    // Paint chips along seams and at random, exposing bright metal.
    float chip = worn + t.r * .22;
    if (slot <= 3 && chip > 1.02 - uWear * .42) { slot = 6; surf = uSurf[6]; bias -= .3; }
    // Traces of light running under the armour.
    float trace = smoothstep(.34, .5, t.b) * vDat.z * uCircuit;
    if (trace > .3) {
      float run = fract(vUv.y * .35 - uTime * .35 + hash1(uPart) * 4.);
      emissive = (.42 + .75 * smoothstep(.75, 1., run)) * uPower;
      slot = 10; seam = 0.;
    }
  }
  if (surf.z == 0.) {
    float streak = noise3(vec3(vO.x * 9., vO.y * 1.4, vO.z * 9.));
    bias -= uGrime * (smoothstep(.45, .85, streak) * 1.4 + (1. - worn) * .6);
  }

  // One hard shadow sample: cel shading wants a clean edge.
  vec3 sp = (uShadowMat * vec4(vP + n * .035 + uLight * .02, 1.)).xyz;
  float lit = 1.;
  if (all(greaterThan(sp, vec3(0.))) && all(lessThan(sp, vec3(1.)))) lit = texture(uShadow, sp.xy).r < sp.z - .0012 ? 0. : 1.;

  g0 = vec4(n, vZ);
  g1 = vec4(float(slot) + uRow * float(SLOTS), bias, emissive, uPart);
  g2 = vec4(lit, surf.x, seam, 1.);
}`;

export const SHADOW_FRAG = /* glsl */ `
precision highp float;
out vec4 o;
void main(){ o = vec4(gl_FragCoord.z, 0., 0., 1.); }`;

/* ------------------------------------- compose ----------------------------------- */

export const FULLSCREEN_VERT = /* glsl */ `
precision highp float;
in vec3 position; out vec2 vUv;
void main(){ vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }`;

const CAMERA_UNIFORMS = /* glsl */ `
uniform vec3 uCamPos, uCamR, uCamU, uCamF; uniform vec2 uHalf; uniform float uOrtho; uniform vec2 uRes;
void ray(vec2 frag, out vec3 o, out vec3 d){
  vec2 ndc = frag / uRes * 2. - 1.;
  vec3 off = uCamR * ndc.x * uHalf.x + uCamU * ndc.y * uHalf.y;
  if (uOrtho > .5) { o = uCamPos + off; d = uCamF; } else { o = uCamPos; d = uCamF + off; }
}
vec3 worldAt(vec2 frag, float z){ vec3 o, d; ray(frag, o, d); return o + d * z; }
`;

export const COMPOSE_FRAG = (backgrounds: string) => /* glsl */ `
${COMMON}
${CAMERA_UNIFORMS}
in vec2 vUv; out vec4 o;
uniform sampler2D tG0, tG1, tG2, tRamp, uShadow;
uniform mat4 uShadowMat;
uniform vec3 uLight, uRimDir, uAccent, uAccent2;
uniform float uTime, uDither, uOutline, uAo, uRim, uSelected, uHovered, uFloor, uFloorOn, uScale, uRing, uCell, uGloss, uTurn, uPower;
uniform int uBg, uLightCount;
uniform vec4 uLightPos[12]; uniform vec3 uLightCol[12];

vec4 G0(ivec2 p){ return texelFetch(tG0, clamp(p, ivec2(0), ivec2(uRes) - 1), 0); }
vec3 ramp(float slotRow, float step_){ return texture(tRamp, vec2((clamp(step_, 0., STEPS - 1.) + .5) / STEPS, (slotRow + .5) / RAMP_H)).rgb; }
float floorShadow(vec3 p){
  vec3 sp = (uShadowMat * vec4(p, 1.)).xyz;
  if (any(lessThan(sp, vec3(0.))) || any(greaterThan(sp, vec3(1.)))) return 1.;
  return texture(uShadow, sp.xy).r < sp.z - .001 ? 0. : 1.;
}
${backgrounds}

void main(){
  vec2 frag = gl_FragCoord.xy;
  ivec2 ip = ivec2(frag);
  float by = bayer4(frag);
  vec4 a = texelFetch(tG0, ip, 0);
  if (a.w <= 0.) {
    vec3 ro, rd; ray(frag, ro, rd);
    vec3 c = background(frag, ro, normalize(rd), by);
    // Thin accent halo around the selected part's silhouette.
    if (uSelected > 0. || uHovered > 0.) {
      for (int i = 0; i < 4; i++) {
        ivec2 q = ip + ivec2(i==0?1:i==1?-1:0, i==2?1:i==3?-1:0);
        if (G0(q).w > 0.) { float id = texelFetch(tG1, q, 0).a; if (id == uSelected) c = uAccent * (.75 + .35 * sin(uTime * 6.)); else if (id == uHovered) c = uAccent * .5; }
      }
    }
    o = vec4(c, 0.);
    return;
  }

  vec4 b = texelFetch(tG1, ip, 0), c2 = texelFetch(tG2, ip, 0);
  vec3 n = a.xyz;
  float z = a.w;
  vec3 p = worldAt(frag, z);
  vec3 v = uOrtho > .5 ? -uCamF : normalize(uCamPos - p);
  float px = 2. * uHalf.y / uRes.y * (uOrtho > .5 ? 1. : z); // world size of this pixel

  /* Emissive surfaces skip lighting. */
  if (b.b > .2) {
    float e = b.b;
    vec3 col = ramp(b.r, 2.3 + clamp(e, 0., 1.4) * 1.9 + b.g + (by - .5) * .6);
    o = vec4(col * (.7 + e * .6), 1.);
    return;
  }

  /* Edges: compare with the four neighbours in world space. */
  float outline = 0., ridge = 0., crease = 0., rimEdge = 0., pick = 0.;
  float gap = max(uScale * .012, px * 2.4);
  for (int i = 0; i < 4; i++) {
    vec2 d = vec2(i==0?1.:i==1?-1.:0., i==2?1.:i==3?-1.:0.);
    ivec2 q = ip + ivec2(d);
    vec4 k = G0(q);
    float id = texelFetch(tG1, clamp(q, ivec2(0), ivec2(uRes) - 1), 0).a;
    if (k.w <= 0.) { rimEdge = max(rimEdge, .5 + .5 * dot(normalize(uCamR * d.x + uCamU * d.y), uRimDir)); if (b.a == uSelected) pick = 1.; continue; }
    if (id != b.a && (b.a == uSelected)) pick = 1.;
    vec3 off = worldAt(frag + d, k.w) - p;
    float h = dot(n, off), h2 = dot(k.xyz, -off);
    float bend = dot(n, k.xyz);
    if (k.w - z > gap && h < -gap * .4) outline = 1.;
    else if (bend < .86) {
      if (h < 0. && h2 < 0.) { if (dot(n, uLight) > dot(k.xyz, uLight)) ridge = max(ridge, 1. - bend); }
      else if (h > 0.) crease = max(crease, min(1., 1.2 - bend));
    }
    if (id > b.a && outline == 0. && abs(h) < gap) crease = max(crease, .7);
  }

  /* Ambient occlusion: a handful of spiral taps, noise hidden in the dither grid. */
  float occ = 0.;
  if (uAo > 0.) {
    float R = uScale * .075, rp = clamp(R / px, 2., 26.);
    for (int i = 0; i < 10; i++) {
      float t = (float(i) + by) / 10., an = (float(i) * 2.4) + by * 6.283;
      vec2 off = vec2(cos(an), sin(an)) * rp * sqrt(t);
      vec4 k = G0(ivec2(frag + off));
      if (k.w <= 0.) continue;
      vec3 d = worldAt(floor(frag + off) + .5, k.w) - p;
      float l = length(d) + 1e-4;
      occ += max(0., dot(n, d / l) - .12) * (1. - smoothstep(R * .4, R * 1.6, l));
    }
    occ = clamp(occ / 10. * 2.6 * uAo, 0., 1.);
  }

  float ndl = dot(n, uLight);
  float sun = c2.r * smoothstep(-.02, .12, ndl);
  float gloss = c2.g * uGloss;
  float tone = .85 + (.5 + .5 * n.y) * .75 + max(0., dot(n, normalize(vec3(-uLight.x, .15, uLight.z)))) * .6;
  tone += sun * (1.05 + 1.55 * smoothstep(.15, .95, ndl));
  tone -= occ * 2.4;

  // Airbrushed-metal reflections: a hard studio strip light and a horizon line.
  vec3 r = reflect(-v, n);
  float hv = max(0., dot(n, normalize(uLight + v)));
  float spec = smoothstep(.0, .25, pow(hv, mix(10., 70., c2.g)) - .32) * sun;
  float strip = smoothstep(.09, .02, abs(r.y - .42 + r.x * .12)) * .75 + smoothstep(.05, .0, abs(r.y + .06)) * .3;
  tone += gloss * (spec * 2.6 + strip * (.3 + .7 * c2.r) * 1.7 * (1. - occ));

  // Back light carves the silhouette out of the black.
  float fres = pow(1. - max(0., dot(n, v)), 2.5);
  float rim = fres * smoothstep(-.15, .7, dot(n, uRimDir));
  tone += uRim * (smoothstep(.22, .5, rim) * 1.7 + rimEdge * rimEdge * .9);

  // The glowing deck lights undersides from below, so bellies are not black holes.
  float bounce = max(0., -n.y) * uFloorOn * (1. - occ) * (1. - .5 * sun);
  // Seen from below, a low light takes over and models the belly like the key light does the deck.
  float under = smoothstep(.02, .3, uCamF.y);
  tone += bounce * (1.1 + under) + under * (1. - occ) * smoothstep(.1, .95, dot(n, normalize(vec3(uLight.x, -.6, uLight.z)))) * 1.7;

  tone += b.g;
  tone -= c2.b * 1.7;
  tone += ridge * (.8 + sun * 1.7) * step(.12, ridge);
  tone -= crease * 1.3;
  tone = clamp(tone, .55, 7.4);
  tone = mix(tone, min(tone * .3, .9), outline * uOutline);

  float idx = floor(tone + (by - .5) * uDither);
  vec3 col = ramp(b.r, idx);

  col += uAccent * bounce * (.05 + .16 * dot(col, vec3(.3, .5, .2)));

  // Glowing things throw coloured light on the plating next to them.
  for (int i = 0; i < uLightCount; i++) {
    vec3 d = uLightPos[i].xyz - p;
    float l = length(d);
    float at = max(0., 1. - l / uLightPos[i].w);
    float w = at * at * (max(0., dot(n, d / l)) * .85 + .15);
    w = floor(w * 5. + by * .9) / 5.;
    col += uLightCol[i] * w * (.12 + .88 * dot(col, vec3(.3, .5, .2)) + .06);
  }

  if (pick > 0.) col = mix(col, uAccent, .8);
  else if (b.a == uSelected) col += uAccent * .05 * step(.5, fract(frag.y * .25 - uTime * 1.5));
  else if (b.a == uHovered) col = col * 1.12 + uAccent * .07;
  o = vec4(col, 1.);
}`;

/* ------------------------------------ backgrounds --------------------------------- */

/**
 * Each backdrop is one GLSL function `vec3 name(vec2 frag, vec3 ro, vec3 rd, float by)`.
 * A package adds its own to this record from src/content/backdrops.ts.
 */
/** Whether a backdrop draws the holographic floor, and with it whatever stands there. */
export const hasDeck = (id: string) => /\bdeck\(/.test(BACKGROUNDS[id]?.glsl ?? '');

export const BACKGROUNDS: Record<string, { label: string; glsl: string }> = {
  void: {
    label: 'VOID GRID',
    glsl: /* glsl */ `
vec3 bg_void(vec2 frag, vec3 ro, vec3 rd, float by){
  vec2 uv = (frag - uRes * .5) / uRes.y;
  vec3 col = vec3(0.);
  float glow = exp(-dot(uv - vec2(0., -.05), uv - vec2(0., -.05)) * 5.5);
  float fog = fbm2(uv * 3.2 + vec2(uTime * .015, -uTime * .01));
  col += uAccent * floor(glow * fog * 5. * .8 + by * .9) / 5. * .16;
  // Slow targeting rings behind the unit.
  float r = length(uv - vec2(0., .02)), an = atan(uv.y - .02, uv.x);
  for (int i = 0; i < 3; i++) {
    float R = .36 + float(i) * .075, dir = i == 1 ? -1. : 1.;
    float seg = step(.35, fract((an / 6.2832 + uTime * .008 * dir) * (i == 0 ? 4. : i == 1 ? 60. : 9.)));
    col += uAccent * step(abs(r - R), .75 / uRes.y) * seg * (i == 1 ? .16 : .26);
  }
  // Dust.
  vec2 cell = floor(frag / 23.);
  float h = hash2(cell);
  if (h > .82) { vec2 at = floor((cell + vec2(hash2(cell + 3.), fract(hash2(cell + 7.) + uTime * .012 * h))) * 23.); if (ivec2(at) == ivec2(frag)) col += uAccent * .35 * (.4 + .6 * step(.3, fract(uTime * h + h * 9.))); }
  return col + deck(ro, rd, by);
}`,
  },
  hex: {
    label: 'HEX CHAMBER',
    glsl: /* glsl */ `
vec3 bg_hex(vec2 frag, vec3 ro, vec3 rd, float by){
  vec2 uv = (frag - uRes * .5) / uRes.y * 13.;
  vec2 s = vec2(1., 1.7320508);
  vec4 hc = floor(vec4(uv, uv - vec2(.5, 1.)) / s.xyxy) + .5;
  vec4 h = vec4(uv - hc.xy * s, uv - (hc.zw + .5) * s);
  vec3 g = dot(h.xy, h.xy) < dot(h.zw, h.zw) ? vec3(h.xy, hash2(hc.xy)) : vec3(h.zw, hash2(hc.zw + 9.));
  vec2 q = abs(g.xy);
  float e = max(dot(q, s * .5), q.x);
  float wave = .5 + .5 * sin(uTime * .8 + g.z * 6.28 + length(uv) * .7);
  float fade = smoothstep(9., 1.5, length(uv));
  vec3 col = uAccent * step(.455, e) * (.05 + .2 * fade * wave);
  float clear = smoothstep(2.5, 6.5, length(uv)); // keep the middle calm, that is where the unit is
  col += uAccent * floor(fade * wave * wave * .9 + by * .6) * .07;
  if (g.z > .93) col += uAccent2 * step(e, .4) * .22 * clear * step(.4, fract(uTime * .7 + g.z * 20.));
  return col + deck(ro, rd, by);
}`,
  },
  orbit: {
    label: 'LOW ORBIT',
    glsl: /* glsl */ `
float fbm3(vec3 p){ return noise3(p) * .5 + noise3(p * 2.03 + 7.) * .3 + noise3(p * 4.1 + 19.) * .2; }
vec3 bg_orbit(vec2 frag, vec3 ro, vec3 rd, float by){
  // A little screen-space spread keeps the view curved in isometric mode, where every ray is parallel.
  vec2 uv = (frag - uRes * .5) / uRes.y;
  vec3 side = normalize(cross(rd, vec3(0.,1.,0.)) + 1e-5), up = cross(side, rd);
  vec3 d = uOrtho > .5 ? normalize(rd + side * uv.x * .5 + up * uv.y * .5 + vec3(0.,.42,0.)) : normalize(rd);
  vec3 col = vec3(0.);
  vec2 sph = vec2(atan(d.x, d.z) * 42., d.y * 46.);
  // Clouds and nebulae are sampled around a cylinder, so there is no seam where the angle wraps.
  vec2 round = normalize(d.xz + 1e-5);
  float neb = fbm3(vec3(round * 2.9, sph.y * .07 + 3.)) * fbm3(vec3(round * 5.5, sph.y * .13 + 11.));
  col += mix(uAccent, vec3(.25,.2,.55), .6) * floor(neb * neb * 22. + by) / 5. * .22;
  // Stars are exactly one art pixel. The brightest get a cross flare.
  float px = (uOrtho > .5 ? .6 : 2. * uHalf.y) / uRes.y * 44.;
  for (int k = 0; k < 2; k++) {
    vec2 g = sph * (k == 0 ? .9 : 2.1), c = floor(g);
    float h = hash2(c + float(k) * 37.);
    if (h < (k == 0 ? .80 : .86)) continue;
    vec2 e = abs(g - c - .2 - .6 * vec2(hash1(h * 91.), hash1(h * 57.))) / (px * (k == 0 ? .9 : 2.1));
    float lum = (k == 0 ? .95 : .4) * (.55 + .45 * sin(uTime * (1. + 2. * hash1(h * 13.)) + h * 90.));
    float on = step(max(e.x, e.y), .5);
    if (k == 0 && h > .95) on = max(on, .45 * step(min(e.x, e.y), .5) * step(max(e.x, e.y), 2.5));
    col += mix(vec3(.55,.7,1.), vec3(1.,.85,.65), hash1(h * 77.)) * lum * on;
  }
  // The planet's limb: thin bright air, cloud decks, and city lights on the night side.
  float hz = d.y + .15 + .12 * (d.x * d.x + d.z * d.z - .97);
  if (hz < 0.) {
    vec2 g = vec2(sph.x * .5 + uTime * .03, 5. / (.06 - hz));
    float drift = uTime * .0015; vec2 way = mat2(cos(drift), -sin(drift), sin(drift), cos(drift)) * round;
    float cl = fbm3(vec3(way * 10.5, g.y * .32)), lit = smoothstep(-.34, 0., hz);
    col = vec3(.008,.018,.04) + vec3(.07,.15,.25) * floor(smoothstep(.35, .8, cl) * 4. * (.35 + lit) + by) / 4.;
    vec2 town = floor(g * vec2(11., 4.5));
    col += vec3(1.,.62,.25) * step(.94, hash2(town)) * step(cl, .52) * step(.5, fbm3(vec3(way * 6.5, town.y * .028))) * .7 * smoothstep(-.30, -.10, hz);
  }
  float air = hz < 0. ? exp(hz * 34.) : exp(-hz * 20.);
  col += mix(vec3(.10,.30,.75), vec3(.55,.85,1.), smoothstep(.55, 1., air)) * floor(air * 7. + by) / 7. * .8;
  return col;
}`,
  },
  storm: {
    label: 'FIRE LINE',
    glsl: /* glsl */ `
vec3 bg_storm(vec2 frag, vec3 ro, vec3 rd, float by){
  vec2 uv = (frag - uRes * .5) / uRes.y;
  float turn = atan(uCamF.x, uCamF.z) - uv.x * .9, tilt = uv.y + uCamF.y * .7;
  vec3 col = mix(vec3(.34,.09,.025), vec3(.012,.012,.03), floor(smoothstep(-.3, .5, tilt) * 7. + by) / 7.);
  // Banks of cloud, far to near, each with a burning edge.
  for (int i = 0; i < 5; i++) {
    float k = float(i), a = turn + uTime * .003 * (k + 1.);
    vec3 at = vec3(cos(a), sin(a), 0.) * (1.8 + k * .8) + k * 13.;
    float d = .36 - k * .16 + (fbm3(at) - .5) * .75 + (fbm3(at * 5. + uTime * .02) - .5) * .13 - tilt;
    if (d < 0.) continue;
    float billow = fbm3(vec3(at.xy * 3.5, d * 7. + k)), lit = exp(-d * 9.) * .75 + smoothstep(.52, .8, billow) * .3;
    col = mix(vec3(.05,.03,.045), vec3(.012,.012,.022), k / 4.);
    col += vec3(.62,.19,.05) * floor(lit * 5. + by) / 5. * (.42 - k * .06);
    col += vec3(1.,.42,.12) * step(d, 1.4 / uRes.y) * (.62 - k * .1);
  }
  // Embers.
  vec2 q = vec2(frag.x + sin(uTime + frag.y * .05) * 3., frag.y - uTime * 22.), cell = floor(q / 17.);
  if (hash2(cell) > .93 && distance(q, (cell + .2 + .6 * hash2(cell + 5.)) * 17.) < .9) col += vec3(1.,.45,.12) * smoothstep(.45, -.5, uv.y);
  return col;
}`,
  },
  signal: {
    label: 'SIGNAL NOISE',
    glsl: /* glsl */ `
vec3 bg_signal(vec2 frag, vec3 ro, vec3 rd, float by){
  vec2 g = floor(frag / vec2(4., 6.));
  float sp = .5 + hash1(g.x) * 2.2;
  float head = fract(hash1(g.x * 1.7) + uTime * .06 * sp - g.y / 80.);
  vec2 k = floor(mod(frag, vec2(4., 6.)));
  float on = step(.5, hash2(k + g * 7. + floor(uTime * 2. + hash2(g) * 9.))) * step(k.x, 2.) * step(k.y, 4.);
  float fade = pow(1. - head, 9.);
  vec2 uv = (frag - uRes * .5) / uRes.y;
  vec3 col = uAccent * on * fade * .55 * smoothstep(.1, .75, abs(uv.x));
  col += uAccent * step(fract(frag.y / uRes.y - uTime * .07), .008) * .12;
  return col + deck(ro, rd, by);
}`,
  },
  black: { label: 'DEAD BLACK', glsl: /* glsl */ `vec3 bg_black(vec2 frag, vec3 ro, vec3 rd, float by){ return vec3(0.); }` },
};

/** Holographic deck shared by the backdrops that have a floor. */
const DECK = /* glsl */ `
vec3 deck(vec3 ro, vec3 rd, float by){
  if (uFloorOn < .01 || rd.y > -.012) return vec3(0.);
  float t = (uFloor - ro.y) / rd.y;
  if (t < 0.) return vec3(0.);
  vec3 p = ro + rd * t;
  float px = 2. * uHalf.y / uRes.y * (uOrtho > .5 ? 1. : dot(rd * t, uCamF));
  float w = px * .55, wy = w / max(.2, -rd.y);
  float r = length(p.xz), S = uScale, R = uRing, cell = uCell;
  float fade = smoothstep(max(S * 2.1, R * 2.), S * .5, r) * uFloorOn;
  vec2 g = abs(fract(p.xz / cell + .5) - .5) * cell;
  float grid = max(step(g.x, w), step(g.y, wy)) * smoothstep(2.5, 6., cell / max(px, wy)); // too fine to draw far away
  vec2 g4 = abs(fract(p.xz / (cell * 8.) + .5) - .5) * cell * 8.;
  float major = max(step(g4.x, w), step(g4.y, wy));
  float an = atan(p.x, p.z) - uTurn;
  float ring = step(abs(r - R), wy) + step(abs(r - R * 1.045), wy * 1.6) * step(.7, fract(an / 6.2832 * 120.));
  ring += step(abs(r - R * 1.22), wy * 1.2) * step(.62, fract(an / 6.2832 * 8. + .1));
  float sh = floorShadow(p);
  float pulse = smoothstep(.06, 0., abs(fract(r / (S * 1.6) - uTime * .12) - .5) - .44);
  vec3 col = uAccent * (grid * .06 + major * .13 + min(ring, 1.) * .42 + pulse * grid * .14) * fade;
  float pool = exp(-r * r / (S * S * .22));
  col += uAccent * floor(pool * 3. * sh + by) / 3. * .075 * uFloorOn;
  return col * mix(.18, 1., sh);
}
`;

export function backgroundGlsl() {
  const ids = Object.keys(BACKGROUNDS);
  return `${DECK}\n${ids.map((k) => BACKGROUNDS[k]!.glsl).join('\n')}
vec3 background(vec2 frag, vec3 ro, vec3 rd, float by){
  ${ids.map((k, i) => `if (uBg == ${i}) return bg_${k}(frag, ro, rd, by);`).join('\n  ')}
  return vec3(0.);
}`;
}

/* --------------------------------------- post ------------------------------------- */

/** Extracts what should bloom: anything brighter than display white, plus emissive hulls. */
export const BRIGHT_FRAG = /* glsl */ `
precision highp float;
in vec2 vUv; out vec4 o; uniform sampler2D tSrc; uniform float uKnee;
void main(){ vec3 c = texture(tSrc, vUv).rgb; float m = max(c.r, max(c.g, c.b)); o = vec4(c * smoothstep(uKnee, uKnee + .5, m), 1.); }`;

export const BLUR_FRAG = /* glsl */ `
precision highp float;
in vec2 vUv; out vec4 o; uniform sampler2D tSrc; uniform vec2 uDir;
void main(){
  vec3 c = texture(tSrc, vUv).rgb * .227;
  c += (texture(tSrc, vUv + uDir * 1.385).rgb + texture(tSrc, vUv - uDir * 1.385).rgb) * .316;
  c += (texture(tSrc, vUv + uDir * 3.231).rgb + texture(tSrc, vUv - uDir * 3.231).rgb) * .0703;
  o = vec4(c, 1.);
}`;

/** Adds bloom, then crushes everything to a small number of dithered levels. */
export const GRADE_FRAG = /* glsl */ `
${COMMON}
in vec2 vUv; out vec4 o;
uniform sampler2D tSrc, tB0, tB1, tB2; uniform vec2 uRes;
uniform float uBloom, uLevels, uContrast, uSaturation; uniform int uMode;
uniform vec3 uPal[16]; uniform int uPalN; uniform vec3 uTint;
void main(){
  vec3 c = texelFetch(tSrc, ivec2(gl_FragCoord.xy), 0).rgb;
  vec3 b = texture(tB0, vUv).rgb * .55 + texture(tB1, vUv).rgb * .5 + texture(tB2, vUv).rgb * .55;
  c += b * uBloom;
  float by = bayer4(gl_FragCoord.xy) - .5;
  c = 1. - exp(-c * 1.18);          // soft shoulder so glow never clips flat
  c = c / (1. - exp(-1.18));
  float l = dot(c, vec3(.299, .587, .114));
  c = mix(vec3(l), c, uSaturation);
  c = clamp((c - .5) * uContrast + .5, 0., 1.);
  if (uMode == 1) {
    vec3 q = c + by * .16; float best = 1e9; vec3 pick = vec3(0.);
    for (int i = 0; i < uPalN; i++) { vec3 d = q - uPal[i]; float k = dot(d * d, vec3(.35, .5, .25)); if (k < best) { best = k; pick = uPal[i]; } }
    c = pick;
  } else {
    if (uMode == 2) { float m = floor(l * uContrast * 6. + by * .9 + .5) / 6.; c = mix(vec3(.004,.012,.008), uTint, clamp(m, 0., 1.)); }
    c = floor(c * uLevels + by + .5) / uLevels;
  }
  o = vec4(clamp(c, 0., 1.), 1.);
}`;

/** Nearest-neighbour upscale to the real canvas, with optional tube and film artefacts. */
export const PRESENT_FRAG = /* glsl */ `
${COMMON}
in vec2 vUv; out vec4 o;
uniform sampler2D tSrc; uniform vec2 uRes, uView, uOut, uSub; uniform float uScan, uGrain, uChroma, uVignette, uTime, uCurve;
vec3 at(vec2 uv){
  if (any(lessThan(uv, vec2(0.))) || any(greaterThan(uv, vec2(1.)))) return vec3(0.);
  return texelFetch(tSrc, clamp(ivec2(floor(uv * uView + uSub)), ivec2(0), ivec2(uRes) - 1), 0).rgb;
}
void main(){
  vec2 uv = vUv, c = uv - .5;
  uv = .5 + c * (1. + dot(c, c) * uCurve * .18);
  float ca = uChroma * dot(c, c) * 3.2 / uRes.x;
  vec3 col = vec3(at(uv + vec2(ca, 0.)).r, at(uv).g, at(uv - vec2(ca, 0.)).b);
  float row = fract(uv.y * uView.y + uSub.y);
  col *= 1. - uScan * .42 * smoothstep(.55, 1., abs(row - .5) * 2.) * (1. - .45 * max(col.r, max(col.g, col.b)));
  float g = hash2(floor(gl_FragCoord.xy / max(1., uOut.y / 900.)) + floor(uTime * 18.) * 17.3) - .5;
  col += g * uGrain * (.05 + .05 * (1. - dot(col, vec3(.33))));
  col *= 1. - uVignette * smoothstep(.25, .95, dot(c, c) * 2.1);
  o = vec4(col, 1.);
}`;
