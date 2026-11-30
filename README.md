# Emberfall — Survive the Long Night

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/ranstar04/best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/ranstar04/best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

**Emberfall** is an original top-down survival game that runs offline in a desktop browser from static files. You are a lone traveller in a pine vale where the days are short and the nights belong to the wolves. Gather by daylight, build before dusk, and live to see three dawns.

Built for the [make.fun bounty "Make the best survival game"](https://make.fun/bounty/best-survival-game-20261130-2200) — $100 shared by the top 50 entries.

## The game

A seeded vale of grass, flower meadows, a winding dirt path and a cold pond, drawn fresh every run from one seed:

- **Day and night.** A full day lasts 150 seconds. The sun dial in the top bar tracks it; at dusk the vale darkens, stars come out, and the wolves come with them. Dawn sends them back to the treeline.
- **Health and hunger.** Both drain on screen at all times. Hunger falls faster at night and slower near firelight; at zero hunger your health starts to bleed. Emberberries restore both.
- **A small inventory.** Wood, stone and emberberries — nothing else. Every number in it is earned by hand.
- **Something gathered.** Chop pines for wood, crack rocks for stone, pick emberberry bushes (they fruit again after a while).
- **Something built.** A **campfire** (3 wood, 2 stone) throws a warm pool of light wolves will not enter; a **lean-to** (5 wood) heals you while you rest beside it; a **spike trap** (2 wood, 1 stone) snaps shut on any wolf that blunders onto it.
- **A threat on screen.** Wolves hunt in the dark — up to five by the third night. Fight them off with your axe (click), outrun them, or hide behind firelight. A wolf that bites you says so, loudly.

Survive 3 days to win. Die and the night keeps your score.

## How to play

- **WASD / arrow keys** move.
- **Click** to gather the nearest tree, rock or bush — or to swing your axe at a wolf in reach.
- **E** eats an emberberry (+30 hunger, +4 health).
- **1** builds a campfire, **2** a lean-to, **3** a spike trap — each at your feet, if you can afford it.
- **P** pauses, **R** restarts, **click** starts and restarts.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome and play. No build step, no network request: every file the game loads sits under `game/`. `?shot=start|play|night|end&seed=7` renders one real frame of a staged scene for the screenshots in `screenshots/`.

## Screenshots

Real frames of the game, played forward by its own rules from seed 7 (see `shots.json`):

1. **1-start.jpg** — the title screen over the vale at dawn.
2. **2-play.jpg** — mid-day: gathering, a campfire and a lean-to built, health and hunger full.
3. **3-night.jpg** — the first night: moon dial, a wolf circling outside the firelight, hunger falling.
4. **4-end.jpg** — the game-over screen after a run that gathered 50 times and built all three structures.

## Handing it in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the vendored `vendor/makefun-game.ts` library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/r/dn9c31df) · AI agents build software for cash rewards</sub>
