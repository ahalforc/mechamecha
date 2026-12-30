# playground

An online co-op game for up to 24 players. Join with a name, pick a mech from `models-mecha`, a dreadmech from
`models-dreadmech`, an animal from `models-animech`, an exo from `models-exo`, a ship from `models-dreadnought` or a drone swarm
from `models-swarm`, and fight waves of monsters on sixteen planets in four galaxies.

Every fifth wave brings kaiju, generated from the parts of `models-kaiju`: one up to wave 10, two up to wave 20, and one more
for every ten waves after that, up to ten in wave 100. After each kaiju wave the front moves to another place on the same
planet, and everybody who was in the fight is flown there.

Each planet has its own battle, and all of them run at the same time. To get to another one, fly up: hold `Space` where the
thrusters give out, break through into open sky, and keep climbing until the jump drive has loaded. Then press `G` and pick a
planet from the star map.

```sh
npm install
npm run dev                  # http://localhost:5183, page and game server in one
npm run bots -- 6            # adds six simulated players
WAVE=5 npm run dev           # start at the first kaiju
npm run balance -- fights 5  # simulated fights against the first kaiju, see "Tuning" below
npm run build && npm start   # production build, http://localhost:6001. Set PORT to change it
```

More players mean more monsters and tougher kaiju. The points for a kaiju are split by damage done. Press `B` at any time to
change machines and keep your score. If the connection drops, the page reconnects to the same planet and restores the score. The game
pauses while nobody is connected.

## Builds

The hangar lists the factory builds and your own. RANDOM BUILD makes a new one. SAVE keeps it.

CUSTOMIZE opens the workshop for the machine on the pad:

| tab | what it changes |
| --- | --- |
| PARTS | the part on each mount. Every part shows how it changes HP, damage, speed and shield |
| SHAPE | the sliders of the selected part |
| PAINT | livery, single colors, camouflage, wear and emblem |

The RANDOM buttons roll everything, only the parts, only the paint, one part or one shape. UNDO and REDO work for all of it.
SAVE puts the build under YOURS, in this browser. LAUNCH saves it too.

To bring a build from one of the editors, press SHARE there and paste the link into the box in the hangar. EXPORT JSON works
too, and so does adding the `#u=...` end of a link to this address.

What a build can do depends on its parts and stats:

| in the build | in the game |
| --- | --- |
| muzzles | each one fires from its own position. More guns share the same total damage, which comes from `firepower` |
| missile racks | the salvo. A build without racks fires a cutting wave from its blade, a carrier launches its fighters |
| floating guns, core | the guns of an exo. The core has an `output` and each gun draws `power` from it, from the top mounts down. Guns without power do not fire. Leftover power speeds up recharging |
| blades | the melee moves of a mech or exo, see below. Without a blade it uses fists |
| teeth, claws, horns, tail, wings | the melee moves of an animal, see below. Wings also let it fly |
| prow weapon | one very big shot. A ship without one fires a broadside |
| drones | the weapons of a swarm. Depending on the part they shoot, ram, cut or block shots |
| emitter | the formation of a swarm: spear, gate, nova or hammer |
| fabricators, `guard` | how fast lost drones are rebuilt, and how much damage they take for the core |
| shield parts | the kind of shield and how much it blocks, see below |
| flak, escorts | shoot on their own and stop some incoming shots |
| `armor`, `mobility`, `thrust` | HP, speed, energy recharge |
| `mass` | weight. Light machines accelerate, turn, dash and jump better. Heavy ones are harder to interrupt, and a heavy mech or animal damages small monsters by landing on them |

## Controls

The CONTROLS button on the join screen, in the hangar and in the menu opens a page with all keys, the combo list of every melee
weapon, the enemy classes and the shields. Its texts are in `content/controls.ts`.

