# playground

One battle that never stops, and everybody is in it. Join with a name, pick a mech from `models-mecha`, an exo from
`models-exo`, a ship from `models-dreadnought` or a swarm from `models-swarm`, and fight.

Every fifth wave brings kaiju that nobody has seen before, rolled from the parts of `models-kaiju`: one at a time up to
wave 10, two up to wave 20, and one more after every ten waves, up to ten at once in wave 100. Whoever survives that
starts over at wave 1. After every kaiju wave the front moves on to the next city: Tokyo, New York, Paris, San Francisco,
Hong Kong, London, Rio de Janeiro, Cairo, and around again.

```sh
npm install
npm run dev                  # http://localhost:5183, page and battle in one
npm run bots -- 6            # six players who are not there, to see what a crowd looks like
WAVE=5 npm run dev           # start right at the first kaiju
npm run balance -- fights 5  # simulated fights against the first kaiju, see "Tuning" below
npm run build && npm start   # the real thing, http://localhost:6001. PORT changes that
```

Up to 24 people fit in. The more there are, the more monsters come and the more a kaiju can take. Its points are shared
out by damage done. Press `B` at any time to change machines: score and battle carry on. A broken line reconnects by
itself and gets its score back. With nobody connected the battle sleeps.

## Bringing your own build

Press SHARE in any of the editors and paste the link into the box in the hangar. EXPORT JSON works too, and so does putting
the `#u=...` end of a link behind this address. Imported builds stay in the list in this browser. RANDOM BUILD rolls one
that nobody has made.

What a build can do comes from its parts and stats:

| in the build | in the fight |
| --- | --- |
| every muzzle | fires from where it is, in its own colour. More guns share the same damage, so `firepower` decides, not the count |
| missile racks | the salvo. A build without any throws a cutting wave from its blade, a carrier sends its fighters |
| floating guns, core | the guns of an exo. Its core has an `output` and each gun draws `power` from it, from the top mounting points down. What gets nothing hangs there cold and does not count. What is left over goes into the recharge |
| blades | how a mech or an exo fights up close, see below. Without one it boxes |
| prow weapon | one very big shot. A ship without one fires a broadside |
| drones | the weapons of a swarm. They shoot from all sides, fly straight through, grind, or shield the core, depending on their part |
| emitter | the formation of a swarm: spear, gate, nova or hammer |
| fabricators, `guard` | how fast lost drones are replaced, and how much of a blow they take for the core |
| flak, escorts | shoot by themselves, and stop some of what comes in |
| `armor`, `mobility`, `thrust` | integrity, speed, how fast energy comes back |
| `mass` | the weight. A light machine starts, turns, dashes and jumps better. A heavy one takes less of a blow while it swings, and a heavy mech hurts small monsters by landing on them |

## Controls

| input | mech | exo | ship | swarm |
| --- | --- | --- | --- | --- |
| `W` `A` `S` `D` | move | move | throttle and turn | throttle and turn |
| mouse | aim | aim | aim | aim |
| left click | main guns | floating guns | batteries | hold to send the drones out |
| right click | missiles or cutting wave | missiles or cutting wave | missiles or fighters | martyrs: seven drones dive and explode |
| `E` | light blows, hold to chain them | light blows, hold to chain them | prow or broadside | formation |
| `F` | heavy blow | heavy blow | | |
| `Shift` | dash, hold to boost | dash, hold to sprint. In the air: dash and fly where you look | afterburner | afterburner |
| `Space` `C` | jump, hold to fly, drop | jump, hop, hold to rise; slide, drop | climb, dive | climb, dive |

`Q` is overdrive, once SYNC is full: for nine seconds all weapons hit much harder and load faster. `B` changes the machine, `Tab` shows who is here and
their scores, `Esc` the menu with mouse speed, sound, frame rate and detail. The battle does not wait.

### Moving an exo

An exo is as tall as two people, has about half the integrity of a mech and hits a little less hard. It lives by not being there.

