/** What the sky of a world can do to whoever is under it. The server decides when, see `server/weather.ts`. */
export type Hazard = 'acid' | 'sand' | 'bolts' | 'meteors' | 'blizzard' | 'ash' | 'flare' | 'spores' | 'gale';

export interface HazardSpec {
  name: string;
  jp: string;
  /** What to do about it, in a line. */
  advice: string;
  /** Share of the hull that is lost per second out in the open, and how high up that still counts. */
  burn: number;
  /** Metres per second that the wind takes everybody along with. */
  wind: number;
  /** Energy comes back this much slower, or faster. */
  charge: number;
  /** How far one can still see, 0..1. */
  sight: number;
  /** Colour of the storm and how dark it gets. */
  color: string;
  dark: number;
  /** What comes down: how it looks, and how much of it. */
  fall: 'rain' | 'snow' | 'dust' | 'ash' | 'mote' | 'none';
  /** Things that strike the ground: seconds between two of them, how wide, and how hard. */
  strike?: { every: number; r: number; damage: number; warn: number; kind: 'bolt' | 'meteor' | 'bomb' };
}

export const HAZARDS: Record<Hazard, HazardSpec> = {
  acid: { name: 'ACID RAIN', jp: '酸性雨', advice: 'It eats the hull. Get under a roof, or stay close to a wall', burn: 0.006, wind: 2, charge: 1, sight: 0.6, color: '#a8c040', dark: 0.35, fall: 'rain' },
  sand: { name: 'SANDSTORM', jp: '砂嵐', advice: 'You cannot see far, and neither can they', burn: 0.0015, wind: 9, charge: 0.75, sight: 0.32, color: '#c88a50', dark: 0.3, fall: 'dust' },
  bolts: { name: 'LIGHTNING STORM', jp: '雷雨', advice: 'It strikes where the ground lights up', burn: 0, wind: 4, charge: 1.35, sight: 0.65, color: '#5a6a8a', dark: 0.5, fall: 'rain', strike: { every: 1.5, r: 6.5, damage: 95, warn: 0.9, kind: 'bolt' } },
  meteors: { name: 'METEOR SHOWER', jp: '流星雨', advice: 'Watch the ground for the rings', burn: 0, wind: 0, charge: 1, sight: 1, color: '#ff8a4a', dark: 0, fall: 'none', strike: { every: 2.1, r: 11, damage: 130, warn: 1.7, kind: 'meteor' } },
  blizzard: { name: 'BLIZZARD', jp: '吹雪', advice: 'The cold slows the reactor. Keep moving', burn: 0.001, wind: 8, charge: 0.6, sight: 0.34, color: '#c8dcec', dark: 0.1, fall: 'snow' },
  ash: { name: 'ERUPTION', jp: '噴火', advice: 'Lava bombs. Watch the ground for the rings', burn: 0.0015, wind: 2, charge: 0.9, sight: 0.45, color: '#4a2c28', dark: 0.45, fall: 'ash', strike: { every: 1.8, r: 9, damage: 115, warn: 1.5, kind: 'bomb' } },
  flare: { name: 'SOLAR FLARE', jp: '太陽嵐', advice: 'Radiation. Stay in the shade of something big', burn: 0.0075, wind: 0, charge: 1.5, sight: 1, color: '#ffd0a0', dark: -0.25, fall: 'none' },
  spores: { name: 'SPORE BLOOM', jp: '胞子嵐', advice: 'They grow on the hull. Fly above them, or shake them off with a dash', burn: 0.0045, wind: 1, charge: 0.85, sight: 0.5, color: '#b070c8', dark: 0.12, fall: 'mote' },
  gale: { name: 'HURRICANE', jp: '大嵐', advice: 'The wind takes along whatever is in the air', burn: 0, wind: 17, charge: 1, sight: 0.55, color: '#5a7888', dark: 0.35, fall: 'rain' },
};
