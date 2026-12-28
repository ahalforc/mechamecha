import type { Craft } from '../roster.ts';

/** One thing a player can do: the key, the button on a touch screen, and what happens. */
export interface Bind {
  keys: readonly string[];
  touch: string;
  does: string;
  /** Two or three words for the line at the bottom of the screen when a sortie starts. Left out, it is not shown there. */
  tip?: string;
}
export interface Section { name: string; binds: readonly Bind[] }

const bind = (keys: string, touch: string, does: string, tip?: string): Bind => ({ keys: keys.split(' + '), touch, does, ...(tip ? { tip } : {}) });

const LOOK = bind('MOUSE', 'drag the right half', 'Aim. The arrow keys work too', 'aim');
const GENERAL: Section = {
  name: 'GENERAL', binds: [
    bind('Q', 'DRIVE', 'Overdrive, once SYNC is at 100%. More damage and speed for a few seconds', 'overdrive'),
    bind('B', 'MENU', 'Back to the hangar'), bind('TAB', 'MENU', 'Scores'), bind('M', 'MENU', 'Sound on or off'), bind('ESC', 'MENU', 'Menu. The battle keeps running', 'menu'),
  ],
};
const SHIELD: Section = {
  name: 'DEFENSE', binds: [
    bind('V', 'SHIELD', 'Hold to raise the shield. It drains while it is up and recharges while it is down', 'shield'),
    bind('V at the last moment', 'SHIELD', 'Parry. A hit within a quarter second of raising the shield does no damage and hurts the attacker'),
  ],
};
const MELEE = [
  bind('E', 'BLADE', 'Light attack. Press again or hold to continue the combo', 'light attack'),
  bind('F', 'HEAVY', 'Heavy attack. It changes with the number of light attacks before it. Middle click works too', 'heavy attack'),
];

export const CONTROLS: Record<Craft, readonly Section[]> = {
  mecha: [
    { name: 'MOVEMENT', binds: [
      bind('W A S D', 'left stick', 'Move', 'move'), LOOK, bind('SHIFT', 'DASH', 'Tap to dash, hold to boost. Hits pass through you at the start of a dash', 'dash'),
      bind('SPACE', 'UP', 'Tap to jump, hold to fly. Press it against a wall to kick off', 'jump, fly'), bind('C', 'DOWN', 'Drop faster'),
    ] },
    { name: 'WEAPONS', binds: [bind('LEFT CLICK', 'FIRE', 'Main guns. J works too', 'guns'), bind('RIGHT CLICK', 'SALVO', 'Missiles, or a special cut if the build has no launchers. R works too', 'missiles'), ...MELEE] },
    SHIELD, GENERAL,
  ],
  exo: [
    { name: 'MOVEMENT', binds: [
      bind('W A S D', 'left stick', 'Move', 'move'), LOOK, bind('SHIFT', 'DASH', 'Tap to dash, hold to sprint. A sprint carries you along walls and up them', 'dash'),
      bind('SHIFT in the air', 'DASH', 'Dash to where you look. Hold to fly there'), bind('SPACE', 'UP', 'Jump. Press again in the air for a hop, hold to rise', 'jump, hop'),
      bind('C', 'DOWN', 'Slide on the ground, drop in the air. A jump out of a slide goes furthest', 'slide'),
    ] },
    { name: 'WEAPONS', binds: [bind('LEFT CLICK', 'FIRE', 'Floating guns. J works too', 'guns'), bind('RIGHT CLICK', 'SALVO', 'Missiles, or a special cut if the build has no launchers. R works too', 'missiles'), ...MELEE] },
    SHIELD, GENERAL,
  ],
  dreadnought: [
    { name: 'MOVEMENT', binds: [bind('W S', 'left stick', 'Throttle. It stays where you leave it', 'throttle'), bind('A D', 'left stick', 'Turn', 'turn'), LOOK, bind('SPACE', 'UP', 'Climb', 'climb'), bind('C', 'DOWN', 'Dive', 'dive'), bind('SHIFT', 'DASH', 'Afterburner', 'afterburner')] },
    { name: 'WEAPONS', binds: [bind('LEFT CLICK', 'FIRE', 'All batteries that can turn to the target. J works too', 'batteries'), bind('RIGHT CLICK', 'SALVO', 'Missiles, or fighters. R works too', 'missiles'), bind('E', 'PROW', 'The gun in the bow. Without one, a broadside. F works too', 'prow gun'), bind('no key', 'automatic', 'Flak fires at whatever comes close')] },
    SHIELD, GENERAL,
  ],
  swarm: [
    { name: 'MOVEMENT', binds: [bind('W S', 'left stick', 'Throttle. It stays where you leave it', 'throttle'), bind('A D', 'left stick', 'Turn', 'turn'), LOOK, bind('SPACE', 'UP', 'Climb', 'climb'), bind('C', 'DOWN', 'Dive', 'dive'), bind('SHIFT', 'DASH', 'Afterburner', 'afterburner')] },
    { name: 'WEAPONS', binds: [bind('LEFT CLICK', 'FIRE', 'Hold to send the drones at the target, let go to call them back. At home they protect the core. J works too', 'send drones'), bind('RIGHT CLICK', 'SALVO', 'Some drones dive in and explode. They are rebuilt over time. R works too', 'dive bombers'), bind('E', 'FORM', 'Formation attack. Which one depends on the emitter. F works too', 'formation')] },
    SHIELD, GENERAL,
  ],
};

/** The few that matter in the first minute. */
export const tipsOf = (craft: Craft): readonly (readonly [string, string])[] => CONTROLS[craft].flatMap((s) => s.binds).flatMap((b) => (b.tip ? [[b.keys.join(' + '), b.tip] as const] : []));

/** Keys to press for every move of a moveset, in the order in which they are easiest to learn. */
export interface Combo { keys: readonly string[]; when: string }
export const COMBO = {
  light: (n: number): Combo => ({ keys: Array.from({ length: n }, () => 'E'), when: '' }),
  heavy: (n: number): Combo => ({ keys: [...Array.from({ length: n }, () => 'E'), 'F'], when: '' }),
  air: (n: number): Combo => ({ keys: Array.from({ length: n }, () => 'E'), when: 'in the air' }),
  airHeavy: { keys: ['F'], when: 'in the air' } as Combo,
  dash: { keys: ['SHIFT', 'E'], when: 'right after a dash' } as Combo,
  rise: { keys: ['C + E'], when: 'on the ground' } as Combo,
  dive: { keys: ['C + E'], when: 'high in the air' } as Combo,
};
