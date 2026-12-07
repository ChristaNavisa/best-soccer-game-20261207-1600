// Senja Cup: the ball — where it is, how fast it moves, how high it flies.
// One job: ball physics. No rules live here, only motion.

import { PITCH } from './pitch.js';
import { BALL_FRICTION, BALL_RADIUS } from './config.js';

export function makeBall() {
  return {
    x: PITCH.centerX,
    y: PITCH.centerY,
    z: 0,
    vz: 0,
    vx: 0,
    vy: 0,
    owner: null,
    lastTouch: null,
    moving: false,
    keeperTested: false,
  };
}

export function ballSpeed(ball) {
  return Math.hypot(ball.vx, ball.vy);
}

export function kickBall(ball, targetX, targetY, speed, lift = 0) {
  const dx = targetX - ball.x;
  const dy = targetY - ball.y;
  const len = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / len) * speed;
  ball.vy = (dy / len) * speed;
  ball.vz = lift;
  ball.owner = null;
  ball.moving = true;
  ball.keeperTested = false;
}

export function glueBallTo(ball, player) {
  const fx = Math.cos(player.face);
  const fy = Math.sin(player.face);
  ball.x = player.x + fx * (BALL_RADIUS + 12);
  ball.y = player.y + fy * (BALL_RADIUS + 12);
  ball.z = 0;
  ball.vz = 0;
  ball.vx = 0;
  ball.vy = 0;
  ball.owner = player;
  ball.moving = false;
}

export function stepBall(ball, dt) {
  if (ball.owner) return;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;
  if (ball.z > 0) ball.vz -= 520 * dt;
  if (ball.z <= 0) {
    ball.z = 0;
    if (ball.vz < -60) ball.vz = -ball.vz * 0.35;
    else ball.vz = 0;
  }
  const drag = Math.max(0, 1 - BALL_FRICTION * dt * 3.2);
  ball.vx *= drag;
  ball.vy *= drag;
  if (ballSpeed(ball) < 8) {
    ball.vx = 0;
    ball.vy = 0;
    ball.moving = false;
  }
  // The touchlines hold the ball only loosely: it may roll a little past them
  // so the match can spot it out and restart. Inside the goal mouth the ball
  // may travel into the net instead of stopping at the line.
  const inMouth = ball.y >= PITCH.goalTop && ball.y <= PITCH.goalBottom;
  if (!inMouth) {
    ball.x = Math.max(PITCH.left + 4, Math.min(PITCH.right - 4, ball.x));
  } else {
    ball.x = Math.max(PITCH.left - 24, Math.min(PITCH.right + 24, ball.x));
  }
  ball.y = Math.max(PITCH.top - 26, Math.min(PITCH.bottom + 26, ball.y));
}

export function ballCrossedGoalLine(ball) {
  if (ball.y < PITCH.goalTop || ball.y > PITCH.goalBottom) return null;
  if (ball.x <= PITCH.left - 2) return 'left';
  if (ball.x >= PITCH.right + 2) return 'right';
  return null;
}
