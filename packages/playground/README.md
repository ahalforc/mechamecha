# playground

One battle that never stops, and everybody is in it. Join with a name, pick a mech from `models-mecha` or a ship from
`models-dreadnought`, and fight. Every fifth wave brings a kaiju that nobody has seen before, rolled from the parts of
`models-kaiju`. When it falls, the front moves to another place and the waves go on.

```sh
npm install
npm run dev                  # http://localhost:5183, page and battle in one
npm run bots -- 6            # six players who are not there, to see what a crowd looks like
WAVE=5 npm run dev           # start right at the first kaiju
npm run build && npm start   # the real thing, http://localhost:6001. PORT changes that
```

Up to 24 people fit in. The more there are, the more monsters come and the more a kaiju can take. Its points are shared
out by damage done. Press `B` at any time to change machines: score and battle carry on. A broken line reconnects by
itself and gets its score back. With nobody connected the battle sleeps.

## Bringing your own build

Press SHARE in either editor and paste the link into the box in the hangar. EXPORT JSON works too, and so does putting
the `#u=...` end of a link behind this address. Imported builds stay in the list in this browser. RANDOM BUILD rolls one
that nobody has made.

What a build can do comes from its parts and stats:

| in the build | in the fight |
| --- | --- |
| every muzzle | fires from where it is, in its own colour. More guns share the same damage, so `firepower` decides, not the count |
| missile racks | the salvo. A build without any throws a cutting wave from its blade, a carrier sends its fighters |
| blades | melee. A mech without one rams |
| prow weapon | one very big shot. A ship without one fires a broadside |
| flak, escorts | shoot by themselves, and stop some of what comes in |
| `armor`, `mobility`, `mass`, `thrust` | integrity, speed, how fast energy comes back |

## Controls

| mech | ship | does |
| --- | --- | --- |
| `W` `A` `S` `D` | `W` `S`, `A` `D` | move; throttle and turn |
| mouse | mouse | aim |
| left, right click | left, right click | main guns, missiles |
| `E` | `E` | blade or ram; prow or broadside |
| `Shift` | `Shift` | dash, hold to boost; afterburner |
| `Space` `C` | `Space` `C` | jump, hold to fly, drop; climb, dive |
| `Q` | `Q` | overdrive, once SYNC is full: double damage for nine seconds |
| `B` | `B` | change machine |
| `Tab` | `Tab` | who is here, and their scores |
| `Esc` | `Esc` | menu, mouse speed, sound. The battle does not wait |

Glowing weak spots take double damage. Green cells repair.

## How it fits together

```
src/
  main.ts       the page: loop, join screen, menu
  roster.ts     the catalogues, reading builds, random builds
  content/      monsters, kaiju, waves, sectors: mostly numbers, the place to start tuning
  monsters/     models of the small monsters, made with the same PartBuilder as the mechs
  scenery/      towers, rocks, pylons, the landing pad
  net/
    protocol.ts what page and server say to each other. Raise VERSION when it changes
    link.ts     the page's end of the line: reconnects, and plays the battle back evenly
  server/
    main.ts     the production server: page, battle and /health on one port
    host.ts     sockets and clock. `npm run dev` hangs the same thing onto Vite
    battle.ts   the battle itself: players, waves, fronts, damage, scores
    brains.ts   kaiju.ts  moves.ts  beast.ts    what monsters do
  game/
    game.ts     what one page shows and what its player does
    ghost.ts    the machines of the others
    pilot.ts  arsenal.ts    how machines move, and their weapons
    foes.ts  cues.ts  auras.ts    monsters and their attacks, as told by the server
    hit.ts  body.ts  hull.ts  world.ts    used on both sides
    shots.ts  effects.ts  sprites.ts  debris.ts  sound.ts  actor.ts  view.ts
  ui/           hangar and head-up display
  engine/       copy of the shared engine       } made by `npm run engine:sync` in the root,
  models/       copies of the three catalogues  } so edit the originals instead
tools/bots.ts   players who are not there
```

**Who decides what.** The server owns monsters, waves, buildings and scores, 40 steps a second, and sends 20 snapshots a
second. Each page owns its own machine: where it is, and how much it has left. That way steering and dodging feel the same
on any line. The page reports its hits, and the server caps them at what the machine could do. It keeps honest people in
step; it does not stop somebody who edits their page.

**To add a monster**, build its model in `src/monsters`, give it an entry in `content/wildlife.ts` and a brain in
`server/brains.ts`, and put it into `content/waves.ts`. The tests check that the joints its brain moves exist.

**To add a kaiju part**, add it in `models-kaiju` and run `npm run engine:sync` in the root. The moves a kaiju knows follow
from its parts, see `content/kaiju.ts`.

`window.game` is there for poking around in the console, for example `game.pilot.hp = 1`.
