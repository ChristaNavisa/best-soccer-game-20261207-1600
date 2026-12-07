# Senja Cup — Twilight Soccer

[![Make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![Rank](https://make.fun/badge/best-soccer-game-20261207-1600/ChristaNavisa/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![Reward](https://make.fun/badge/best-soccer-game-20261207-1600/ChristaNavisa/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/c/best-soccer-game-20261207-1600)

A complete 5-a-side soccer game that plays offline in a desktop browser from
static files — no build step, no network request.

**Senja FC vs Samudra FC**, a twilight derby at the Senja Arena: a full match
with a 90-minute clock, two halves, a scoreboard, goals that count, and a
crowd that erupts when the ball crosses the line.

## How to play

- **WASD / Arrow keys** — move (the ringed player is yours; control switches
  to the home player nearest the ball)
- **X or mouse click** — pass (click passes toward the teammate nearest the
  click; keyboard pass finds the best runner ahead)
- **Q** — through ball: played into the space ahead of the furthest runner,
  not to feet — time the striker's run to break the line
- **C or Space** — shoot toward the goal (shots rise; keep them under the bar;
  hold W/S or Up/Down while shooting to aim for a post)
- **Shift** — sprint, draining stamina (watch the green bar; tired players
  pass wide and run slow)
- **Enter** — kick off · **R** — play again after full time

## Depth

- **Passing** builds the move: teammates make support runs ahead of the ball,
  and the striker times runs beyond the defence for a through ball.
- **Pressing** wins it back: the two nearest defenders close the carrier down
  and tackle; a carrier boxed in slips the through ball instead of losing it.
- **Shooting** rewards position and placement: close, central shots beat the
  keeper; an aimed shot picks a post away from where the keeper stands, and
  the keeper reads the line and dives.
- **Stamina** rewards shaping an attack instead of chasing the ball — sprint
  everywhere and your passes go astray.

## Feel

A shot that flies leaves a golden trail, a goal sends a wave rolling across
the stands, the banner names the scorer with the clock minute, and the stats
pill tracks shots, passes and through balls for both teams.

## Run it

Serve `game/` with any static server and open `game/index.html`, for example:

```sh
cd game && python3 -m http.server 8080
```

## Layout

- `game/index.html` — the page; `game/style.css` — the frame around it
- `game/src/config.js` — tuning, pitch geometry, teams
- `game/src/audio.js` — synthesized sounds (WebAudio, no audio files)
- `game/src/pitch.js` — stadium, pitch markings, goals, crowd and its wave
- `game/src/players.js` — movement, stamina, AI pressing and support runs
- `game/src/ball.js` — ball physics, loft, possession, the net
- `game/src/match.js` — clock, score, kickoffs, goals, through balls, throw-ins
- `game/src/input.js` — keyboard and mouse
- `game/src/render.js` — every frame: players, ball, scoreboard, screens
- `game/src/main.js` — the loop and the `?shot=` screenshot scenes
- `main.ts` — hands the game in: copies `game/` + `screenshots/` and writes
  `dossier.json` with `buildDossier` from `vendor/makefun-game.ts`
- `screenshots/` — renders of this game's own code in a browser
