import { describe, expect, it } from 'vitest';
import { resolve, walk } from '#engine';
import { BLADES, movesOf } from '../src/content/blades.ts';
import { COMBO, CONTROLS, tipsOf } from '../src/content/controls.ts';
import { CRAFTS, catalogues, randomLivery, randomParts } from '../src/roster.ts';
import { figures } from '../src/ui/workshop.ts';
import type { Style } from '../src/models/mecha/content/swings.ts';

const PADS = ['left stick', 'drag the right half', 'automatic', 'MENU', 'FIRE', 'SALVO', 'BLADE', 'HEAVY', 'FORM', 'PROW', 'SHIELD', 'DASH', 'UP', 'DOWN', 'DRIVE', 'JUMP'];

describe('the controls page', () => {
  it('names a key, a controller button, a touch button and an action for everything, in every class', () => {
    for (const craft of CRAFTS) {
      const binds = CONTROLS[craft].flatMap((s) => s.binds), keys = binds.flatMap((b) => b.keys).join(' ');
      for (const b of binds) { expect(PADS, `${craft} ${b.touch}`).toContain(b.touch); expect(b.pad.join('').length, `${craft} ${b.does}`).toBeGreaterThan(0); expect(b.does.length).toBeGreaterThan(2); }
      for (const key of ['MOUSE', 'LEFT CLICK', 'RIGHT CLICK', 'SHIFT', 'SPACE', 'V', 'Q', 'G', 'B', 'TAB', 'ESC']) expect(keys, `${craft} ${key}`).toContain(key);
      expect(tipsOf(craft).length).toBeGreaterThan(6);
    }
  });

  it('has a combo for every move of every weapon', () => {
    for (const craft of ['mecha', 'dreadmech', 'animech', 'exo'] as const) for (const id of Object.keys(BLADES)) {
      const { registry } = catalogues[craft];
      if (!registry.get(id)) continue;
      const style = registry.template(id).fx.find((f) => f.def.kind === 'muzzle' && f.def.shot === 'slash')?.def.style as Style | undefined;
      expect(style, id).toBeTruthy();
      const set = movesOf(id, style!, style!), listed = [...set.light.map((_, i) => COMBO.light(i + 1)), ...set.heavy.map((_, i) => COMBO.heavy(i)), ...set.air.map((_, i) => COMBO.air(i + 1)), COMBO.airHeavy, COMBO.dash, COMBO.rise, COMBO.dive];
      // A dive is two moves with one key: the fall, and the landing.
      expect(listed.length, id).toBe(set.all.length - 1);
      expect(new Set(listed.map((c) => `${c.keys.join(' ')}/${c.when}`)).size, id).toBe(listed.length);
    }
  });
});

describe('the workshop', () => {
  it('rolls parts that fit, and knows what they are worth', () => {
    for (const craft of CRAFTS) for (let n = 0; n < 12; n++) {
      const root = randomParts(craft, `roll${n}`), { registry } = catalogues[craft];
      expect([...walk(resolve(registry, root))].length, craft).toBeGreaterThan(3);
      for (const [name, value] of Object.entries(figures(craft, root))) expect(Number.isFinite(value), `${craft} ${n} ${name}`).toBe(true);
      expect(Object.values(randomLivery(craft).colors).every((c) => /^#[0-9a-f]{6}$/i.test(c))).toBe(true);
    }
  }, 30_000); // every part of every class
});
