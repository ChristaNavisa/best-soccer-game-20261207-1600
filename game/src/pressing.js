// Senja Cup: defending — the press, the mark, and the keeper.
// One job: what the team without the ball does.

import { TACKLE_RADIUS, TACKLE_COOLDOWN_SECONDS, KEEPER_DIVE_SPEED } from './config.js';
import { PITCH, distance, goalMouth } from './pitch.js';
import { nearestToBall, movePlayerToward } from './players.js';

export function pressBall(defenders, ball, dt) {
  const presser = nearestToBall(defenders, ball);
  if (!presser) return;
  movePlayerToward(presser, ball.x, ball.y, dt, 1.06);
  presser.moveTarget = null;
}

export function markOpponents(defenders, attackers, ball) {
  // Everyone except the presser takes the goalside of an attacker.
  const presser = nearestToBall(defenders, ball);
  const taken = new Set();
  for (const d of defenders) {
    if (d === presser || d.role === 'keeper') continue;
    let best = null;
    let bestScore = -Infinity;
    for (const a of attackers) {
      if (a.role === 'keeper' || taken.has(a.id)) continue;
      const score = -distance(d, a) + (a.role === 'forward' ? 60 : 0);
      if (score > bestScore) {
        bestScore = score;
        best = a;
      }
    }
    if (best) {
      taken.add(best.id);
      const gx = best.x + (best.team === 'home' ? -46 : 46);
      d.moveTarget = { x: gx, y: best.y };
    }
  }
}

export function placeKeeper(keeper, ball, dt) {
  // The keeper shuffles along the goal line, tracking the ball, ready to dive.
  const mouth = goalMouth(keeper.team === 'home' ? 'left' : 'right');
  const guardX = keeper.team === 'home' ? PITCH.left + 16 : PITCH.right - 16;
  const wantY = Math.max(mouth.top + 24, Math.min(mouth.bottom - 24, ball.y));
  const dy = wantY - keeper.y;
  keeper.y += Math.max(-KEEPER_DIVE_SPEED * dt, Math.min(KEEPER_DIVE_SPEED * dt, dy));
  keeper.x += (guardX - keeper.x) * Math.min(1, 6 * dt);
  keeper.face = keeper.team === 'home' ? 0 : Math.PI;
}

export function tryTackle(defender, carrier, ball, rng) {
  if (defender.tackleCooldown > 0) return false;
  if (distance(defender, carrier) > TACKLE_RADIUS) return false;
  defender.tackleCooldown = TACKLE_COOLDOWN_SECONDS;
  // A tackle is a contest, not a certainty: the carrier keeps the ball
  // often enough for an attack to develop.
  const tired = defender.stamina < 25;
  if (rng.chance(tired ? 0.35 : 0.55)) {
    carrier.hasBall = false;
    ball.owner = defender;
    ball.lastTouch = defender;
    defender.hasBall = true;
    return true;
  }
  return false;
}

export function coolTackles(players, dt) {
  for (const p of players) {
    if (p.tackleCooldown > 0) p.tackleCooldown -= dt;
  }
}