| input | what happens |
| --- | --- |
| `Shift` | a dash wherever the keys point. Let go and it stands, hold on and the speed runs over into a sprint. Sprinting costs nothing |
| `Space` | a jump, higher the longer it is held. In the air a hop, in any direction. Held, the wings lift it |
| `Shift` in the air | a dash to where you look, and then flight to where you look |
| `Shift` held at a wall | runs along it, or straight up it and over the edge. `Space` kicks off |
| `C` in a sprint | a slide that keeps the speed. A jump out of it is faster than anything else on legs |
| `C` in the air | straight down |

A jump that is pressed a moment too early or too late counts all the same. How it feels is a handful of numbers at the top of
`src/game/exo.ts`.

### Fighting up close

What a mech or an exo holds decides its school, and each of the ten has its own moves: sword, katana, great weapon, polearm, scythe,
whip, twin blades, twinblade, arm blades, and fists for everybody else. Two swords, two katanas or two tanto make twin blades.
The keys are the same for all of them:

| input | what happens |
| --- | --- |
| `E` `E` `E` ... | the light run, three to five blows long. The last one is the big one |
| `F` | a heavy blow. A different one after none, one, two or three light ones |
| `E` or `F` in the air | another run, and another heavy blow. The machine hangs there while it lasts |
| `C` + `E` on the ground | up into the air, and the run goes on there |
| `C` + `E` in the air | straight down. The deeper the fall, the harder it lands |
| `Shift`, then `E` | an attack out of the dash. `Shift` also breaks off any move |
| `Space` at a wall | kicks off from it, so do it again at the next one |
| `Space` in a dash | a vault: further and faster than a jump |

A press that comes a little early waits for its turn. With something in the sights the machine closes in by itself, just far
enough. Scythes, twinblades and polearms have a move that throws the weapon, and it comes back.

Within a school every weapon fights in its own way too: a chainsaw grinds, a gunblade fires as it cuts, a pile bunker goes off,
a rapier needles. Each has its own pace, reach and moves, and its own wave for the right mouse button if the build has no missiles.

Getting hurt up close is not the end of it. The pale end of the integrity bar is what a blade can still win back: land blows
before it fades.

### Guns

No two guns are alike. Each has its own rhythm, spread, speed, magazine and range, and some do more than hit: shells burst,
arcs jump over, rails go through. A shotgun is worth little across a street, and a long rifle little at arm's length. The
hangar says in a line what each one is for. Weapons keep their own time. Clicking faster than a gun can load does nothing, so
hold the button.

### Fighting a kaiju

A kaiju fights in three parts. At each notch of its bar it roars, can hardly be hurt while it does, drops repair cells, and
goes on faster and with longer strings of attacks. After every string it has to catch its breath, and that is the time to hit it.

The thin bar below is its balance. Heavy hits fill it, and it empties when nobody pushes. When it is full the kaiju goes down
for five seconds, takes half as much again, and drops more cells. It is harder to throw each time.

The word after its name says how it fights:

| temper | |
| --- | --- |
| STALKER | fast and always close. Easier to throw |
| BULWARK | slow, tough and hard to throw. Hits the ground |
| STORMCALLER | keeps away and calls things down from the sky. Easiest to throw, for whoever gets there |
| BERSERKER | harmless at first. The more it is hurt, the faster it gets |

A swarm has a core with about the integrity of a mech, and only the core can be hit. Drones that are at home take part of
every blow and are lost by it, those that are out cannot. Knowing when to call them back is what flying one is about.

Glowing weak spots take double damage. Green cells repair.

## How it fits together