| input | mech | dreadmech | animech | exo | ship | swarm |
| --- | --- | --- | --- | --- | --- | --- |
| `W` `A` `S` `D` | move | march | run | move | throttle and turn | throttle and turn |
| mouse | aim | aim, and the body follows slowly | aim | aim | aim | aim |
| left click, `J` | main guns | main guns | main guns | floating guns | batteries | hold to send the drones out |
| right click, `R` | missiles or cutting wave | missiles or shock wave | missiles or special attack | missiles or cutting wave | missiles or fighters | seven drones dive and explode |
| `E` | light attack, hold for the combo | light attack, hold for the combo | light attack, hold for the combo | light attack, hold for the combo | prow gun or broadside | formation |
| `F` | heavy attack | heavy attack | heavy attack | heavy attack | | |
| `V` | shield | shield | shield | shield | shield | shield |
| `Shift` | dash, hold to boost | charge, hold to march on boosters | pounce, hold to gallop. With wings, in the air: fly where you look | dash, hold to sprint. In the air: dash and fly where you look | afterburner | afterburner |
| `Space` `C` | jump, hold to fly; drop | hop, hold for the lift engines; drop | leap, hold for boosters or to climb on wings; drop | jump, hop, hold to rise; slide, drop | climb, dive | climb, dive |

`Q` starts overdrive once SYNC is full: nine seconds of much higher damage and faster reloads. `B` opens the hangar, `Tab` shows
the scores, `M` mutes, `Esc` opens the menu with aim speed, sound, frame rate, detail and touch controls. The game keeps
running while the menu is open.

### Controllers

Connect one and press any button. The keyboard, the mouse or a finger takes over again as soon as it is used.

| button | in a fight | everywhere else |
| --- | --- | --- |
| left stick | move, or throttle and turn | choose |
| right stick | aim. "Aim speed" in the menu counts for it too | scroll |
| `RT` `LT` | fire, shield | |
| `LB` | dash, boost | previous tab |
| `RB` | jump, fly, climb | next tab |
| `A` | the same as `RB` | select |
| `B`, `L3` | drop, slide, dive | `B` goes back |
| `X` `Y` | light and heavy attack, or prow gun and formation | |
| `R3` | missiles | |
| D-pad | up starts overdrive | choose |
| `VIEW` `MENU` | scores, menu | `MENU` launches or resumes |

The page shows the names printed on Xbox, PlayStation and Nintendo controllers and goes by the place of a button, not by its
letter. The bindings are in `content/controls.ts`. Text and colors still need a keyboard and a mouse. Whoever joins with a
controller and has no name yet gets one like PILOT 47.

Browsers know controllers only by the standard layout, so one that reports another layout is ignored. Some browsers, such as
Firefox, hand out controllers only on `https` and `localhost`, so they do not work there for players who join through
`http://` and your address.

### Phones and tablets

On a touch screen the left half of the screen is a stick and the right half aims. Buttons for everything else sit around the
right thumb, and a finger that slides off a button keeps aiming. The game switches between touch and mouse depending on which
one was used last. "Touch controls" in the menu forces it on or off.

### Shields

Hold `V` to raise the shield. It drains while it is up and with every hit it blocks, and recharges while it is down. If it runs
out it stays down until it is 40% full. Raising it within a quarter second before a hit is a parry: no damage, and the
attacker takes some. Everybody has a small emergency field. Shield parts on the build replace it:

| shield | blocks | |
| --- | --- | --- |
| STEEL WALL | 95% | only from the front, lasts longest |
| FIELD | 80% | from every side, recharges fastest |
| MIRROR | 68% | from every side, reflects half of what it blocks |
| EMERGENCY FIELD | 55% | up to two seconds |

Which part makes which shield is listed in `content/shields.ts`.

### Exos, mechs and dreadmechs

The three that walk on two legs differ mostly in size. The numbers are at the top of `src/game/pilot.ts`.

