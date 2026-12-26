import '@fontsource/dotgothic16/400.css';
import '@fontsource/silkscreen/400.css';
import './ui/style.css';
import { h } from './engine/ui/dom.ts';
import { Game, type Mode } from './game/game.ts';
import { Pace, Strain } from './game/pace.ts';
import { NAME_LENGTH, cleanName } from './net/protocol.ts';
import { Hangar } from './ui/hangar.ts';
import { Hud } from './ui/hud.ts';
import { keep, recall, sessionKey } from './ui/store.ts';

const app = document.getElementById('app')!, canvas = h('canvas', { 'aria-label': 'The game' });
const root = h('div', { class: 'game' }, canvas);
app.append(root);

let game: Game;
try { game = new Game(canvas, sessionKey()); } catch (e) {
  root.append(h('div', { class: 'veil' }, h('div', { class: 'sheet lost panel' }, h('h2', {}, 'NO START'), h('p', {}, (e as Error).message))));
  throw e;
}
const launch = () => { paintAccent(); hud.begin(accent()); game.launch(); };
const hud = new Hud(game), hangar = new Hangar(game, launch), veil = h('div', { class: 'veil', hidden: true }), line = h('div', { class: 'line-lost', role: 'status', hidden: true }), wipe = h('div', { class: 'wipe' });
root.append(hud.glass, hud.el, hangar.el, veil, wipe, line);
game.sound.muted = recall('muted', false);
game.input.sensitivity = recall('sensitivity', 0.0024);

/** How often and how finely to draw. Left alone, that depends on the computer. */
const pace = new Pace(), strain = new Strain(), { software } = game.view;
const RATES = [60, 30, 0], DETAILS = ['auto', 'full', 'simple'] as const;
let rate = recall<number | null>('rate', null), detail = recall<(typeof DETAILS)[number]>('detail', 'auto'), tired = software;
if (!DETAILS.includes(detail)) detail = 'auto';
if (rate !== null && !RATES.includes(rate)) rate = null;
const settle = () => { game.view.simple = detail === 'simple' || (detail === 'auto' && tired); };
settle();
const NO_CARD = 'This browser is not using your graphics card, so the processor has to paint every pixel. It will be slow and run hot. Look for "hardware acceleration" or "graphics acceleration" in the settings of the browser, turn it on and restart the browser.';

/** The interface glows like the machine it belongs to. Dark colours are lifted until they can be read. */
function accent() {
  const c = game.pilot.coat.color('glow'), light = c.x * 0.3 + c.y * 0.59 + c.z * 0.11, k = Math.max(0, 0.5 - light);
  return `rgb(${c.toArray().map((v) => Math.round((v + (1 - v) * k) * 255)).join(' ')})`;
}
const paintAccent = () => root.style.setProperty('--accent', accent());

/** The first thing anybody sees: the battle, and a line for a name. */
function joinSheet() {
  const field = h('input', { type: 'text', maxLength: NAME_LENGTH, value: recall('name', ''), placeholder: 'YOUR NAME', 'aria-label': 'Your name', spellcheck: false });
  const go = h('button', { type: 'submit', class: 'launch' }, 'JOIN THE BATTLE');
  const form = h('form', { class: 'sheet join panel' }, h('h2', {}, 'PLAYGROUND'), h('p', {}, 'One battle, and everybody is in it. Bring a mech, an exo, a ship or a swarm. Every fifth wave something very large turns up.'), field, go, software && h('p', { class: 'hint slow' }, NO_CARD));
  form.onsubmit = (e) => { e.preventDefault(); const name = cleanName(field.value); if (!name) { field.focus(); return; } keep('name', name); game.enter(name); };
  return form;
}

function menuSheet() {
  const out = h('output', {}, String(Math.round(game.input.sensitivity * 1e4))), range = h('input', { type: 'range', min: '6', max: '70', value: String(Math.round(game.input.sensitivity * 1e4)), 'aria-label': 'Mouse speed' });
  const paint = () => range.style.setProperty('--f', `${((Number(range.value) - 6) / 64) * 100}%`);
  paint();
  range.oninput = () => { paint(); out.textContent = range.value; game.input.sensitivity = Number(range.value) / 1e4; keep('sensitivity', game.input.sensitivity); };
  const mute = h('button', { class: 'btn' }, game.sound.muted ? 'OFF' : 'ON');
  mute.onclick = () => { game.sound.mute(); mute.textContent = game.sound.muted ? 'OFF' : 'ON'; };
  const rateIs = () => ({ 0: 'NO LIMIT', 30: '30 FPS', 60: '60 FPS' })[rate ?? (software ? 30 : 60)]!, often = h('button', { class: 'btn' }, rateIs());
  often.onclick = () => { rate = RATES[(RATES.indexOf(rate ?? (software ? 30 : 60)) + 1) % RATES.length]!; keep('rate', rate); often.textContent = rateIs(); };
  const detailIs = () => (detail === 'auto' ? `AUTO: ${game.view.simple ? 'SIMPLE' : 'FULL'}` : detail.toUpperCase()), fine = h('button', { class: 'btn' }, detailIs());
  fine.onclick = () => { detail = DETAILS[(DETAILS.indexOf(detail) + 1) % DETAILS.length]!; keep('detail', detail); settle(); fine.textContent = detailIs(); };
  return h('div', { class: 'sheet wide panel' }, h('h2', {}, 'MENU'), h('p', {}, 'The battle does not wait. Your machine is still out there.'), hud.table(),
    h('label', { class: 'set' }, h('span', {}, 'Mouse speed'), out, range), h('div', { class: 'set' }, h('span', {}, 'Sound'), mute),
    h('div', { class: 'set' }, h('span', {}, 'Frame rate'), often), h('div', { class: 'set' }, h('span', {}, 'Detail'), fine), software && h('p', { class: 'hint slow' }, NO_CARD),
    h('div', { class: 'choices' }, h('button', { onclick: () => game.resume() }, 'BACK TO THE FIGHT'), h('button', { onclick: () => game.toHangar() }, 'CHANGE MACHINE')));
}

