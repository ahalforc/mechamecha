# playground

Takes the mechs from `models-mecha` and the ships from `models-dreadnought` out of the hangar and into a fight. Pick a
build, pick a sector, and hold out against waves of monsters. Every fifth wave is a boss.

```sh
npm install
npm run dev     # http://localhost:5183
```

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
| `Esc` | `Esc` | pause, mouse speed, sound |

Glowing weak spots take double damage. Green cells repair.

## How it fits together

```
src/
  main.ts       the loop and the pause and defeat screens
  roster.ts     both catalogues, reading builds, random builds
  content/      monsters, waves, sectors: mostly numbers, the place to start tuning
  monsters/     monster models, made with the same PartBuilder as the mechs
  scenery/      towers, rocks, pylons, the landing pad
  game/
    game.ts     modes, score, damage, waves, lock-on
    pilot.ts    how mechs walk and fly and how ships steer
    arsenal.ts  the weapons of a build
    brains.ts   one function per monster: arrive, chase, wind up, act, rest
    foes.ts  shots.ts  hit.ts  world.ts  effects.ts  sprites.ts  debris.ts  sound.ts
    actor.ts  view.ts    puts engine units anywhere in a world, and draws it
  ui/           hangar and head-up display
  engine/       copy of the shared engine      } made by `npm run engine:sync` in the root,
  models/       copies of both catalogues      } so edit the originals instead
```

**To add a monster**, build its model in `src/monsters`, give it an entry in `content/wildlife.ts` and a brain in
`game/brains.ts`, and put it into `content/waves.ts`. The tests check that the joints its brain moves exist.

`window.game` is there for poking around in the console: `game.pilot.hp = 1`, `game.level = 4` to meet a boss next.