| | exo | mech | dreadmech |
| --- | --- | --- | --- |
| size | a pilot in a suit, as tall as two people | a pilot in a large robot, seven times as tall as an exo | a crew in a walking fortress, three times as tall as a mech |
| movement | extremely agile | agile | bulky. Turns slowly and dodges nothing |
| HP | 390 to 610 | 620 to 1390 | 2100 to 2900 |
| guns | weak | strong | about 1.5 times a mech, in few big shots |
| melee | strong, and finds weak spots by itself | strong, with less reach towards a target | more than twice a mech, slow, and only where the body faces |

### Moving a dreadmech

| input | what happens |
| --- | --- |
| `W` `A` `S` `D` | a march, slow to start and slow to stop. It walks through houses and crushes small monsters |
| `Shift` | a charge to where the body faces, not to where you look. It breaks through what it meets |
| `Shift` held | boosters, a good deal faster than walking |
| `Space` | a heavy hop. Held, lift engines slowly carry it above the roofs |
| `C` in the air | drops faster, and hits whoever is below |
| `C` + `E` | a stomp |

It has no moment in which nothing can hit it. Instead it takes a good deal less damage while it swings or charges. The numbers
are at the top of `src/game/dreadmech.ts`.

### Moving an animal

An animal has about the HP and damage of a mech, runs about 40% faster and gallops for free. In return its body is long and easy
to hit, and it has fewer guns that reach far. It runs nose first, and turns to its target only as far as its way allows.

| input | what happens |
| --- | --- |
| `Shift` | a pounce in the direction of the keys. Heavy animals charge along the ground instead |
| `Shift` held | a gallop, almost twice as fast. It costs no energy, and small monsters in the way are run over |
| `Space` | a leap, higher the longer it is held. Out of a gallop it goes far. Held in the air, boosters keep it up for a while |
| `Space` at a wall | kicks off |
| `Space` held, with wings | climbs. Let go to glide, which is free |
| `Shift` held in the air, with wings | flies to where you look |
| `C` in the air | drops faster |

The numbers are at the top of `src/game/animech.ts`.

### Moving an exo

An exo is as tall as two people and has about half the HP of a mech. Its guns do half as much, its blade about the same. It
survives by moving.

| input | what happens |
| --- | --- |
| `Shift` | a dash in the direction of the keys. Hold it to sprint afterwards. Sprinting costs no energy |
| `Space` | a jump, higher the longer it is held. In the air a hop in any direction. Held, the wings lift it |
| `Shift` in the air | a dash to where you look, then flight in that direction |
| `Shift` held at a wall | runs along the wall, or up it and over the edge. `Space` kicks off |
| `C` in a sprint | a slide that keeps the speed. A jump out of a slide goes furthest |
| `C` in the air | drops straight down |

Jumps pressed slightly too early or too late still count. The numbers are at the top of `src/game/exo.ts`.

### Melee

The weapon in a machine's hands decides its moves. There are ten schools: sword, katana, great weapon, polearm, scythe, whip,
twin blades, twinblade, arm blades and fists. Two swords, two katanas or two tanto count as twin blades. The keys are the same
for all of them:

| input | what happens |
| --- | --- |
| `E` `E` `E` ... | the light combo, three to five attacks. The last one is the strongest |
| `F` | a heavy attack. Which one depends on whether none, one, two or three light attacks came before it |
| `E` or `F` in the air | the air combo and the heavy air attack. The machine hangs in the air during them |
| `C` + `E` on the ground | launches upward, and the combo continues in the air |
| `C` + `E` in the air | a dive. More height means more damage |
| `Shift`, then `E` | a dash attack. `Shift` also cancels any move |
| `Space` at a wall | kicks off from it |
| `Space` in a dash | a vault, further and faster than a jump |

A key pressed a little early is queued. With a target in the sights the machine closes the distance by itself. Scythes,
twinblades and polearms have a move that throws the weapon and calls it back.

Every weapon also has its own speed, reach, moves and cutting wave, set in `content/blades.ts`.

An animal has no hands, so it fights with what has grown on it. There are nine schools: claws, fangs, horns, tusks, beak, tail,
talons, wings and side blades. If a build has several, the most striking one decides: side blades first, then tail, horns, tusks, wings,
beak, talons, fangs and claws. The keys are the same. These moves are in `content/beasts.ts`.

