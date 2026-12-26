const KEY = 'mechamecha.playground.';

export function recall<T>(name: string, or: T): T {
  try { const t = localStorage.getItem(KEY + name); return t === null ? or : (JSON.parse(t) as T); } catch { return or; }
}
/** Storage can be full or forbidden. The game goes on without it. */
export function keep(name: string, value: unknown) { try { localStorage.setItem(KEY + name, JSON.stringify(value)); } catch { /* see above */ } }

/** Tells the server that it is the same person again after the line broke or the page was loaded anew. Every tab has its own, so two tabs are two players. */
export function sessionKey(): string {
  const make = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');
  try { const k = sessionStorage.getItem(`${KEY}key`) ?? make(); sessionStorage.setItem(`${KEY}key`, k); return k; } catch { return make(); }
}
