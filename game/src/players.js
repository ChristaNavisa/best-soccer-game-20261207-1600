// Senja Cup: the players on the pitch — moving, tiring, chasing the ball.
// One job: player motion and stamina. Decisions live in passing/pressing.

import {
  WALK_SPEED,
  SPRINT_SPEED,
  TIRED_SPEED,
  DRIBBLE_SPEED,
  SPRINT_DRAIN_PER_SECOND,
  STAMINA_REGEN_PER_SECOND,
  TIRED_BELOW,
  PLAYER_RADIUS,
} from './config.js';
import { clampToPitch, distance } from './pitch.js';

export function playerSpeed(player) {
  if (player.stamina <= TIRED_BELOW) return TIRED_SPEED;
  return player.sprinting ? SPRINT_SPEED : WALK_SPEED;
}

export function movePlayerToward(player, tx, ty, dt, speedScale = 1) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const len = Math.hypot(dx, dy);
  if (len < 2) {
    player.vx = 0;
    player.vy = 0;
    return;
  }
  const top = (player.hasBall ? DRIBBLE_SPEED : playerSpeed(player)) * speedScale;
  const step = Math.min(len, top * dt);
  player.x += (dx / len) * step;
  player.y += (dy / len) * step;
  player.vx = (dx / len) * top;
  player.vy = (dy / len) * top;
  player.face = Math.atan2(dy, dx);
  const held = clampToPitch(player.x, player.y, PLAYER_RADIUS);
  player.x = held.x;
  player.y = held.y;
}

export function spendStamina(player, dt) {
  if (player.sprinting && player.stamina > 0) {
    player.stamina = Math.max(0, player.stamina - SPRINT_DRAIN_PER_SECOND * dt);
    if (player.stamina <= 0) player.sprinting = false;
  } else {
    player.stamina = Math.min(100, player.stamina + STAMINA_REGEN_PER_SECOND * dt);
  }
}

export function nearestToBall(players, ball) {
  let best = null;
  let bestDistance = Infinity;
  for (const p of players) {
    const d = distance(p, ball);
    if (d < bestDistance) {
      bestDistance = d;
      best = p;
    }
  }
  return best;
}

export function nearestOpponentTo(player, opponents) {
  let best = null;
  let bestDistance = Infinity;
  for (const p of opponents) {
    const d = distance(p, player);
    if (d < bestDistance) {
      bestDistance = d;
      best = p;
    }
  }
  return { player: best, distance: bestDistance };
}

export function spreadTeammates(team, ball) {
  // Off-ball teammates drift toward open ground ahead of the ball.
  const forward = team.attacks === 'right' ? 1 : -1;
  for (const p of team.players) {
    if (p.role === 'keeper' || p.hasBall) continue;
    const anchorX = p.homeX + forward * 60 + (ball.x - p.homeX) * 0.25;
    const anchorY = p.homeY + (ball.y - p.homeY) * 0.3;
    p.moveTarget = { x: anchorX, y: anchorY };
  }
}

export function resetStamina(team) {
  for (const p of team.players) p.stamina = 100;
}