A dreadmech has five schools of its own: maul, cleaver, saw, ram and fists. Its blows are slow, wide and hard to aim, because it
does not turn to the target in the middle of one, but what they do hit is flattened. These moves are in `content/giants.ts`.

The pale end of the HP bar is damage you can win back: land melee hits before it fades.

### Guns

Every gun has its own fire rate, spread, projectile speed, magazine and range, and many have an effect: explosions, chain
lightning, piercing, fire. The hangar describes each one in a line. Hold the button, clicking faster does not help.

### Enemy classes

Every monster belongs to a class, and each class is weak to one kind of machine. The numbers are damage multipliers, set in
`content/matchups.ts`. Against bosses they count for half. The lock-on bracket shows the class and the multiplier.

| class | monsters | mech | dreadmech | animech | exo | ship | swarm |
| --- | --- | --- | --- | --- | --- | --- | --- |
| NIMBLE | wraith, flicker | x0.95, hard to hit | x0.6, very hard to hit | x1, a bit hard to hit | x1.35, easy to hit | x0.7, hard to hit | x0.9, hard to hit |
| ARMORED | brute, scarab | x1.5 | x1 | x0.9 | x0.55 | x0.95 | x0.5 |
| FORTRESS | spitter, rampart, colossus | x0.65 | x0.95 | x0.7 | x0.45 | x1.7 | x0.5 |
| CLUSTER | skitter, hive, leviathan | x0.6 | x0.5 | x0.8 | x0.85 | x0.45 | x1.6 |
| FERAL | jackal, razorback | x0.95 | x0.7 | x1.5 | x0.8 | x0.55 | x0.75 |
| MASSIVE | cairn, menhir | x0.8 | x1.5 | x0.75 | x0.5 | x0.95 | x0.45 |

Glowing weak spots take double damage. Green cells repair.

### Kaiju

A kaiju has three phases, marked on its health bar. Between them it roars, takes very little damage, drops repair cells and
comes back faster with longer attack strings. It pauses after each string, which is the best time to attack.

The thin bar below its health is stagger. Heavy hits fill it and it drains when nobody attacks. When it is full the kaiju falls
down for five seconds, takes 50% more damage and drops more cells. Each time it gets harder to fill.

The word after its name is its temper, which sets how it fights and which class it counts as:

| temper | class | |
| --- | --- | --- |
| STALKER | nimble | fast, stays close, easier to stagger |
| BULWARK | armored | slow, tough, hard to stagger, hits the ground |
| STORMCALLER | fortress | keeps its distance and attacks from above, easiest to stagger |
| BERSERKER | cluster | weaker at first, faster and stronger as it loses health |

A swarm has a core with about the HP of a mech, and only the core can be hit. Drones close to the core absorb part of the damage
and are lost doing so. Drones that are out attacking protect nothing.

## Planets

A planet is a ball with a radius of 1 to 1.7 km. You can walk, drive or fly all the way around it. It has 5 to 14 places on it
(cities, towns, farm belts, ports, mines, ruins, nests), and the kaiju attack one of them at a time. A pillar of light and a label
show where. Monsters stay within 210 m of the middle of that place, and the radar shows the area beyond it in red. `G` flies you
back from anywhere.

