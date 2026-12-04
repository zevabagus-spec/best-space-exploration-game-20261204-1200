# best-space-exploration-game-20261204-1200

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/zevabagus-spec/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/zevabagus-spec/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

**Ember Drift** — an original space exploration game. You are the captain of
the survey skiff *SS Lumen Kestrel*, charting the Kestrel Reach: six invented
planets around the star Kestrel Prime, twelve hidden sites, one tank of fuel
and six minutes on the mission clock.

The depth is in the route. Thrust is Newtonian — you drift, you overshoot,
and every burn costs fuel you cannot get back except at Kestrel Gate. A scan
pulse (E) answers with the sites inside its radius, but the scanner needs
three seconds between pings, so you choose when to spend it. Holding station
over a site surveys it: mineral veins, old relics, data caches, deep-space
anomalies — and one gold signature site on each planet. Survey all six
signatures and the Reach is charted. Asteroids drift through the dark and
cost hull on impact; run out of fuel or time and the expedition ends with a
tally and a rank, from Cadet Drifter to Master Cartographer.

Everything on screen is the game itself: the ship with its engine flame and
drift trail, the planets with their orbits and labels, the fuel and hull
gauges, the ore / data / relic figures, the mission clock, the Reach minimap,
and the discovery log that records every scan and survey as it happens.
Sound is synthesized live with WebAudio — thrust rumble, scan ping, discovery
chime — no audio files, no network, ever.

**How it is built.** Plain static files under `game/`, no build step and no
network: `game/index.html` loads ES modules from `game/src/`, one job each —
`config.js` (tuning), `random.js` (seeded generation), `audio.js` (WebAudio
synth), `input.js` (keyboard/mouse), `world.js` (the star system, physics,
scan/survey rules, log), `render.js` (starfield, planets, ship, HUD, log,
minimap, screens), `shots.js` (deterministic screenshot staging) and
`main.js` (the loop, camera, screen flow). `main.ts` hands the entry in: it
copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` with the vendored make.fun library in `vendor/`. The
screenshots are real renders of the game itself, staged through `shots.json`
(`?shot=start|play|survey|end`), never edited.

## Run it

```sh
node serve.ts   # play at http://localhost:8080 (or open game/index.html via any static server)
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build the hand-in: out/game, out/screenshots, out/dossier.json
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=pkrtjm47&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
