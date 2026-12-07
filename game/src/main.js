// Senja Cup: the match loop — input, AI, physics and drawing, wired together.
// One job: running the match. The rules live in match.js, the brain in the rest.

import { CANVAS_WIDTH, CANVAS_HEIGHT, AI_THINK_SECONDS, CONTROL_RADIUS } from './config.js';
import { PITCH, distance } from './pitch.js';
import { makeRandom } from './random.js';
import { makeMatch, stepMatch, resetForKickoff } from './match.js';
import { stepBall, glueBallTo } from './ball.js';
import {
  movePlayerToward,
  spendStamina,
  nearestToBall,
  spreadTeammates,
} from './players.js';
import { bestPassTarget, playPass, humanPass } from './passing.js';
import { pressBall, markOpponents, placeKeeper, tryTackle, coolTackles } from './pressing.js';
import { shootAtGoal, keeperAnswer, keeperCatch } from './shooting.js';
import { makeInput, attachInput, moveDirection, consumePress } from './input.js';
import {
  makeAudio,
  unlockAudio,
  playKick,
  playWhistle,
  playGoalCheer,
  playCrowdBed,
  toggleMute,
} from './audio.js';
import { drawScene } from './render.js';
import { readShotParams, applyShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = CANVAS_WIDTH;
canvas.height = CANVAS_HEIGHT;
const ctx = canvas.getContext('2d');

const { shot, seed } = readShotParams();
const rng = makeRandom(seed);
const match = makeMatch(seed);
const input = makeInput();
const audio = makeAudio();
let staged = false;
let muted = false;
let thinkTimer = 0;
let crowdTimer = 0;
let lastTime = performance.now();

attachInput(input, canvas, () => unlockAudio(audio));

if (shot) {
  staged = applyShot(match, shot);
}

window.addEventListener('keydown', (event) => {
  if (event.code === 'KeyM') {
    muted = toggleMute(audio);
  }
  if (event.code === 'KeyR' && match.phase === 'fulltime') {
    const fresh = makeMatch(seed + 1);
    match.home = fresh.home;
    match.away = fresh.away;
    match.ball = fresh.ball;
    match.scoreHome = 0;
    match.scoreAway = 0;
    match.clock = 0;
    match.phase = 'kickoff';
    match.phaseTime = 0;
    match.banner = 'KICK OFF';
    match.bannerTime = 1.2;
    match.crowd = 0.25;
    match.scorer = null;
    match.lastEvent = 'kickoff';
    match.controlled = match.home.players[4];
    resetForKickoff(match, match.home);
  }
});

function statusText() {
  const el = document.getElementById('status');
  if (!el) return;
  const c = match.controlled;
  el.textContent = `Senja ${match.scoreHome}, Dusk ${match.scoreAway}, clock ${Math.floor(match.clock)} seconds, player ${c.number} ${c.role}`;
}

function switchControl() {
  const home = match.home.players;
  const next = nearestToBall(home, match.ball);
  if (next && next !== match.controlled) match.controlled = next;
}

function stepHuman(dt) {
  const controlled = match.controlled;
  const dir = moveDirection(input);
  if (dir) {
    movePlayerToward(controlled, controlled.x + dir.x * 60, controlled.y + dir.y * 60, dt, 1);
    input.movePoint = null;
  } else if (input.movePoint) {
    movePlayerToward(controlled, input.movePoint.x, input.movePoint.y, dt, 1);
    if (distance(controlled, input.movePoint) < 8) input.movePoint = null;
  }
  controlled.sprinting = Boolean(input.sprint) && (dir || input.movePoint);
  spendStamina(controlled, dt);

  if (input.clicked && input.movePoint) {
    // A click on a teammate passes to them.
    for (const mate of match.home.players) {
      if (mate !== controlled && distance(mate, input.movePoint) < 26 && match.ball.owner === controlled) {
        humanPass(match.ball, controlled, match.home, mate);
        playKick(audio);
        input.clicked = false;
        input.movePoint = null;
        break;
      }
    }
    input.clicked = false;
  }

  if (match.ball.owner === controlled) {
    if (consumePress(input, 'pass')) {
      humanPass(match.ball, controlled, match.home, null);
      playKick(audio);
    }
    if (consumePress(input, 'shoot')) {
      const aim = dir ? 0.5 + dir.y * 0.32 : 0.5;
      shootAtGoal(match.ball, controlled, match.home, aim, 1);
      playKick(audio);
    }
  } else {
    consumePress(input, 'pass');
    consumePress(input, 'shoot');
  }
}

function stepAi(dt) {
  thinkTimer -= dt;
  const home = match.home;
  const away = match.away;
  const ball = match.ball;

  // The keeper always tracks the ball.
  placeKeeper(home.players[0], ball, dt);
  placeKeeper(away.players[0], ball, dt);

  // Off-ball shape for both teams.
  spreadTeammates(home, ball);
  spreadTeammates(away, ball);

  const carrier = ball.owner;
  if (carrier) {
    const carrierTeam = carrier.team === 'home' ? home : away;
    const defendingTeam = carrier.team === 'home' ? away : home;
    // Defenders press and mark every frame, not only on think ticks.
    pressBall(defendingTeam.players.filter((p) => p.role !== 'keeper'), ball, dt);
    markOpponents(
      defendingTeam.players.filter((p) => p.role !== 'keeper'),
      carrierTeam.players,
      ball,
    );
  }

  if (thinkTimer > 0) return;
  thinkTimer = AI_THINK_SECONDS;
  if (!carrier) return;
  const carrierTeam = carrier.team === 'home' ? home : away;
  const defendingTeam = carrier.team === 'home' ? away : home;

  // The AI carrier picks: shoot when close, pass when pressed, dribble on.
  if (carrier !== match.controlled) {
    // A keeper with the ball distributes at once, never dribbles upfield.
    if (carrier.role === 'keeper') {
      const target = bestPassTarget(carrier, carrierTeam);
      if (target) {
        playPass(ball, carrier, carrierTeam, target);
        playKick(audio);
      }
      return;
    }
    const goalX = carrierTeam.attacks === 'right' ? PITCH.right : PITCH.left;
    const distToGoal = Math.abs(goalX - carrier.x);
    const nearestFoe = nearestToBall(defendingTeam.players, carrier);
    const pressed = nearestFoe && distance(nearestFoe, carrier) < 46;
    if (distToGoal < 320 && rng.chance(0.65)) {
      shootAtGoal(ball, carrier, carrierTeam, rng.range(0.15, 0.85), 1);
      playKick(audio);
    } else if (pressed && rng.chance(0.75)) {
      const target = bestPassTarget(carrier, carrierTeam);
      if (target) {
        playPass(ball, carrier, carrierTeam, target);
        playKick(audio);
      }
    } else {
      // Unpressed, the carrier drives forward into space.
      const targetX = carrier.x + (carrierTeam.attacks === 'right' ? 130 : -130);
      const targetY = carrier.y + rng.range(-40, 40);
      movePlayerToward(carrier, targetX, targetY, AI_THINK_SECONDS, 1);
    }
  }
}

function stepTackles() {
  const ball = match.ball;
  const carrier = ball.owner;
  if (!carrier) return;
  const foes = carrier.team === 'home' ? match.away.players : match.home.players;
  for (const foe of foes) {
    if (foe.role === 'keeper') continue;
    if (tryTackle(foe, carrier, ball, rng)) {
      if (foe.team === 'home') match.controlled = foe;
      break;
    }
  }
}

// A loose ball is collected by the first player close enough to it.
function stepPickup() {
  const ball = match.ball;
  if (ball.owner) return;
  if (Math.hypot(ball.vx, ball.vy) > 400) return;
  for (const team of [match.home, match.away]) {
    for (const p of team.players) {
      if (distance(p, ball) < CONTROL_RADIUS + 4) {
        ball.owner = p;
        ball.lastTouch = p;
        p.hasBall = true;
        ball.vx = 0;
        ball.vy = 0;
        ball.moving = false;
        return;
      }
    }
  }
}

function stepKeepers() {
  const ball = match.ball;
  if (ball.owner || ball.keeperTested) return;
  for (const team of [match.home, match.away]) {
    const keeper = team.players[0];
    // One answer per shot: the keeper is tested the first time the ball
    // comes within reach, not every frame while it sits there.
    if (distance(keeper, ball) <= 46) {
      ball.keeperTested = true;
      if (keeperAnswer(keeper, ball, rng) === 'save') {
        keeperCatch(ball, keeper);
        playWhistle(audio, 1);
        if (keeper.team === 'home') match.controlled = keeper;
      }
      break;
    }
  }
}

function step(dt) {
  if (staged || match.phase === 'fulltime') {
    // A staged scene holds still; a finished match only lets the crowd settle.
    if (match.phase === 'fulltime') {
      crowdTimer += dt;
      if (crowdTimer > 1) {
        crowdTimer = 0;
        playCrowdBed(audio, match.crowd);
      }
    }
    return;
  }
  const previousPhase = match.phase;
  const previousScore = match.scoreHome + match.scoreAway;
  stepMatch(match, dt, rng);
  if (match.phase === 'goal' && previousPhase === 'play') {
    playGoalCheer(audio);
    playWhistle(audio, 1);
  }
  if (match.phase === 'fulltime' && previousPhase !== 'fulltime') {
    playWhistle(audio, 3);
  }
  if (match.scoreHome + match.scoreAway !== previousScore) {
    // Score changed: handled above by the goal branch.
  }
  if (match.phase !== 'play') return;

  stepHuman(dt);
  stepAi(dt);
  // A loose ball is chased by the nearest outfield player of each team.
  if (!match.ball.owner) {
    for (const team of [match.home, match.away]) {
      const chaser = nearestToBall(
        team.players.filter((p) => p.role !== 'keeper'),
        match.ball,
      );
      if (chaser && chaser !== match.controlled) {
        chaser.moveTarget = { x: match.ball.x, y: match.ball.y };
      }
    }
  }
  for (const team of [match.home, match.away]) {
    for (const p of team.players) {
      if (p === match.controlled) continue;
      // The carrier moves by their own decision, never by an old anchor.
      if (p.moveTarget && !p.hasBall) movePlayerToward(p, p.moveTarget.x, p.moveTarget.y, dt, 0.92);
      if (p !== match.ball.owner) spendStamina(p, dt);
    }
    coolTackles(team.players, dt);
  }
  stepTackles();
  stepKeepers();
  stepBall(match.ball, dt);
  stepPickup();
  if (match.ball.owner) {
    glueBallTo(match.ball, match.ball.owner);
  }
  switchControl();
  crowdTimer += dt;
  if (crowdTimer > 1) {
    crowdTimer = 0;
    playCrowdBed(audio, match.crowd);
  }
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  step(dt);
  drawScene(ctx, match, now / 1000, muted);
  statusText();
  requestAnimationFrame(frame);
}

drawScene(ctx, match, 0, muted);
if (!staged) {
  window.__shotReady = false;
  requestAnimationFrame(frame);
} else {
  statusText();
}