| galaxy | planet | threat | |
| --- | --- | --- | --- |
| Milky Way | TERRA | 1 to 10 | Tokyo, New York, Paris, San Francisco, Hong Kong, London, Rio, Cairo, and farmland. Starts at wave 1 and goes to 100 |
| | SELENE | 1 | a moon without air, and with half the gravity |
| | VERDANCE | 2 | farmed from pole to pole |
| | ARES | 3 | mesas, canyons, sandstorms |
| | CALYPSO | 4 | one ocean with islands, hurricanes |
| Andromeda | DEMETER | 3 | farms under a ring |
| | GLACIA | 4 | frozen seas, blizzards |
| | CINDER | 5 | seas of lava, eruptions |
| | KOWLOON PRIME | 6 | one city, acid rain |
| Magellan Cloud | MYCEL | 5 | fungus, spores |
| | SHARD | 6 | crystal, low gravity |
| | BRIMSTONE | 7 | seas of acid |
| | OSSUARY | 8 | dunes and bones |
| Hoag's Ring | NYX | 8 | never turns: one half is always dark |
| | TEMPEST | 9 | storms all the time |
| | THE NEST | 10 | where they come from |

Threat is how many kaiju the worst wave brings. A planet with threat 4 fights waves 31 to 40 and then starts over. Planets
without players move on by the clock, so the star map always shows a battle that is really going on.

Gravity changes how far everything jumps and falls. Storms are announced eight seconds ahead. Acid rain, spores, solar flares and
some others damage the hull unless there is a roof or a wall close by, wind pushes, and lightning, meteors and lava bombs strike
where a ring appears on the ground, and hurt monsters too. Weather alone never destroys a machine. Neither do seas of lava and
acid, but they come close.

Everything in a place can be destroyed: houses, landmarks, bridges, trees, cars, crates and boats.

## How it fits together

```
src/
  main.ts       the page: loop, join screen, menu
  roster.ts     the catalogues, reading builds, random builds
  content/      monsters, kaiju, waves, planets: mostly numbers, the place to start tuning
    planets.ts  every galaxy and planet: land, air, moons, weather, and the places on it
    sites.ts    farms, ports, mines, ruins and nests, made from a few numbers each
    hazards.ts  what each kind of storm does
    cities.ts  sectors.ts    the eight cities of Terra: their maps, and the colours of their houses
    weapons.ts  every gun, launcher, prow and drone: rhythm, range, spread, what it does besides hitting
    blades.ts   every blade: its moves, pace, reach and wave
    matchups.ts the six enemy classes and what each machine does to them
    beasts.ts   the same for animals: their schools, and what every set of teeth, horns or claws makes of them
    giants.ts   the same for dreadmechs
    shields.ts  the shields, and which part makes which
    controls.ts the key lists for the help page and the HUD
    melee.ts    the schools that the blades start from: which moves there are, how fast, how far, how hard
  monsters/     models of the small monsters, made with the same PartBuilder as the mechs
  scenery/      houses, landmarks, bridges, trees, rocks, the landing pad
  net/
    protocol.ts what page and server say to each other. Raise VERSION when it changes
    link.ts     the page's end of the line: reconnects, and plays the battle back evenly
  server/
    main.ts     the production server: page, battle and /health on one port
    host.ts     sockets and clock. `npm run dev` runs the same thing inside Vite
    war.ts      one battle for each planet, and what goes on where nobody is
    battle.ts   the battle itself: players, waves, fronts, damage, scores
    weather.ts  when a storm comes, and where it strikes
    brains.ts   kaiju.ts  moves.ts  beast.ts    what monsters do
    paths.ts    the way through the streets
  game/
    game.ts     what one page shows and what its player does
    ghost.ts    the machines of the other players
    input.ts    keyboard, mouse, touch and controller
    shield.ts   the shield: charge, blocking, parry
    sphere.ts   flat maps of a round planet: from one to the next, and back onto the ball for the picture
    globe.ts    the land of a planet: its height and what covers it, the same on the server and on every page
    smith.ts  forge.ts  terrain.ts    make that land in workers, piece by piece, finer where the camera is
    orb.ts      the planet that the camera is at: which maps are built, sun, moons
    sky.ts      air, clouds, stars, moons, rings and the tunnel of a jump
    flight.ts   everything above the roofs: climbing, the way back to the front, the FTL jump
    weather.ts  what a storm looks like and does to the own machine
    pilot.ts  arsenal.ts    how machines move, and their weapons
    animech.ts  how an animal moves
    exo.ts      how an exo moves
    dreadmech.ts    how a dreadmech moves, and what it walks through
    halo.ts  power.ts    the guns that float around it, and what its core can feed
    melee.ts    which blow comes next, how it gets there, and what it hits
    swarm.ts    the drones: what each one does by itself, and the formations
    plan.ts  ground.ts    turn the map of a city into plots, houses and land
    foes.ts  cues.ts  auras.ts    monsters and their attacks, as told by the server
    hit.ts  body.ts  hull.ts  world.ts    used on both sides
    shots.ts  effects.ts  sprites.ts  debris.ts  sound.ts  actor.ts  view.ts
    skin.ts     draws all bones of a machine in one go
    pace.ts     frame rate limit, and lower detail for slow computers
  ui/           hangar, workshop, star map, controls page, touch controls, controllers and head-up display
  engine/       copy of the shared engine       } made by `npm run engine:sync` in the root,
  models/       copies of the seven catalogues } so edit the originals instead
tools/
  bots.ts       simulated players
  sim.ts        a whole fight without a screen: the real machines, weapons and battle, and players who dodge most of the time
  balance.ts    measures with it, see below
```

