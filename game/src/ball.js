// Senja Cup r3 — the ball: physics, loft, possession, the net and the
// woodwork. A shot that hits a post bounces back into play with a clang
// instead of vanishing, and a ball that crosses the line inside the posts
// is a goal the moment it does.

import { TUNING, PITCH, clamp, dist } from './config.js';

export function makeBall() {
  const cx = PITCH.x + PITCH.w / 2;
  const cy = PITCH.y + PITCH.h / 2;
  return {
    x: cx, y: cy, z: 0,
    vx: 0, vy: 0, vz: 0,
    owner: null, // player holding it, or null when loose
    lastTouch: null,
    trail: [], // recent positions, drawn as the shot's golden trail
    postHit: null, // {x, y} set for one frame when the woodwork is struck
    looseTimer: 0,
  };
}

export function placeAtCentre(ball) {
  ball.x = PITCH.x + PITCH.w / 2;
  ball.y = PITCH.y + PITCH.h / 2;
  ball.z = 0;
  ball.vx = 0; ball.vy = 0; ball.vz = 0;
  ball.owner = null;
  ball.trail.length = 0;
}

export function kickBall(ball, tx, ty, speed, loft, kicker) {
  const d = dist(ball.x, ball.y, tx, ty) || 1;
  ball.owner = null;
  ball.vx = ((tx - ball.x) / d) * speed;
  ball.vy = ((ty - ball.y) / d) * speed;
  ball.vz = loft || 0;
  ball.lastTouch = kicker || null;
  ball.looseTimer = 0;
}

// A shot: same as a kick, but the ball leaves the ground and the trail
// recorder switches on so the shot reads at speed.
export function shootBall(ball, tx, ty, power, kicker) {
  const speed = TUNING.shotSpeed * (0.72 + 0.5 * power);
  kickBall(ball, tx, ty, speed, TUNING.shotLoft * (0.5 + power), kicker);
}

// Returns 'goal-home' | 'goal-away' | 'post' | 'out' | null.
export function updateBall(ball, squad, dt) {
  ball.postHit = null;
  if (ball.owner) {
    const o = ball.owner;
    ball.x = o.x + (o.team === 'home' ? 16 : -16);
    ball.y = o.y + 10;
    ball.z = 0;
    ball.vx = o.vx;
    ball.vy = o.vy;
    ball.trail.length = 0;
    return null;
  }

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;
  if (ball.z > 0) {
    ball.vz -= 420 * dt;
    if (ball.z < 0) { ball.z = 0; ball.vz = 0; }
  }
  ball.vx *= TUNING.ballFriction;
  ball.vy *= TUNING.ballFriction;
  if (Math.hypot(ball.vx, ball.vy) < TUNING.ballStop) {
    ball.vx = 0;
    ball.vy = 0;
  }
  ball.looseTimer += dt;

  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 260) {
    ball.trail.push({ x: ball.x, y: ball.y, z: ball.z });
    if (ball.trail.length > 14) ball.trail.shift();
  } else if (ball.trail.length) {
    ball.trail.shift();
  }

  const cy = PITCH.y + PITCH.h / 2;
  const gh = PITCH.goalHalf;

  // Woodwork: the two posts of each goal. A low ball striking one bounces
  // back into play at a glancing angle.
  for (const gx of [PITCH.x, PITCH.x + PITCH.w]) {
    for (const py of [cy - gh, cy + gh]) {
      if (ball.z < 26 && dist(ball.x, ball.y, gx, py) < TUNING.ballRadius + 5) {
        const nx = (ball.x - gx) / (dist(ball.x, ball.y, gx, py) || 1);
        const ny = (ball.y - py) / (dist(ball.x, ball.y, gx, py) || 1);
        const dot = ball.vx * nx + ball.vy * ny;
        ball.vx = (ball.vx - 2 * dot * nx) * 0.55;
        ball.vy = (ball.vy - 2 * dot * ny) * 0.55;
        ball.x = gx + nx * (TUNING.ballRadius + 6);
        ball.y = py + ny * (TUNING.ballRadius + 6);
        ball.postHit = { x: gx, y: py };
        return 'post';
      }
    }
  }

  // Goal line: crossed inside the posts, low enough to count.
  if (ball.x <= PITCH.x - 2 && Math.abs(ball.y - cy) < gh && ball.z < 60) return 'goal-away';
  if (ball.x >= PITCH.x + PITCH.w + 2 && Math.abs(ball.y - cy) < gh && ball.z < 60) return 'goal-home';

  // Out of play: stop the ball at the touchline for a restart.
  if (ball.x < PITCH.x - 30 || ball.x > PITCH.x + PITCH.w + 30) return 'out';
  if (ball.y < PITCH.y - 30 || ball.y > PITCH.y + PITCH.h + 30) return 'out';
  if (ball.x < PITCH.x) ball.x = PITCH.x;
  if (ball.x > PITCH.x + PITCH.w) ball.x = PITCH.x + PITCH.w;
  if (ball.y < PITCH.y) ball.y = PITCH.y;
  if (ball.y > PITCH.y + PITCH.h) ball.y = PITCH.y + PITCH.h;
  return null;
}

// A loose ball close to a player is trapped: first touch wins it. The
// player who just kicked it cannot trap it straight back: the ball has to
// travel for a third of a second first, or every shot becomes a rebound
// the shooter takes again.
export function tryTrap(ball, squad) {
  if (ball.owner || ball.z > 26) return null;
  let best = null;
  let bestD = 1e9;
  for (const p of squad) {
    if (p.dive) continue;
    if (p === ball.lastTouch && ball.looseTimer < 0.35) continue;
    const d = dist(p.x, p.y, ball.x, ball.y);
    if (d < bestD) { bestD = d; best = p; }
  }
  if (best && bestD < TUNING.interceptRadius + 4) {
    ball.owner = best;
    ball.vx = 0;
    ball.vy = 0;
    ball.vz = 0;
    ball.z = 0;
    return best;
  }
  return null;
}

// A keeper's dive that meets a live ball smothers it. A keeper standing
// in the ball's path blocks it even without diving. Returns 'save' or,
// when the keeper spills it, 'spill' with the ball left loose.
export function tryKeeperSave(ball, keeper, spillChance) {
  if (!keeper || ball.owner) return null;
  if (ball.z > 70) return null;
  const d = dist(keeper.x, keeper.y, ball.x, ball.y);
  if (!keeper.dive) {
    // Body block: the keeper is already on the shot's line.
    if (d < 26) {
      ball.owner = keeper;
      ball.vx = 0; ball.vy = 0; ball.vz = 0; ball.z = 0;
      return 'save';
    }
    return null;
  }
  if (d < TUNING.ballRadius + 30) {
    if (Math.random() < spillChance) {
      ball.vx = (Math.random() - 0.5) * 320;
      ball.vy = (Math.random() < 0.5 ? -1 : 1) * 260;
      ball.vz = 90;
      ball.lastTouch = keeper;
      return 'spill';
    }
    ball.owner = keeper;
    ball.vx = 0; ball.vy = 0; ball.vz = 0; ball.z = 0;
    return 'save';
  }
  return null;
}
