import { BACKGROUNDS } from '#engine';

/**
 * Backdrops of this package. Each is one GLSL function called `bg_` plus its key.
 * `frag` is the art pixel, `rd` the view ray, `by` a dither value from -0.5 to 0.5.
 * Also there: uRes, uTime, uAccent, uAccent2, uCamF (where the camera points),
 * hash1, hash2, noise3, fbm2, and deck(ro, rd, by) for the holographic floor.
 */
BACKGROUNDS.hangar = {
  label: 'HANGAR BAY',
  glsl: /* glsl */ `
vec3 bg_hangar(vec2 frag, vec3 ro, vec3 rd, float by){
  vec2 uv = (frag - uRes * .5) / uRes.y;
  float turn = atan(uCamF.x, uCamF.z) - uv.x * .8, tilt = uv.y + uCamF.y * .8;
  vec3 col = uAccent * floor(exp(-abs(tilt + .12) * 5.) * 4. + by) / 4. * .07;
  // Three rows of gantry towers, far to near.
  for (int i = 0; i < 3; i++) {
    float k = float(i), n = 40. - k * 10., u = turn * n / 6.2832 + k * .37, id = floor(u), x = abs(fract(u) - .5) * 2.;
    float wide = .34 + .2 * hash1(mod(id, n) + k * 17.), top = .5 + .3 * hash1(mod(id, n) * 3.1 + k);
    float px = n / 6.2832 * 1.6 / uRes.y * 2.;
    if (x > wide || tilt > top) continue;
    float y = tilt * (26. - k * 5.), brace = abs(abs(fract(y * .5) - .5) * 2. - x / wide);
    col = vec3(.012,.016,.022) * (1. + k * .5) + uAccent * .012;
    col += uAccent * step(wide - px, x) * (.045 + k * .022);                    // lit edge
    col += uAccent * step(brace, .07) * (.016 + k * .009);                      // cross bracing
    if (fract(y * .25) < .03 * (3. - k)) col += uAccent * .04;                  // walkways
    float lamp = hash2(vec2(mod(id, n) + k * 9., floor(y)));
    if (lamp > .93 && abs(fract(y) - .5) < .09 && x < px * 1.5) col += mix(uAccent2, vec3(1.,.75,.4), step(.94, lamp)) * (.2 + .4 * step(.5, fract(uTime * .6 + lamp * 31.)));
  }
  // Light falling from the roof.
  float shaft = smoothstep(.8, 1., sin(turn * 7. + tilt * .8)) * smoothstep(-.35, .55, tilt);
  col += uAccent * floor(shaft * 3. + by) / 3. * .035;
  return col + deck(ro, rd, by);
}`,
};
