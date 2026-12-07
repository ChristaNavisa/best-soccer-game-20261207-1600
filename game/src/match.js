// Senja Cup: the match itself — clock, score, restarts, and the final whistle.
// One job: the state machine that turns play into a match that can end.

import { MATCH_SECONDS, CELEBRATION_SECONDS, KICKOFF_PAUSE_SECONDS } from './config.js';
import { PITCH } from './pitch.js';
import { makeBall, glueBallTo, ballCrossedGoalLine } from './ball.js';
import { makeTeam, keeperOf } from './teams.js';

export function makeMatch(seed) {
  const home = makeTeam('home');
  const away = makeTeam('away');
  const match = {
    seed,
    home,
    away,
    ball: makeBall(),
    scoreHome: 0,
    scoreAway: 0,
    clock: 0,
    phase: 'kickoff',
    phaseTime: 0,
    banner: 'KICK OFF',
    bannerTime: KICKOFF_PAUSE_SECONDS,
    crowd: 0.25,
    lastEvent: 'kickoff',
    controlled: home.players[4],
    scorer: null,
  };
  resetForKickoff(match, home);
  return match;
}

export function resetForKickoff(match, kickingTeam) {
  for (const team of [match.home, match.away]) {
    for (const p of team.players) {
      p.x = p.homeX;
      p.y = p.homeY;
      p.vx = 0;
      p.vy = 0;
      p.hasBall = false;
      p.moveTarget = null;
      p.celebrate = 0;
      p.face = team.side === 'home' ? 0 : Math.PI;
    }
  }
  const kicker = kickingTeam.players.find((p) => p.role === 'forward');
  // The kicker stands beside the ball on the center spot.
  kicker.x = PITCH.centerX - 19;
  kicker.y = PITCH.centerY;
  kicker.face = kickingTeam.side === 'home' ? 0 : Math.PI;
  glueBallTo(match.ball, kicker);
  match.ball.lastTouch = kicker;
  kicker.hasBall = true;
  match.controlled = match.home.players[4];
}

export function displayClock(match) {
  const shown = Math.min(90, Math.floor((match.clock / MATCH_SECONDS) * 90));
  const seconds = Math.floor((match.clock / MATCH_SECONDS) * 90 * 60) % 60;
  return `${String(shown).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function stepMatch(match, dt, rng) {
  match.phaseTime += dt;
  if (match.bannerTime > 0) match.bannerTime -= dt;
  if (match.crowd > 0.25) match.crowd = Math.max(0.25, match.crowd - dt * 0.25);

  if (match.phase === 'kickoff') {
    if (match.phaseTime >= KICKOFF_PAUSE_SECONDS) {
      match.phase = 'play';
      match.phaseTime = 0;
      match.banner = '';
    }
    return;
  }

  if (match.phase === 'goal') {
    if (match.phaseTime >= CELEBRATION_SECONDS) {
      const conceding = match.scorer === 'home' ? match.away : match.home;
      resetForKickoff(match, conceding);
      match.phase = 'kickoff';
      match.phaseTime = 0;
      match.banner = 'KICK OFF';
      match.bannerTime = KICKOFF_PAUSE_SECONDS;
      match.scorer = null;
    }
    return;
  }

  if (match.phase === 'fulltime') return;

  // phase === 'play'
  match.clock += dt;
  if (match.clock >= MATCH_SECONDS) {
    match.clock = MATCH_SECONDS;
    match.phase = 'fulltime';
    match.phaseTime = 0;
    match.banner = match.scoreHome > match.scoreAway
      ? 'FULL TIME — SENJA WIN'
      : match.scoreAway > match.scoreHome
        ? 'FULL TIME — DUSK WIN'
        : 'FULL TIME — DRAW';
    match.bannerTime = 999;
    match.lastEvent = 'fulltime';
    match.crowd = 0.9;
    return;
  }

  const crossed = ballCrossedGoalLine(match.ball);
  if (crossed) {
    if (crossed === 'right') {
      match.scoreHome += 1;
      match.scorer = 'home';
      match.banner = 'GOAL! SENJA SCORE';
    } else {
      match.scoreAway += 1;
      match.scorer = 'away';
      match.banner = 'GOAL! DUSK SCORE';
    }
    match.bannerTime = CELEBRATION_SECONDS;
    match.phase = 'goal';
    match.phaseTime = 0;
    match.lastEvent = 'goal';
    match.crowd = 1;
    for (const p of (match.scorer === 'home' ? match.home : match.away).players) {
      p.celebrate = CELEBRATION_SECONDS;
    }
    return;
  }

  // Out of bounds: throw-in off the touchline, goal kick behind the goal.
  const ball = match.ball;
  if (!ball.owner) {
    if (ball.y <= PITCH.top - 20 || ball.y >= PITCH.bottom + 20) {
      restartFromTouch(match, ball);
    } else if (ball.x <= PITCH.left - 20 || ball.x >= PITCH.right + 20) {
      restartGoalKick(match, ball);
    }
  }
}

function restartFromTouch(match, ball) {
  const throwTeam = ball.lastTouch && ball.lastTouch.team === 'home' ? match.away : match.home;
  const taker = throwTeam.players.find((p) => p.role === 'midfield');
  const y = ball.y <= PITCH.top ? PITCH.top + 10 : PITCH.bottom - 10;
  const x = Math.max(PITCH.left + 60, Math.min(PITCH.right - 60, ball.x));
  taker.x = x;
  taker.y = y;
  glueBallTo(match.ball, taker);
  taker.hasBall = true;
  match.banner = 'THROW-IN';
  match.bannerTime = 1.0;
  match.lastEvent = 'throwin';
}

function restartGoalKick(match, ball) {
  const defending = ball.x <= PITCH.left ? match.home : match.away;
  const keeper = keeperOf(defending);
  const kickX = defending.side === 'home' ? PITCH.left + 90 : PITCH.right - 90;
  keeper.x = kickX;
  keeper.y = PITCH.centerY;
  glueBallTo(match.ball, keeper);
  keeper.hasBall = true;
  match.banner = 'GOAL KICK';
  match.bannerTime = 1.0;
  match.lastEvent = 'goalkick';
}

export function scoreLine(match) {
  return `${match.scoreHome} : ${match.scoreAway}`;
}
