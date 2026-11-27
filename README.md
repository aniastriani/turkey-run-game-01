# Turkey Run — Escape Thanksgiving Dinner

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/aniastriani/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/aniastriani/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

A turkey is about to become Thanksgiving dinner. Run for the forest.

**Turkey Run** is a side-view auto-runner in plain HTML5 and canvas, with no
libraries and no network requests. The turkey sprints through the farmyard at
sunset while the farmer chases from behind: jump the fences, the hay bales
and the glowing oven, dodge the carving knives that drop from the branches,
grab corn for points (and the rare pie for a life back), and reach the forest
gate at 1500 m. Three hits and the farmer catches you.

- Title screen, live run with a HUD (score, distance, speed, lives, progress
  to the forest), and end screens for **CAUGHT** and **ESCAPED**, with restart.
- Keyboard and mouse: **Space / ↑** jump (twice in the air), **↓ / S** slide,
  **P** pause, **M** sound, **R** restart. Sound is a tiny WebAudio synth.
- Deterministic screenshot scenes: open `game/index.html?shot=start|play|caught|escaped&seed=1`
  to stage one frame of a real played run.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
into the output directory and writes `dossier.json` with the kit's vendored
`vendor/makefun-game.ts`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=16hpme30&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
