import type { Livery, Slot } from '#engine';

const base = { pattern: 'none', patternAmount: 0.5, circuit: 0.4, wear: 0.2, grime: 0.35, shadow: '#141a42' } as const;
const make = (name: string, colors: Partial<Record<Slot, string>>, extra: Partial<Livery> = {}) => ({ name, livery: { ...base, colors, ...extra } as Livery });

/** Add an entry and it shows up in PAINT and in the randomiser. */
export const liveries: { name: string; livery: Livery }[] = [
  make('TARTARUS BLUE', { primary: '#364c7a', secondary: '#232d48', tertiary: '#5d6f94', white: '#aebbd2', trim: '#d6e1f5', frame: '#262b38', joint: '#6d7788', gold: '#a5895a', glow: '#5cd0ff', energy: '#a9ecff', heat: '#ff9440', hazard: '#e0452f' }),
  make('ORBITAL WHITE', { primary: '#c3c8cf', secondary: '#7e8795', tertiary: '#9c5046', white: '#eef0f2', trim: '#d95f3b', frame: '#3b404b', glow: '#7fe3ff', energy: '#c9f5ff', heat: '#6fb4ff' }, { grime: 0.5, shadow: '#1c2450' }),
  make('IRON CROSS', { primary: '#4c4f55', secondary: '#2a2b31', tertiary: '#7a2d2d', white: '#a9a9a6', trim: '#c9b27a', frame: '#1f2026', glow: '#ff4a3a', energy: '#ff9e70', heat: '#ff6a33' }, { wear: 0.4, grime: 0.6, shadow: '#1a1233' }),
  make('RUST BELT', { primary: '#8a5637', secondary: '#4a3a34', tertiary: '#6f7a72', white: '#c2b49c', trim: '#dca24e', frame: '#2d2826', glow: '#ffb03a', energy: '#ffd98a', heat: '#ff7429' }, { wear: 0.85, grime: 0.95, circuit: 0, shadow: '#22163a' }),
  make('JADE EMPEROR', { primary: '#2f6b5a', secondary: '#1c2f33', tertiary: '#b08a3e', white: '#cfd9c8', trim: '#e6c465', gold: '#d6a83f', frame: '#1c2326', glow: '#5dffb0', energy: '#c8ffd9', heat: '#ffbe55' }, { circuit: 0.7, shadow: '#0f1c44' }),
  make('BLOOD MOON', { primary: '#7a1f2c', secondary: '#241a26', tertiary: '#b9a48a', white: '#d8c9b8', trim: '#eccb8a', frame: '#1b171f', glow: '#ff5a5a', energy: '#ffb0a0', heat: '#ff5a2a' }, { shadow: '#1d0f3a' }),
  make('ABYSSAL', { primary: '#22243a', secondary: '#12131f', tertiary: '#3e3566', white: '#7f82a8', trim: '#a58bff', frame: '#0f1018', glow: '#b06bff', energy: '#e3c2ff', heat: '#8f7bff' }, { circuit: 1, wear: 0.05, shadow: '#150b38' }),
  make('ARCTIC SPLINTER', { primary: '#a9b8c4', secondary: '#4f6478', tertiary: '#dfe8ec', white: '#ffffff', trim: '#2f3f52', frame: '#2c3440', glow: '#46ffd8', energy: '#b8fff0', heat: '#ff9d5c' }, { pattern: 'splinter', patternAmount: 0.55, shadow: '#1f2c5a' }),
  make('CONTRACTOR', { primary: '#c08a2e', secondary: '#34363c', tertiary: '#83888f', white: '#dcd8cc', trim: '#f2ead2', frame: '#26272c', glow: '#ffe45a', energy: '#fff2a8', heat: '#ff8330' }, { pattern: 'bands', patternAmount: 0.25, wear: 0.6, grime: 0.6, circuit: 0, shadow: '#2a1838' }),
];
