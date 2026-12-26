import type { Craft } from '../roster.ts';

const KEY = 'mechamecha.playground.';

export function recall<T>(name: string, or: T): T {
  try { const t = localStorage.getItem(KEY + name); return t === null ? or : (JSON.parse(t) as T); } catch { return or; }
}
/** Storage can be full or forbidden. The game goes on without it. */
export function keep(name: string, value: unknown) { try { localStorage.setItem(KEY + name, JSON.stringify(value)); } catch { /* see above */ } }

export interface Best { score: number; wave: number }
export const best = (craft: Craft) => recall<Best>(`best.${craft}`, { score: 0, wave: 0 });
/** Returns whether it is a new record. */
export function record(craft: Craft, score: number, wave: number) {
  const b = best(craft);
  if (score <= b.score) return false;
  keep(`best.${craft}`, { score, wave });
  return true;
}
