// Senja Cup: shooting — aim, power, the rising ball, and the keeper's answer.
// One job: turning a shot into a goal, a save, or a miss.

import { SHOT_SPEED, KEEPER_SAVE_RADIUS } from './config.js';
import { PITCH, distance } from './pitch.js';
import { kickBall } from './ball.js';
import { keeperOf } from './teams.js';

export function shootAtGoal(ball, shooter, team, aimFraction, power = 1) {
  const mouthTop = PITCH.goalTop;
  const mouthBottom = PITCH.goalBottom;
  const aimY = mouthTop + (mouthBottom - mouthTop) * aimFraction;
  const aimX = team.attacks === 'right' ? PITCH.right + 6 : PITCH.left - 6;
  kickBall(ball, aimX, aimY, SHOT_SPEED * power, 130);
  ball.lastTouch = shooter;
  shooter.hasBall = false;
  return { aimX, aimY };
}

// The keeper dives at the ball once it is close. Returns 'save' or 'none'.
// A central shot is the keeper's to catch; a shot placed wide beats them.
export function keeperAnswer(keeper, ball, rng) {
  if (ball.owner) return 'none';
  const d = distance(keeper, ball);
  if (d > KEEPER_SAVE_RADIUS) return 'none';
  const edge = Math.abs(ball.y - PITCH.centerY) / (PITCH.goalBottom - PITCH.centerY);
  if (rng.chance(0.7 - edge * 0.5)) return 'save';
  return 'none';
}

export function keeperDiveTarget(keeper, ball) {
  return { x: ball.x, y: ball.y };
}

export function shotOnTarget(aimY) {
  return aimY >= PITCH.goalTop + 6 && aimY <= PITCH.goalBottom - 6;
}

export function keeperCatch(ball, keeper) {
  ball.owner = keeper;
  ball.lastTouch = keeper;
  keeper.hasBall = true;
  ball.vx = 0;
  ball.vy = 0;
  ball.vz = 0;
  ball.z = 0;
}
