import { seeded } from '#engine';

/** Names for kaiju that nobody has met yet. The same seed always gives the same name. */
const FRONT = ['GO', 'RHA', 'KAI', 'MOR', 'ZE', 'BARA', 'ANGU', 'DORO', 'VAR', 'KUMO', 'SHIO', 'TETSU', 'ORO', 'HAKU', 'GANE', 'URA', 'YAMA', 'NUE', 'OKU', 'TAGA'];
const MIDDLE = ['', '', '', 'RA', 'DO', 'MI', 'ZU', 'GI', 'NO'];
const BACK = ['RON', 'GON', 'THOR', 'DRAH', 'MATH', 'GIRAS', 'NOKE', 'RAX', 'BARU', 'ZILLAH', 'MOTH', 'KETH', 'GAMI', 'TROS', 'DAI'];
const TITLE = ['TIDEBREAKER', 'EATER OF BRIDGES', 'THE LONG SHADOW', 'WHO SLEPT UNDER THE BAY', 'SECOND OF ITS NAME', 'THE UNPAID DEBT', 'MOTHER OF AFTERSHOCKS', 'LIGHTHOUSE THIEF', 'THE SLOW FIRE', 'NINTH WAVE', 'WIDOW OF THE STRAIT', 'THE THING FROM PIER 40', 'ENDER OF COMMUTES', 'CROWN OF SALT', 'THE BLACK HARVEST', 'KEEPER OF THE TRENCH'];

export function kaijuName(seed: string): { name: string; title: string } {
  const rng = seeded(`name:${seed}`), pick = (xs: readonly string[]) => xs[Math.floor(rng() * xs.length)]!;
  return { name: pick(FRONT) + pick(MIDDLE) + pick(BACK), title: pick(TITLE) };
}
