// Staged scenes for the entry's screenshots. One clear job: put the match
// in a fixed, readable state for one named shot, so the same URL always
// renders the same frame.

import { MATCH_SECONDS, PITCH } from './config.js';
import { goalMouthBottom, goalMouthTop } from './world.js';

function placePlayer(player, fx, fy) {
  player.x = PITCH.x + fx * PITCH.w;
  player.y = PITCH.y + fy * PITCH.h;
  player.vx = 0;
  player.vy = 0;
}

function setScore(world, home, away) {
  world.score.home = home;
  world.score.away = away;
}

export function applyShot(world, shot) {
  const home = world.players.filter((p) => p.team === 'home');
  const away = world.players.filter((p) => p.team === 'away');
  const homeFw = home.find((p) => p.role === 'FW');
  const homeMf = home.find((p) => p.role === 'MF');
  const awayFw = away.find((p) => p.role === 'FW');
  if (shot === 'start') {
    world.clock = MATCH_SECONDS;
    setScore(world, 0, 0);
    world.phase = 'play';
    world.phaseTime = 0;
    world.message = '';
    world.crowdJump = 0;
    return;
  }
  if (shot === 'play') {
    // Mid-match: Senja's forward carries the ball into the final third
    // while Rembulan's pressers close in; the clock reads 01:37.
    world.clock = 97;
    setScore(world, 0, 0);
    world.phase = 'play';
    world.phaseTime = 0;
    world.message = '';
    world.crowdJump = 0;
    placePlayer(homeFw, 0.68, 0.42);
    placePlayer(homeMf, 0.55, 0.62);
    placePlayer(home[1], 0.4, 0.24);
    placePlayer(home[2], 0.38, 0.78);
    placePlayer(home[0], 0.06, 0.5);
    placePlayer(awayFw, 0.72, 0.52);
    placePlayer(away[3], 0.62, 0.3);
    placePlayer(away[1], 0.5, 0.66);
    placePlayer(away[2], 0.52, 0.82);
    placePlayer(away[0], 0.94, 0.5);
    world.ball.owner = homeFw;
    world.ball.x = homeFw.x + 16;
    world.ball.y = homeFw.y + 4;
    world.ball.vx = 0;
    world.ball.vy = 0;
    world.controlled = homeFw;
    return;
  }
  if (shot === 'goal') {
    // The ball is in the net, the crowd is up, GOAL! is on the screen.
    world.clock = 79;
    setScore(world, 2, 0);
    world.phase = 'goal';
    world.phaseTime = 0.6;
    world.goalScorer = 'home';
    world.message = 'GOAL!';
    world.crowdJump = 1;
    world.ball.owner = null;
    world.ball.x = PITCH.x + PITCH.w + 12;
    world.ball.y = (goalMouthTop() + goalMouthBottom()) / 2;
    world.ball.vx = 0;
    world.ball.vy = 0;
    placePlayer(homeFw, 0.9, 0.42);
    placePlayer(homeMf, 0.78, 0.6);
    placePlayer(home[1], 0.6, 0.24);
    placePlayer(home[2], 0.58, 0.76);
    placePlayer(home[0], 0.06, 0.5);
    placePlayer(awayFw, 0.7, 0.5);
    placePlayer(away[3], 0.66, 0.32);
    placePlayer(away[1], 0.55, 0.68);
    placePlayer(away[2], 0.5, 0.82);
    placePlayer(away[0], 0.94, 0.5);
    world.controlled = homeFw;
    return;
  }
  if (shot === 'end') {
    // Full time: 2-1 to Senja, the whistle has gone.
    world.clock = 0;
    setScore(world, 2, 1);
    world.phase = 'fulltime';
    world.phaseTime = 0;
    world.goalScorer = null;
    world.message = 'FULL TIME';
    world.crowdJump = 0;
    world.ball.owner = null;
    world.ball.x = PITCH.x + PITCH.w * 0.5;
    world.ball.y = PITCH.y + PITCH.h * 0.5;
    world.ball.vx = 0;
    world.ball.vy = 0;
    placePlayer(homeFw, 0.58, 0.44);
    placePlayer(homeMf, 0.44, 0.58);
    placePlayer(home[1], 0.3, 0.26);
    placePlayer(home[2], 0.28, 0.74);
    placePlayer(home[0], 0.06, 0.5);
    placePlayer(awayFw, 0.62, 0.56);
    placePlayer(away[3], 0.5, 0.3);
    placePlayer(away[1], 0.42, 0.68);
    placePlayer(away[2], 0.4, 0.8);
    placePlayer(away[0], 0.94, 0.5);
    world.controlled = homeFw;
  }
}
