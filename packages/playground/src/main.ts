import '@fontsource/dotgothic16/400.css';
import '@fontsource/silkscreen/400.css';
import './ui/style.css';
import { h } from './engine/ui/dom.ts';
import { Game } from './game/game.ts';
import { Hangar } from './ui/hangar.ts';
import { Hud } from './ui/hud.ts';
import { best, keep, recall, record } from './ui/store.ts';

const app = document.getElementById('app')!, canvas = h('canvas', { 'aria-label': 'The game' });
const root = h('div', { class: 'game' }, canvas);
app.append(root);

let game: Game;
try { game = new Game(canvas); } catch (e) {
  root.append(h('div', { class: 'veil' }, h('div', { class: 'sheet lost panel' }, h('h2', {}, 'NO START'), h('p', {}, (e as Error).message))));
  throw e;
}
const hud = new Hud(game), hangar = new Hangar(game, () => { paintAccent(); hud.begin(accent()); game.launch(); }), veil = h('div', { class: 'veil', hidden: true });
root.append(hud.glass, hud.el, hangar.el, veil);
game.sound.muted = recall('muted', false);
game.input.sensitivity = recall('sensitivity', 0.0024);

/** The interface glows like the machine it belongs to. Dark colours are lifted until they can be read. */
function accent() {
  const c = game.view.palette.color('glow'), light = c.x * 0.3 + c.y * 0.59 + c.z * 0.11, k = Math.max(0, 0.5 - light);
  return `rgb(${c.toArray().map((v) => Math.round((v + (1 - v) * k) * 255)).join(' ')})`;
}
const paintAccent = () => root.style.setProperty('--accent', accent());

function pauseSheet() {
  const out = h('output', {}, String(Math.round(game.input.sensitivity * 1e4))), range = h('input', { type: 'range', min: '6', max: '70', value: String(Math.round(game.input.sensitivity * 1e4)), 'aria-label': 'Mouse speed' });
  const paint = () => range.style.setProperty('--f', `${((Number(range.value) - 6) / 64) * 100}%`);
  paint();
  range.oninput = () => { paint(); out.textContent = range.value; game.input.sensitivity = Number(range.value) / 1e4; keep('sensitivity', game.input.sensitivity); };
  const mute = h('button', { class: 'btn' }, game.sound.muted ? 'OFF' : 'ON');
  mute.onclick = () => { game.sound.mute(); mute.textContent = game.sound.muted ? 'OFF' : 'ON'; };
  return h('div', { class: 'sheet panel' }, h('h2', {}, 'PAUSED'), h('p', {}, `Wave ${game.level}, ${game.score.toLocaleString('en')} points`),
    h('label', { class: 'set' }, h('span', {}, 'Mouse speed'), out, range), h('div', { class: 'set' }, h('span', {}, 'Sound'), mute),
    h('div', { class: 'choices' }, h('button', { onclick: () => game.resume() }, 'RESUME'), h('button', { onclick: () => game.toHangar() }, 'BACK TO THE HANGAR')));
}

function lostSheet() {
  const { craft } = game.pilot, isNew = record(craft, game.score, game.level), b = best(craft);
  const line = (k: string, v: string, cls = '') => [h('dt', {}, k), h('dd', { class: cls }, v)];
  return h('div', { class: 'sheet lost panel' }, h('h2', {}, 'SIGNAL LOST'), h('p', {}, `${game.pilot.bp.name || 'The machine'} went down in wave ${game.level}.`),
    h('dl', { class: 'tally' }, line('Score', game.score.toLocaleString('en'), isNew ? 'new' : ''), line('Kills', String(game.kills)), line('Best', isNew ? 'NEW RECORD' : b.score.toLocaleString('en'), isNew ? 'new' : '')),
    h('div', { class: 'choices' }, h('button', { onclick: () => { hud.begin(accent()); game.launch(); } }, 'LAUNCH AGAIN'), h('button', { onclick: () => game.toHangar() }, 'BACK TO THE HANGAR')));
}

game.onBanner = (title, sub, kind) => hud.say(title, sub, kind);
game.onMode = (m) => {
  hangar.el.hidden = m !== 'hangar';
  hud.el.hidden = m === 'hangar' || m === 'over';
  veil.hidden = m !== 'paused' && m !== 'over';
  if (m === 'paused') veil.replaceChildren(pauseSheet()); else if (m === 'over') veil.replaceChildren(lostSheet()); else veil.replaceChildren();
  if (m === 'hangar') { hangar.refresh(); paintAccent(); }
  if (m !== 'fight') hud.clear();
  keep('muted', game.sound.muted);
  veil.querySelector('button')?.focus({ preventScroll: true });
};
addEventListener('keydown', (e) => { if (e.code === 'Escape' && game.mode === 'paused') game.resume(); });
addEventListener('blur', () => game.suspend());

hangar.open();
hud.el.hidden = true;
paintAccent();
// A SHARE link from an editor works here too: only the address in front of `#u=` is different.
const fromLink = () => { if (location.hash.startsWith('#u=')) { void hangar.take(location.hash).then(paintAccent); history.replaceState(null, '', location.pathname); } };
fromLink();
addEventListener('hashchange', fromLink);

let last = performance.now();
function frame(now: number) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!document.hidden && !(game as Game & { hold?: boolean }).hold) tick(dt);
}
/** One frame. Separate from the loop so that a test can run the game faster than the clock. */
function tick(dt: number) {
  game.step(dt);
  if (game.mode === 'fight') hud.update(dt);
}
requestAnimationFrame(frame);
Object.assign(window, { game, hud, hangar, tick });
