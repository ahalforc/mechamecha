import { cleanBlueprint, parseBlueprint } from '../assembly/blueprint.ts';
import type { Blueprint } from '../assembly/types.ts';
import { copyCanvas, h } from './dom.ts';
import type { Lab } from './lab.ts';

/** Whether two builds are the same down to the last screw, however they were written down. */
export const sameBuild = (a: Blueprint, b: Blueprint) => JSON.stringify(cleanBlueprint(a)) === JSON.stringify(cleanBlueprint(b));

/** Factory builds and the visitor's own, with pictures. Saved builds live in the browser. */
export class Hangar {
  constructor(private lab: Lab) {}

  saved(): Blueprint[] {
    const list = this.lab.read('hangar');
    return Array.isArray(list) ? list.flatMap((b) => { try { return [cleanBlueprint(b)]; } catch { return []; } }) : [];
  }

  private store(list: readonly Blueprint[]) { this.lab.write('hangar', list); }

  /** Saves a build, unless it is a factory build or saved already. Returns whether it did. */
  keep(bp: Blueprint) {
    const mine = this.saved();
    if ([...this.lab.config.presets, ...mine].some((b) => sameBuild(b, bp))) return false;
    this.store([...mine, { ...bp, name: this.freeName(bp.name) }]);
    return true;
  }

  /** "BABEL", or "BABEL 2" if there is one. After "MARK 7" comes "MARK 8". Names tell saved builds apart. */
  private freeName(name: string) {
    const taken = this.saved().map((b) => b.name), [, stem = '', last = '1'] = /^(.*?)(?: (\d{1,4}))?$/.exec(name) ?? [];
    let free = name;
    for (let n = Number(last) + 1; taken.includes(free); n++) free = `${stem.slice(0, 17 - String(n).length)} ${n}`;
    return free;
  }

  /** Shows the dialog. `at` is how far down it was scrolled before it had to be drawn again. */
  open(at = 0) {
    const { lab } = this, { session, config } = lab;
    const mine = this.saved(), again = (list: readonly Blueprint[]) => { const { scrollTop } = text.parentElement!; this.store(list); this.open(scrollTop); };
    const entry = (bp: Blueprint, remove?: () => void) => {
      const pic = h('div', { class: 'thumb' });
      void lab.portrait(bp).then((c) => pic.replaceChildren(copyCanvas(c)));
      return h('div', { class: `entry ${bp.name === session.bp.name ? 'on' : ''}` },
        h('button', { onclick: () => { close(); lab.attempt('open', () => lab.open(bp)); } }, pic, h('b', {}, bp.name || 'UNNAMED'), h('span', {}, config.registry.get(bp.root.part)?.name ?? '?')),
        remove && confirmButton('×', 'DELETE?', `Delete ${bp.name}`, remove));
    };
    const text = h('textarea', { placeholder: 'Paste blueprint JSON here to import it', 'aria-label': 'Blueprint JSON', spellcheck: false });
    text.onkeydown = (e) => { if (e.key !== 'Escape') e.stopPropagation(); };

    const old = mine.findIndex((b) => b.name === session.bp.name);
    const save = (list: readonly Blueprint[]) => { again(list); lab.toast(`Saved ${session.bp.name}`); };
    // The copy becomes the build on display, so that saving again goes to the copy.
    const add = () => { const name = this.freeName(session.bp.name); if (name !== session.bp.name) session.setMeta({ name }); save([...mine, session.bp]); };
    const close = lab.modal('HANGAR', '格納庫',
      h('div', { class: 'actions top' },
        old >= 0 && h('button', { onclick: () => save(mine.with(old, session.bp)) }, `REPLACE SAVED ${session.bp.name}`),
        h('button', { onclick: add }, old >= 0 ? 'SAVE A COPY' : `SAVE ${session.bp.name || 'CURRENT'}`)),
      h('div', { class: 'sub' }, 'Factory builds'),
      h('div', { class: 'entries' }, ...config.presets.map((p) => entry(p))),
      h('div', { class: 'sub' }, 'Saved here'),
      h('div', { class: 'entries' }, ...mine.map((p, i) => entry(p, () => again(mine.toSpliced(i, 1))))),
      !mine.length && h('p', { class: 'hint' }, 'Nothing saved yet.'),
      h('div', { class: 'actions' },
        h('button', { onclick: () => { text.value = JSON.stringify(session.bp, null, 2); text.select(); } }, 'EXPORT JSON'),
        h('button', { onclick: () => { if (lab.attempt('import', () => lab.open(parseBlueprint(text.value)))) close(); } }, 'IMPORT')),
      text);
    text.parentElement!.scrollTop = at;
  }
}

/** A button that asks once before it does something that cannot be undone. */
function confirmButton(text: string, ask: string, label: string, run: () => void) {
  const b = h('button', { class: 'tiny', 'aria-label': label }, text);
  b.onclick = () => { if (b.textContent === ask) run(); else { b.textContent = ask; b.classList.add('ask'); } };
  b.onpointerleave = b.onblur = () => { b.textContent = text; b.classList.remove('ask'); };
  return b;
}
