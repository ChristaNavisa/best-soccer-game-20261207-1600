# Senja Cup r3 — Twilight Soccer

[![Make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![Rank](https://make.fun/badge/best-soccer-game-20261207-1600/ChristaNavisa/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![Reward](https://make.fun/badge/best-soccer-game-20261207-1600/ChristaNavisa/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/c/best-soccer-game-20261207-1600)

A complete 5-a-side soccer game that plays offline in a desktop browser from
static files — no build step, no network request.

**Senja FC vs Samudra FC**, a twilight derby at the Senja Arena: a full
90-minute match (two halves, a scoreboard and a clock that only runs while
the ball is in play), goals that count, and a crowd that erupts when the
ball crosses the line.

## How to play

- **WASD / Arrow keys** — move (the ringed player is yours; control switches
  to the home player nearest the ball)
- **X or mouse click** — pass (click passes toward the teammate nearest the
  click; keyboard pass finds the best runner ahead)
- **Q** — through ball: played into the space ahead of the furthest runner,
  not to feet — time the striker's run to break the line
- **C or Space (hold)** — charge a shot; release to shoot. The power meter
  fills above the shooter, and holding W/S or Up/Down while charging aims
  for a post. Shots rise; keep them under the bar.
- **Shift** — sprint, draining stamina (watch the green bar; tired players
  pass wide and run slow)
- **1 / 2 / 3** — difficulty on the title screen: Santai, Derby, Legenda
- **Enter** — kick off · **R** — play again after full time

## What is new in r3

- **A living keeper.** The keeper holds the line between the ball and the
  goal, shuffles with the play, and dives at a shot after a reaction delay
  set by the difficulty tier. It can smother a shot or spill it loose into
  the box — and it claims slow balls in its area, then distributes to a
  defender.
- **Three difficulties.** Santai gives the keeper a slow reaction and a
  gentle press; Derby is the even game; Legenda sharpens the keeper and
  sends two defenders hunting the carrier.
- **Shot feedback you can feel.** A charged shot leaves a golden trail, a
  shot off the woodwork clangs and throws sparks with a "KENA TIANG!"
  flash, and a shot that sails just past the post earns a "HAMPIR!".
  Goals still send the wave rolling across the stands and name the scorer
  with the clock minute.
- **A match that ends properly.** A 3-2-1 kick-off countdown, a half-time
  whistle and break screen, and a full-time screen with the result
  (MENANG / SERI / KALAH) and the match stats: shots, passes, through
  balls, saves and tackles for both teams.

## Depth

- **Passing** builds the move: teammates make support runs ahead of the
  ball, and the striker times runs beyond the defence for a through ball.
- **Pressing** wins it back: the two nearest defenders close the carrier
  down and tackle; a carrier boxed in slips the through ball instead of
  losing it.
- **Shooting** rewards position and placement: close, central shots beat
  the keeper; an aimed shot picks a post away from where the keeper
  stands, and the keeper reads the line and dives.
- **Stamina** rewards shaping an attack instead of chasing the ball — sprint
  everywhere and your passes go astray.

## Run it

Serve `game/` with any static server and open `game/index.html`, for example:

```sh
cd game && python3 -m http.server 8080
```

## Layout

- `game/index.html` — the page; `game/style.css` — the frame around it
- `game/src/config.js` — tuning, pitch geometry, teams, difficulty tiers
- `game/src/audio.js` — synthesized sounds (WebAudio, no audio files)
- `game/src/pitch.js` — stadium, pitch markings, goals, crowd and its wave
- `game/src/players.js` — movement, stamina, AI pressing, support runs, keeper
- `game/src/ball.js` — ball physics, loft, possession, the net, the posts
- `game/src/match.js` — clock, halves, score, kickoffs, goals, restarts
- `game/src/input.js` — keyboard and mouse, shot charging
- `game/src/render.js` — every frame: players, ball, scoreboard, screens
- `game/src/main.js` — the loop and the `?shot=` screenshot scenes
- `main.ts` — hands the game in: copies `game/` + `screenshots/` and writes
  `dossier.json` with `buildDossier` from `vendor/makefun-game.ts`
- `screenshots/` — renders of this game's own code in a browser
