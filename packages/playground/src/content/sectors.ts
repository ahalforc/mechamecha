import type { Livery, Slot } from '#engine';
import { cities, type City } from './cities.ts';

/** One of the eight big cities of Terra: its map, and the colours of its houses. The land and the sky belong to the planet. */
export interface Sector {
  id: string;
  name: string;
  jp: string;
  city: City;
  /** Share of the windows with a light behind them. */
  lit: number;
  /** What bare ground looks like: level, on a hill, and where it is too steep for anything to grow. */
  soil: readonly [level: Slot, hill: Slot, steep: Slot];
  town: Livery;
}

type Paint = Partial<Record<Slot, string>>;
/** What is on walls and roofs. `trim` is every tree. */
const walls = (glow: string, shadow: string, paint: Paint): Livery => ({ colors: { dark: '#141318', glow, energy: glow, light: '#ffc56e', heat: '#ff7a35', hazard: '#b5492c', ...paint }, pattern: 'none', patternAmount: 0, circuit: 0, wear: 0.15, grime: 0.4, shadow });

export const sectors: Sector[] = [
  {
    id: 'tokyo', name: 'TOKYO', jp: '東京', city: cities.tokyo, lit: 0.42, soil: ['primary', 'trim', 'secondary'],
    town: walls('#ff5fb0', '#14103c', { primary: '#6f7486', secondary: '#33384e', tertiary: '#8f8b98', white: '#bfbbc8', trim: '#3f6a4c', frame: '#252733', joint: '#5d6070', steel: '#70849c', gold: '#a88a52', glass: '#1c2942', energy: '#5fdcff', hazard: '#d8432f' }),
  },
  {
    id: 'newyork', name: 'NEW YORK', jp: '紐育', city: cities.newyork, lit: 0.24, soil: ['primary', 'tertiary', 'secondary'],
    town: walls('#ffb04a', '#1d1640', { primary: '#8c503b', secondary: '#4b3c3a', tertiary: '#b59c7e', white: '#b9ae9b', trim: '#5f6e42', frame: '#2f2d35', joint: '#7a746f', steel: '#8b9cab', gold: '#b8924e', glass: '#2b4058', light: '#ffd58a', hazard: '#a2432e' }),
  },
  {
    id: 'paris', name: 'PARIS', jp: '巴里', city: cities.paris, lit: 0.26, soil: ['primary', 'trim', 'secondary'],
    town: walls('#ffcf7a', '#1b1a4a', { primary: '#b59d7c', secondary: '#4e5b72', tertiary: '#c3b08f', white: '#d9cdb4', trim: '#4f6e46', frame: '#3b4254', joint: '#90897e', steel: '#7c8aa0', gold: '#9a7748', glass: '#2d3c58', hazard: '#a85a40' }),
  },
  {
    id: 'sanfrancisco', name: 'SAN FRANCISCO', jp: '桑港', city: cities.sanfrancisco, lit: 0.12, soil: ['primary', 'tertiary', 'secondary'],
    town: walls('#ffd98a', '#2b3260', { primary: '#bd786c', secondary: '#5d5864', tertiary: '#8ea7b8', white: '#dfd9ce', trim: '#648a62', frame: '#454751', joint: '#8d8b88', steel: '#93a6b4', gold: '#d8b264', glass: '#31485e', hazard: '#c8452c' }),
  },
  {
    id: 'hongkong', name: 'HONG KONG', jp: '香港', city: cities.hongkong, lit: 0.5, soil: ['primary', 'trim', 'secondary'],
    town: walls('#46ffd0', '#08163c', { primary: '#73807f', secondary: '#33444c', tertiary: '#9a9a8c', white: '#b8c4c0', trim: '#33684a', frame: '#1f2a2e', joint: '#57666a', steel: '#6a8c98', gold: '#b09a5a', glass: '#17303a', energy: '#ff5f8a', hazard: '#d24a38' }),
  },
  {
    id: 'london', name: 'LONDON', jp: '倫敦', city: cities.london, lit: 0.3, soil: ['primary', 'trim', 'secondary'],
    town: walls('#ffd27a', '#1b2244', { primary: '#84503f', secondary: '#454853', tertiary: '#a5a093', white: '#c4c2b8', trim: '#4d6b45', frame: '#33363f', joint: '#777a7e', steel: '#7f929c', gold: '#ad925c', glass: '#2c3d48', hazard: '#a63a2e' }),
  },
  {
    id: 'rio', name: 'RIO DE JANEIRO', jp: '里約', city: cities.rio, lit: 0.26, soil: ['primary', 'trim', 'secondary'],
    town: walls('#ffe05a', '#1f1046', { primary: '#c06a4c', secondary: '#5a4450', tertiary: '#c4a888', white: '#dccfba', trim: '#3a7044', frame: '#34303a', joint: '#857a74', steel: '#8398a4', gold: '#dca850', glass: '#2a4256', energy: '#5fe0c8', hazard: '#c2452f' }),
  },
  {
    id: 'cairo', name: 'CAIRO', jp: '開羅', city: cities.cairo, lit: 0.14, soil: ['tertiary', 'gold', 'secondary'],
    town: walls('#ffcf6a', '#33204a', { primary: '#a57c56', secondary: '#6d5446', tertiary: '#c4a67c', white: '#d6c4a0', trim: '#5f7a42', frame: '#55483f', joint: '#a08c70', steel: '#8a9390', gold: '#cda566', glass: '#4a4038', hazard: '#a85436' }),
  },
];