```
src/
  main.ts       the page: loop, join screen, menu
  roster.ts     the catalogues, reading builds, random builds
  content/      monsters, kaiju, waves, cities, sectors: mostly numbers, the place to start tuning
    weapons.ts  every gun, launcher, prow and drone: rhythm, range, spread, what it does besides hitting
    blades.ts   every blade: its moves, pace, reach and wave
    melee.ts    the schools that the blades start from: which moves there are, how fast, how far, how hard
  monsters/     models of the small monsters, made with the same PartBuilder as the mechs
  scenery/      houses, landmarks, bridges, trees, rocks, the landing pad
  net/
    protocol.ts what page and server say to each other. Raise VERSION when it changes
    link.ts     the page's end of the line: reconnects, and plays the battle back evenly
  server/
    main.ts     the production server: page, battle and /health on one port
    host.ts     sockets and clock. `npm run dev` hangs the same thing onto Vite
    battle.ts   the battle itself: players, waves, fronts, damage, scores
    brains.ts   kaiju.ts  moves.ts  beast.ts    what monsters do
    paths.ts    the way through the streets
  game/
    game.ts     what one page shows and what its player does
    ghost.ts    the machines of the others
    pilot.ts  arsenal.ts    how machines move, and their weapons
    exo.ts      how an exo moves
    halo.ts  power.ts    the guns that float around it, and what its core can feed
    melee.ts    which blow comes next, how it gets there, and what it hits
    swarm.ts    the drones: what each one does by itself, and the formations
    plan.ts  ground.ts    turn the map of a city into plots, houses and land
    foes.ts  cues.ts  auras.ts    monsters and their attacks, as told by the server
    hit.ts  body.ts  hull.ts  world.ts    used on both sides
    shots.ts  effects.ts  sprites.ts  debris.ts  sound.ts  actor.ts  view.ts
    skin.ts     draws all bones of a machine in one go
    pace.ts     which refreshes of the screen get a frame, and who cannot keep up
  ui/           hangar and head-up display
  engine/       copy of the shared engine       } made by `npm run engine:sync` in the root,
  models/       copies of the five catalogues  } so edit the originals instead
tools/
  bots.ts       players who are not there
  sim.ts        a whole fight without a screen: the real machines, weapons and battle, and players who dodge most of the time
  balance.ts    measures with it, see below
```

**Who decides what.** The server owns monsters, waves, buildings and scores, 40 steps a second, and sends 20 snapshots a
second. Each page owns its own machine: where it is, and how much it has left. That way steering and dodging feel the same
on any line. The page reports its hits, and the server caps them at what the machine could do. It keeps honest people in
step; it does not stop somebody who edits their page.

**What it costs to draw.** A draw call takes time on the processor, on Windows more than elsewhere, so there should be few of
them. All bones of a machine go out in one, and so do all sparks. The meshes that the engine makes for each bone are never in
the scene. A fast screen gets every second or third refresh, close to 60 a second, unless the menu says otherwise. A computer
that stays far below that gets bigger pixels and fewer shadow updates. If the browser does not use the graphics card, the join
screen says so: then the processor paints every pixel, and no setting in here makes up for that.

### Tuning

```sh
npm run balance -- guns mecha      # every gun by itself, against several targets
npm run balance -- blades exo      # every blade: pace, reach, damage, waves
npm run balance -- builds          # what the factory builds can do
npm run balance -- fights 15 5     # five fights against the kaiju of wave 15, for each class and way to play
```

Damage is given in shares of what the build has per second, so 1 is a main gun that does its job. Players in there are
decent and no more, so look at how the numbers compare, not at the seconds. The fights take chance along, so a few of them
say little about small differences.

**To add a weapon**, add its part in the editor it belongs to, sync, and give it a line in `content/weapons.ts` or
`content/blades.ts`. The tests complain about one that has none, and about one that is the same as another.

**To add a monster**, build its model in `src/monsters`, give it an entry in `content/wildlife.ts` and a brain in
`server/brains.ts`, and put it into `content/waves.ts`. The tests check that the joints its brain moves exist.

**To add a city**, draw its water, hills, streets, districts and landmarks in `content/cities.ts` and give it a sky, light
and colours in `content/sectors.ts`. The tests check that every house stands on dry land and that a small monster
finds its way to the landing pad from anywhere.

**To add a kaiju part**, add it in `models-kaiju` and run `npm run engine:sync` in the root. The moves a kaiju knows follow
from its parts, see `content/kaiju.ts`.

`window.game` is there for poking around in the console, for example `game.pilot.hp = 1`.
