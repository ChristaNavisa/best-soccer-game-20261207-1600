// Senja Cup: the screenshot scenes — fixed, readable moments of the match.
// One job: reading ?shot= from the address and staging that exact scene.

import { PITCH } from './pitch.js';
import { glueBallTo } from './ball.js';

export function readShotParams() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot') || '';
  const seed = Number.parseInt(params.get('seed') || '1', 10) || 1;
  return { shot, seed };
}

// Put a player at an exact spot for a staged scene.
function place(player, fx, fy) {
  player.x = PITCH.left + fx * PITCH.w;
  player.y = PITCH.top + fy * PITCH.h;
  player.homeX = player.x;
  player.homeY = player.y;
  player.vx = 0;
  player.vy = 0;
  player.hasBall = false;
  player.stamina = 100;
}

function stageKickoff(match) {
  match.phase = 'kickoff';
  match.phaseTime = 0;
  match.clock = 0;
  match.scoreHome = 0;
  match.scoreAway = 0;
  match.banner = 'KICK OFF';
  match.bannerTime = 999;
  match.crowd = 0.35;
  const forward = match.home.players[4];
  forward.x = PITCH.centerX - 19;
  forward.y = PITCH.centerY;
  forward.face = 0;
  glueBallTo(match.ball, forward);
  forward.hasBall = true;
  match.controlled = forward;
}

function stagePlay(match) {
  match.phase = 'play';
  match.phaseTime = 0;
  match.clock = 57;
  match.scoreHome = 1;
  match.scoreAway = 0;
  match.banner = '';
  match.bannerTime = 0;
  match.crowd = 0.55;
  const h = match.home.players;
  const a = match.away.players;
  place(h[0], 0.05, 0.5);
  place(h[1], 0.24, 0.24);
  place(h[2], 0.26, 0.76);
  place(h[3], 0.46, 0.42);
  place(h[4], 0.58, 0.58);
  place(a[0], 0.95, 0.5);
  place(a[1], 0.76, 0.26);
  place(a[2], 0.74, 0.74);
  place(a[3], 0.56, 0.62);
  place(a[4], 0.44, 0.36);
  // The through ball is on its way: the number 8 leads it, the 9 runs ahead.
  const carrier = h[3];
  carrier.stamina = 62;
  carrier.face = 0.3;
  match.ball.x = PITCH.left + 0.52 * PITCH.w;
  match.ball.y = PITCH.top + 0.48 * PITCH.h;
  match.ball.z = 0;
  match.ball.vx = 300;
  match.ball.vy = 60;
  match.ball.owner = null;
  match.ball.lastTouch = carrier;
  match.ball.moving = true;
  match.controlled = h[4];
  h[4].face = -0.4;
}

function stageGoal(match) {
  match.phase = 'goal';
  match.phaseTime = 0.4;
  match.clock = 112;
  match.scoreHome = 2;
  match.scoreAway = 1;
  match.banner = 'GOAL! SENJA SCORE';
  match.bannerTime = 999;
  match.crowd = 1;
  match.scorer = 'home';
  const h = match.home.players;
  const a = match.away.players;
  place(h[0], 0.06, 0.5);
  place(h[1], 0.3, 0.3);
  place(h[2], 0.34, 0.7);
  place(h[3], 0.82, 0.44);
  place(h[4], 0.9, 0.56);
  place(a[0], 0.96, 0.62);
  place(a[1], 0.8, 0.3);
  place(a[2], 0.78, 0.72);
  place(a[3], 0.6, 0.5);
  place(a[4], 0.5, 0.4);
  for (const p of h) p.celebrate = 2.6;
  // The ball rests inside the right net.
  match.ball.x = PITCH.right + 14;
  match.ball.y = PITCH.centerY - 10;
  match.ball.z = 0;
  match.ball.vx = 0;
  match.ball.vy = 0;
  match.ball.owner = null;
  match.ball.moving = false;
  match.controlled = h[4];
}

function stageEnd(match) {
  match.phase = 'fulltime';
  match.phaseTime = 0;
  match.clock = 150;
  match.scoreHome = 2;
  match.scoreAway = 1;
  match.banner = 'FULL TIME — SENJA WIN';
  match.bannerTime = 999;
  match.crowd = 0.9;
  const h = match.home.players;
  const a = match.away.players;
  place(h[0], 0.07, 0.5);
  place(h[1], 0.3, 0.28);
  place(h[2], 0.32, 0.72);
  place(h[3], 0.52, 0.42);
  place(h[4], 0.6, 0.58);
  place(a[0], 0.93, 0.5);
  place(a[1], 0.72, 0.3);
  place(a[2], 0.7, 0.7);
  place(a[3], 0.5, 0.5);
  place(a[4], 0.42, 0.44);
  for (const p of h) p.celebrate = 2.6;
  match.ball.x = PITCH.centerX;
  match.ball.y = PITCH.centerY;
  match.ball.z = 0;
  match.ball.vx = 0;
  match.ball.vy = 0;
  match.ball.owner = null;
  match.ball.moving = false;
  match.controlled = h[4];
}

const STAGES = {
  start: stageKickoff,
  play: stagePlay,
  goal: stageGoal,
  end: stageEnd,
};

// Stage the named scene and freeze the match there. Returns true when staged.
export function applyShot(match, shot) {
  const stage = STAGES[shot];
  if (!stage) return false;
  stage(match);
  window.__shotReady = true;
  return true;
}
