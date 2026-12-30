# mechamecha

An experimental monorepo for mecha game ideas. Every package under `packages/` is standalone: its own dependencies, its
own dev server, no imports from its neighbours. Copy one folder out and it still runs.

```sh
npm install
npm run mecha         # http://localhost:5181
npm run dreadnought   # http://localhost:5182
npm run playground    # http://localhost:5183
npm run kaiju         # http://localhost:5184
npm run swarm         # http://localhost:5185
npm run exo           # http://localhost:5186
npm run animech       # http://localhost:5187
npm run dreadmech     # http://localhost:5188
```

Or everything at once, built for production, in Docker:

```sh
docker compose up --build -d
```

| | |
| --- | --- |
| http://localhost:6001 | playground: the shared battle |
| http://localhost:6002 | mecha editor |
| http://localhost:6003 | dreadnought editor |
| http://localhost:6004 | kaiju editor |
| http://localhost:6005 | swarm editor |
| http://localhost:6006 | exo editor |
| http://localhost:6007 | animech editor |
| http://localhost:6008 | dreadmech editor |

Others on the same network join at port 6001 of your address. Port 6000 itself stays empty, because browsers refuse to
open it (it belongs to X11).

| package | what it is |
| --- | --- |
| [models-mecha](packages/models-mecha) | Build, paint, pose and fire a humanoid mech |
| [models-dreadnought](packages/models-dreadnought) | Build, paint and fire a capital ship |
| [models-kaiju](packages/models-kaiju) | Breed, paint, pose and unleash a kaiju |
| [models-swarm](packages/models-swarm) | Build and paint a flying core and the swarm of drones around it |
| [models-exo](packages/models-exo) | Build, paint and pose a suit of powered armour, and hang guns in the air around it |
| [models-animech](packages/models-animech) | Build, paint and pose a war machine in the shape of an animal or a dinosaur |
| [models-dreadmech](packages/models-dreadmech) | Build, paint and pose a walking fortress, three times as tall as a mech |
| [playground](packages/playground) | Multiplayer: pilot the mechs, dreadmechs, animechs, exos, ships and swarms together against monsters and kaiju, on sixteen planets that you fly and jump between |

`npm test` type-checks every package, builds every part of all seven catalogues at every slider extreme, and checks the
playground's rules. `npm run build` type-checks and bundles all of them.

## The engine is copied, on purpose

All packages use the same renderer and part system. To keep them standalone, each carries its own copy in `src/engine`.
The copy in `models-mecha` is the reference. The playground also carries the parts and content of all model packages in
`src/models`, and there the model packages are the reference:

```sh
npm run engine:check   # has any copy drifted?
npm run engine:sync    # bring the other copies up to date
```

Run the sync after changing a part or a factory build, or the playground keeps flying the old one.

Syncing skips a copy that was edited by hand and says so. Add `-- --force` to replace it anyway.

Edit the reference and sync, or let a package's copy diverge if an experiment calls for it. If the duplication becomes a
nuisance, move `src/engine` into its own package and point the `#engine` line in each `package.json` at it.

## Adding a package

Make `packages/<name>` with its own `package.json` and a `dev` script. To start from the engine, copy
`packages/models-mecha`, then change:

- `name` in `package.json`, the port in `vite.config.ts` and the title in `index.html`
- the settings in `src/main.ts`. `id` names the saved builds in the browser, so it has to be unique
- `src/parts` and `src/content`
- `ROOT` and the joint lists in `test/contracts.test.ts`

Run `npm install` once so that npm learns about it, and `npm run engine:sync` so that the engine copy is tracked. For
Docker, add its `package.json` to the list in `Dockerfile` and a service to `docker-compose.yml`.
