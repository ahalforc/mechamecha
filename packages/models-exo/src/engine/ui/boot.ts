import { decodeBlueprint, parseBlueprint } from '../assembly/blueprint.ts';
import type { Blueprint } from '../assembly/types.ts';
import { h } from './dom.ts';
import { sameBuild } from './hangar.ts';
import { Lab, lostParts, type LabConfig } from './lab.ts';

/**
 * Boots an editor. Opens, in order of preference: a shared link (#u=...), one part
 * by itself (?solo=part.id), a named preset (?preset=name), the last session, the
 * first preset.
 */
export async function startLab(config: LabConfig, host = document.getElementById('app')!): Promise<Lab | null> {
  try {
    const url = new URL(location.href);
    let saved: string | null = null, borrowed = false;
    try {
      saved = localStorage.getItem(`mechamecha:${config.id}:current`);
      borrowed = localStorage.getItem(`mechamecha:${config.id}:guest`) === 'true';
    } catch { /* site data is blocked: start fresh */ }
    const first = config.presets[0]!;
    let bp: Blueprint | undefined;
    const solo = url.searchParams.get('solo'), preset = url.searchParams.get('preset');
    const notes: string[] = [];
    const attempts: Record<'link' | 'solo' | 'preset' | 'saved', () => Blueprint | undefined | Promise<Blueprint>> = {
      link: () => (url.hash.startsWith('#u=') ? decodeBlueprint(url.hash.slice(3)) : undefined),
      solo: () => (solo && config.registry.get(solo) ? { ...first, name: solo, root: { part: solo } } : undefined),
      preset: () => config.presets.find((p) => p.name.toLowerCase() === preset?.toLowerCase()),
      saved: () => (saved ? parseBlueprint(saved) : undefined),
    };
    if (solo && !config.registry.get(solo)) notes.push(`There is no part called "${solo}".`);
    if (preset && !attempts.preset()) notes.push(`There is no factory build called "${preset}".`);
    let from = '';
    for (const [name, get] of Object.entries(attempts)) {
      try {
        const got = await get();
        if (got && config.registry.get(got.root.part)) { bp = got; from = name; break; }
        if (got) notes.push(lostParts(config.registry, got));
      } catch (e) {
        console.warn(`Skipped an unreadable blueprint (${name}):`, e);
        if (name === 'link') notes.push('That link does not hold a readable build.');
      }
    }
    if (bp && from !== 'solo') notes.push(lostParts(config.registry, bp));
    // A build of the visitor's own that a link is standing in front of. The hangar takes it on the first edit.
    let last: Blueprint | undefined;
    try { last = saved ? parseBlueprint(saved) : undefined; } catch { /* unreadable, nothing to keep */ }
    const same = !!last && !!bp && sameBuild(last, bp), displaced = (from === 'link' || from === 'preset') && !same && !borrowed ? last : undefined;
    return new Lab(config, host, bp ?? first, { solo: from === 'solo', guest: same ? borrowed : from === 'link', displaced, notice: notes.filter(Boolean).join(' ') });
  } catch (e) {
    console.error(e);
    host.replaceChildren(h('pre', { class: 'fatal' }, `The lab could not start.\n\n${(e as Error).message}`));
    return null;
  }
}
