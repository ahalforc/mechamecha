type Child = Node | string | number | false | null | undefined | readonly Child[];
type Props<K extends keyof HTMLElementTagNameMap> = Partial<Omit<HTMLElementTagNameMap[K], 'style' | 'children'>> & {
  class?: string;
  style?: string;
  data?: Record<string, string>;
  [aria: `aria-${string}`]: string;
};

/** Terse element helper: h('button', { class: 'x', onclick }, 'label'). */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props<K> = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined) continue;
    if (k === 'class') el.className = v as string;
    else if (k === 'style') el.style.cssText = v as string;
    else if (k === 'data') Object.assign(el.dataset, v);
    else if (k.startsWith('aria-')) el.setAttribute(k, v as string);
    else (el as unknown as Record<string, unknown>)[k] = v;
  }
  const add = (c: Child) => {
    if (Array.isArray(c)) c.forEach(add);
    else if (c !== false && c !== null && c !== undefined) el.append(c instanceof Node ? c : String(c));
  };
  children.forEach(add);
  return el;
}

export interface SliderOpts {
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  format?: (v: number) => string;
  /** Adds a reset button, visible once the value was `changed`. `run` returns the value to go back to. */
  reset?: { changed: boolean; run(): number };
  set(v: number): void;
}

const short = (v: number) => (Math.abs(v) >= 100 || Number.isInteger(v) ? String(Math.round(v)) : v.toFixed(2));

export function slider(o: SliderOpts) {
  const fmt = o.format ?? short, within = (v: number) => Math.min(o.max, Math.max(o.min, v));
  const out = h('output', {}, fmt(within(o.value)));
  const input = h('input', { type: 'range', min: String(o.min), max: String(o.max), step: String(o.step), 'aria-label': o.label });
  input.value = String(o.value);
  const paint = () => input.style.setProperty('--f', `${((Number(input.value) - o.min) / (o.max - o.min || 1)) * 100}%`);
  paint();
  const { reset } = o;
  const back = reset && h('button', { class: 'tiny', title: 'Reset', 'aria-label': `Reset ${o.label}`, hidden: !reset.changed }, '×');
  const show = (v: number) => { input.value = String(v); out.textContent = fmt(within(v)); paint(); };
  input.oninput = () => { const v = Number(input.value); out.textContent = fmt(v); paint(); if (back) back.hidden = false; o.set(v); };
  if (back) back.onclick = () => { show(reset.run()); back.hidden = true; };
  return h('div', { class: 'field' }, h('label', {}, o.label), out, back, input);
}

export function toggleField(label: string, value: boolean, set: (v: boolean) => void) {
  const btn = h('button', { class: `switch ${value ? 'on' : ''}`, role: 'switch', 'aria-checked': String(value), 'aria-label': label }, value ? 'ON' : 'OFF');
  btn.onclick = () => {
    const v = !btn.classList.contains('on');
    btn.classList.toggle('on', v);
    btn.textContent = v ? 'ON' : 'OFF';
    btn.setAttribute('aria-checked', String(v));
    set(v);
  };
  return h('div', { class: 'field inline' }, h('label', {}, label), btn);
}

export function choiceField(label: string, options: readonly (readonly [id: string, text: string])[], value: string, set: (v: string) => void) {
  const row = h('div', { class: 'chips' });
  for (const [id, text] of options) {
    const b = h('button', { class: id === value ? 'chip on' : 'chip' }, text);
    b.onclick = () => { row.querySelectorAll('.on').forEach((e) => e.classList.remove('on')); b.classList.add('on'); set(id); };
    row.append(b);
  }
  return h('div', { class: 'field stack' }, h('label', {}, label), row);
}

/** A canvas can only be in one place, so pictures from the cache are copied. */
export function copyCanvas(src: HTMLCanvasElement) {
  const c = h('canvas', { width: src.width, height: src.height });
  c.getContext('2d')!.drawImage(src, 0, 0);
  return c;
}

/** Runs a redraw of `box` and puts keyboard focus back on the control that had it. */
export function keepFocus(box: HTMLElement, redraw: () => void) {
  const controls = () => [...box.querySelectorAll<HTMLElement>('button, input')];
  const i = controls().indexOf(document.activeElement as HTMLElement);
  redraw();
  if (i >= 0) controls()[i]?.focus({ preventScroll: true });
}

/** Lifts a colour until it is readable on black. */
export function legible(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  let c = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  for (let i = 0; i < 12 && 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]! < 125; i++) c = c.map((x) => x + (255 - x) * 0.12);
  return `rgb(${c.map(Math.round).join(',')})`;
}