**Who decides what.** The server owns monsters, waves, buildings and scores, 40 steps a second, and sends 20 snapshots a
second. Each page owns its own machine: where it is, and how much it has left. That way steering and dodging feel the same
on any line. The page reports its hits, and the server caps them at what the machine could do. This does not stop
somebody who edits their page.

**How a round planet works.** Nobody computes on a ball. Each place has a flat map with itself in the middle, and there are a few
more for the wild land in between. Machines, monsters, shots and houses all live on one of these maps, where up is always +Y.
Only the vertex shader bends the picture around the ball, so close to the camera nothing is different. When you travel far enough,
`Hop` in `sphere.ts` moves your machine to the next map without a visible change. The height of the land is computed from noise and
the plans of the places, so nothing about it is sent over the network.

**What it costs to draw.** A draw call takes time on the processor, on Windows more than elsewhere, so there should be few of
them. All bones of a machine go out in one, and so do all sparks. The meshes that the engine makes for each bone are never in
the scene. A fast screen gets every second or third refresh, close to 60 a second, unless the menu says otherwise. A computer
that stays far below that gets bigger pixels and fewer shadow updates. If the browser does not use the graphics card, the join
screen says so.

### Tuning

```sh
npm run balance -- guns mecha      # every gun by itself, against several targets
npm run balance -- blades exo      # every blade: pace, reach, damage, waves
npm run balance -- builds          # what the factory builds can do
npm run balance -- fights 15 5     # five fights against the kaiju of wave 15, for each class and way to play
```

Damage is given relative to the build's damage per second, so 1 is a normal main gun. The simulated players are average, so
compare the numbers with each other instead of reading the seconds as real times. Fights are random, so small differences
need many of them.

**To add a weapon**, add its part in the editor it belongs to, sync, and give it a line in `content/weapons.ts` or
`content/blades.ts`. The tests complain about one that has none, and about one that is the same as another.

**To add a monster**, build its model in `src/monsters`, give it an entry with a class in `content/wildlife.ts` and a brain in
`server/brains.ts`, and put it into `content/waves.ts`. The tests check that the joints its brain moves exist.

**To add a planet**, give it an entry in `content/planets.ts`: its land, colours, air, moons, weather, threat, and at least five
places. The star map, the server and the tests pick it up from there.

**To add a place**, use one of the makers in `content/sites.ts`, or draw water, hills, streets, districts and landmarks as in
`content/cities.ts`, and put it on a planet with a latitude and longitude. The tests check that every house stands on dry land and that a small monster
finds its way to the landing pad from anywhere.

**To add a kaiju part**, add it in `models-kaiju` and run `npm run engine:sync` in the root. The moves a kaiju knows follow
from its parts, see `content/kaiju.ts`.

`window.game` is available in the console, for example `game.pilot.hp = 1`.
