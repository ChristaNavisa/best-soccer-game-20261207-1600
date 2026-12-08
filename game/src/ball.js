// Senja Cup — the ball: physics, loft, possession and the net.
// One job: how the ball moves, who has it, and when it is a goal.

import { PITCH, TUNE } from './config.js';
import { goalMouth } from './pitch.js';

export function makeBall() {
  const cx = PITCH.x + PITCH.width / 2;
  const cy = PITCH.y + PITCH.height / 2;
  return {
    x: cx,
    y: cy,
    z: 0, // height above the turf; a shot rises, then drops
    vx: 0,
    vy: 0,
    vz: 0,
    owner: null,
    lastTouch: null,
    trail: [], // recent positions, for the golden shot trail
    inNet: false,
  };
}

export function placeBallCenter(ball) {
  ball.x = PITCH.x + PITCH.width / 2;
  ball.y = PITCH.y + PITCH.height / 2;
  ball.z = 0;
  ball.vx = 0;
  ball.vy = 0;
  ball.vz = 0;
  ball.owner = null;
  ball.lastTouch = null;
  ball.trail = [];
  ball.inNet = false;
}

// A kick: the ball leaves the foot with speed and (for shots) lift.
export function kickBall(ball, tx, ty, speed, loft, kicker) {
  const dx = tx - ball.x;
  const dy = ty - ball.y;
  const dist = Math.hypot(dx, dy) || 1;
  ball.owner = null;
  ball.vx = (dx / dist) * speed;
  ball.vy = (dy / dist) * speed;
  ball.vz = loft || 0;
  ball.lastTouch = kicker || null;
  ball.trail = [];
}

// Did the ball just cross a goal line inside the mouth? Returns 'sen',
// 'sam' or null — the team that SCORED.
export function crossedGoalLine(ball) {
  for (const side of [0, 1]) {
    const mouth = goalMouth(side);
    const crossed = side === 0
      ? ball.x - TUNE.ballRadius <= mouth.x
      : ball.x + TUNE.ballRadius >= mouth.x;
    if (crossed && ball.y > mouth.top + 4 && ball.y < mouth.bottom - 4) {
      return side === 0 ? 'sam' : 'sen';
    }
  }
  return null;
}

export function updateBall(g, dt) {
  const ball = g.ball;
  if (ball.owner) {
    // Ride just ahead of the carrier's boot.
    const carrier = ball.owner;
    const fx = carrier.face;
    ball.x = carrier.x + fx * 16;
    ball.y = carrier.y + 8;
    ball.z = 0;
    ball.vx = carrier.vx;
    ball.vy = carrier.vy;
    ball.vz = 0;
    ball.trail = [];
    return;
  }

  ball.trail.push({ x: ball.x, y: ball.y, z: ball.z });
  if (ball.trail.length > 14) ball.trail.shift();

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;
  if (ball.z > 0) ball.vz -= 620 * dt;
  if (ball.z <= 0) {
    ball.z = 0;
    ball.vz = 0;
  }
  ball.vx *= TUNE.ballFriction;
  ball.vy *= TUNE.ballFriction;
  if (Math.hypot(ball.vx, ball.vy) < TUNE.ballStop) {
    ball.vx = 0;
    ball.vy = 0;
  }

  // A loose ball is trapped by the first player who reaches it.
  if (ball.z < 26) {
    for (const p of g.players) {
      const d = Math.hypot(p.x - ball.x, p.y - ball.y);
      if (d < TUNE.trapRange) {
        ball.owner = p;
        ball.lastTouch = p;
        ball.vx = 0;
        ball.vy = 0;
        ball.vz = 0;
        break;
      }
    }
  }
}

// Keep the ball inside the stadium walls (goal mouths excepted: the
// match checks for a goal before this runs).
export function keepBallInPlay(ball) {
  const p = PITCH;
  const r = TUNE.ballRadius;
  if (ball.y < p.y + r) {
    ball.y = p.y + r;
    ball.vy = Math.abs(ball.vy) * 0.4;
  }
  if (ball.y > p.y + p.height - r) {
    ball.y = p.y + p.height - r;
    ball.vy = -Math.abs(ball.vy) * 0.4;
  }
  const cy = p.y + p.height / 2;
  const inMouth = ball.y > cy - p.goalMouth / 2 && ball.y < cy + p.goalMouth / 2;
  if (!inMouth) {
    if (ball.x < p.x + r) {
      ball.x = p.x + r;
      ball.vx = Math.abs(ball.vx) * 0.4;
    }
    if (ball.x > p.x + p.width - r) {
      ball.x = p.x + p.width - r;
      ball.vx = -Math.abs(ball.vx) * 0.4;
    }
  }
}
