# Sunnyhollow Garden

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/yyds18697668809-jpg/gardening-game/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/yyds18697668809-jpg/gardening-game/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

A complete gardening game that runs offline in a desktop browser from static files.
Plant 6 crops on 24 beds, water them with a can you refill at the pond, pull
weeds, pick ripe crops with the harvest hand, and sell the basket at dusk.
Each crop loves one season — plant ahead of the calendar — and the goal is to
earn 600 coins before Autumn ends on Day 30.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080.

## Play

- **1–6** — pick a seed, **click a bed** to plant it
- **W** — watering can, click a bed to water it (12 drinks, refill at the pond)
- **H** — harvest hand, click a ripe crop (gold ring) to pick it
- **T** — trowel, pulls weeds and clears withered plants
- **R** — refill the can at the pond
- **Space** — end the day: crops grow overnight, the basket sells at dusk
- **P** — pause, **M** — mute, **R** — restart after the season ends

Dry soil (pale, cracked) nearly stops growth, and a crop left dry overnight
withers. Strawberries fruit three times. Radishes pay in 2 days, pumpkins in
7 — quick cash now or a big payoff later, and the season decides which wins.

## Files

- `game/index.html` — the page; `game/src/` holds the game, one job per file:
  `config.js` (crops, seasons, tuning), `random.js` (seeded RNG),
  `world.js` (planting, watering, growth, weeds, harvest, days),
  `plants.js` (how each crop looks at every stage), `render.js` (canvas
  drawing, calendar, inventory, screens), `input.js` (keyboard and mouse),
  `audio.js` (synthesised sounds), `particles.js` (droplets, sparkles),
  `shots.js` (deterministic screenshot scenes), `main.js` (loop and screens).
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to
  `/output` and writes `/output/dossier.json` with the vendored make.fun
  library.
- `screenshots/` — four real renders of the game's own code (title, spring
  day 6, summer harvest, autumn dusk report).

---

<sub>Entered on [make.fun](https://make.fun/?ref=0xe6ftdb&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