/** Seconds before somebody who was shot down can launch again. Long enough to hurt a little. */
const WAIT = 3;
let again: HTMLButtonElement | null = null;
function lostSheet() {
  again = h('button', { onclick: launch, disabled: true }, 'LAUNCH AGAIN');
  return h('div', { class: 'sheet lost panel' }, h('h2', {}, 'SIGNAL LOST'), h('p', {}, `${game.pilot.bp.name || 'The machine'} is gone. Your score is not.`),
    h('div', { class: 'choices' }, again, h('button', { onclick: () => game.toHangar() }, 'CHANGE MACHINE')), h('p', { class: 'hint' }, h('kbd', {}, 'SPACE'), ' launch again  ', h('kbd', {}, 'B'), ' change machine'));
}

game.onBanner = (title, sub, kind) => { if (game.mode !== 'join' && game.mode !== 'hangar') hud.say(title, sub, kind); };
game.onNews = (text, kind) => hud.tell(text, kind);
game.onFront = () => { if (game.mode === 'join') return; wipe.classList.remove('go'); void wipe.offsetWidth; wipe.classList.add('go'); };
const SHEETS: Partial<Record<Mode, () => HTMLElement>> = { join: joinSheet, menu: menuSheet, down: lostSheet };
game.onMode = (m) => {
  hangar.el.hidden = m !== 'hangar';
  hud.el.hidden = m === 'hangar' || m === 'join';
  hud.el.classList.toggle('behind', m === 'menu' || m === 'down');
  const sheet = SHEETS[m]?.();
  veil.hidden = !sheet;
  veil.className = `veil ${m}`;
  veil.replaceChildren(...(sheet ? [sheet] : []));
  if (m === 'hangar') { hangar.refresh(); paintAccent(); }
  if (m !== 'fight') hud.clear();
  keep('muted', game.sound.muted);
  if (m === 'menu') veil.querySelector<HTMLElement>('.choices button')?.focus({ preventScroll: true });
  if (m === 'join') veil.querySelector('input')?.focus({ preventScroll: true });
};
game.onLine = (open, why) => {
  line.hidden = open;
  line.replaceChildren(why === 'full' ? 'The battle is full.' : why === 'version' ? 'There is a newer version of this page.' : 'The line to the battle is down. Trying again.');
  if (why) line.append(h('button', { class: 'btn', onclick: () => (why === 'version' ? location.reload() : game.link.retry()) }, why === 'version' ? 'RELOAD' : 'TRY AGAIN'));
};
addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.code === 'Escape' && game.mode === 'menu') { game.resume(); return; }
  if (game.mode !== 'down') return;
  if (e.code === 'KeyB') game.toHangar(); else if (e.code === 'Space' && game.downFor > WAIT) { e.preventDefault(); launch(); }
});
addEventListener('blur', () => game.toMenu());

hangar.open();
paintAccent();
game.onMode('join');
game.link.connect();
// A SHARE link from an editor works here too: only the address in front of `#u=` is different.
const fromLink = () => { if (location.hash.startsWith('#u=')) { void hangar.take(location.hash).then(paintAccent); history.replaceState(null, '', location.pathname); } };
fromLink();
addEventListener('hashchange', fromLink);

let last = performance.now();
function frame(now: number) {
  requestAnimationFrame(frame);
  // Nobody plays with the window in the background, but somebody may still be watching.
  pace.most = game.mode !== 'fight' && !document.hasFocus() ? 30 : rate ?? (software ? 30 : 60);
  if (!pace.ready(now / 1000)) return;
  const gap = (now - last) / 1000, dt = Math.min(0.05, gap);
  last = now;
  if (document.hidden || (game as Game & { hold?: boolean }).hold) return;
  tick(dt);
  if (detail === 'auto' && !tired && strain.add(gap, pace.goal)) { tired = true; settle(); hud.tell('Drawing with less detail now, to keep up. The menu can change that.'); }
}
/** One frame. Separate from the loop so that a test can run it by hand. */
function tick(dt: number) {
  game.step(dt);
  if (game.mode === 'fight' || game.mode === 'menu' || game.mode === 'down') hud.update(dt);
  if (game.mode === 'hangar') hangar.watch();
  if (again && game.mode === 'down') { const left = WAIT - game.downFor; again.disabled = left > 0; again.textContent = left > 0 ? `LAUNCH AGAIN IN ${Math.ceil(left)}` : 'LAUNCH AGAIN'; }
}
requestAnimationFrame(frame);
Object.assign(window, { game, hud, hangar, tick });
