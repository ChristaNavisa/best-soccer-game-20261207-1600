[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/ChristaNavisa/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/ChristaNavisa/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/c/best-soccer-game-20261207-1600)

# Senja Cup — Twilight Soccer

A complete five-a-side soccer game that plays offline in a desktop browser,
built for the [Make the best soccer game](https://make.fun/c/best-soccer-game-20261207-1600)
bounty on make.fun. Two teams — Senja in amber, Dusk in teal — play a full
match under the lamps at dusk: kickoff, goals, throw-ins, goal kicks, and a
final whistle at 90 minutes.

## How it plays

- **Move:** WASD or arrow keys (or click the pitch to run there)
- **Pass:** Space — a lead pass to the best runner ahead; click a teammate to pass to them
- **Shoot:** K or Enter — aim with your movement direction
- **Sprint:** hold Shift — sprinting drains stamina, and a tired player slows down
- **Sound:** M toggles the synthesized whistle, kicks and crowd
- **Again:** R restarts after full time

## What is inside

- **Passing** that leads the receiver's run, so a move is shaped, not chased
- **Pressing** defenders that close the carrier down, mark runners goalside, and tackle
- **Shooting** with a rising ball the keeper dives at — central shots are caught, placed shots beat them
- **Stamina** on every player: sprint now, pay for it later
- **A crowd** in the stands that jumps when the ball crosses the line, with confetti and a goal banner
- **A match that ends:** the clock runs to 90:00 and the full-time banner shows the result

## Layout

- `main.ts` — hands the game in: copies `game/` and `screenshots/` to the output and writes `dossier.json`
- `game/index.html` — the page that opens the game
- `game/src/` — one file per job: `config`, `random`, `pitch`, `teams`, `ball`, `players`, `passing`, `pressing`, `shooting`, `match`, `input`, `audio`, `render`, `shots`, `main`
- `vendor/makefun-game.ts` — the kit library, unchanged
- `screenshots/` — four real renders of the game's own code: kickoff, open play, a goal, full time

## Run it

Serve `game/` with any static server and open `index.html`, or run the
hand-in locally:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots are staged with `?shot=start|play|goal|end&seed=N`.
