// Senja Cup: passing — picking a teammate and leading the ball to their run.
// One job: the pass. It rewards shaping a move, not chasing the ball.

import { PASS_SPEED } from './config.js';
import { distance, goalTarget } from './pitch.js';
import { kickBall } from './ball.js';

function scorePassTarget(carrier, mate, team) {
  const forward = team.attacks === 'right' ? 1 : -1;
  const ahead = (mate.x - carrier.x) * forward;
  const gap = distance(carrier, mate);
  if (gap < 30) return -1000;
  let score = ahead * 0.9 - Math.abs(mate.y - carrier.y) * 0.25;
  if (mate.role === 'forward') score += 40;
  if (mate.role === 'midfield') score += 18;
  return score;
}

export function bestPassTarget(carrier, team) {
  let best = null;
  let bestScore = -Infinity;
  for (const mate of team.players) {
    if (mate === carrier || mate.role === 'keeper') continue;
    const score = scorePassTarget(carrier, mate, team);
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

// Lead the receiver: aim where they will be, not where they stand.
export function throughBallLead(receiver, carrier, team) {
  const forward = team.attacks === 'right' ? 1 : -1;
  const runX = receiver.x + forward * 70;
  const runY = receiver.y + (receiver.homeY - receiver.y) * 0.2;
  return { x: runX, y: runY };
}

export function playPass(ball, carrier, team, target) {
  if (!target) return false;
  const lead = throughBallLead(target, carrier, team);
  kickBall(ball, lead.x, lead.y, PASS_SPEED, 0);
  ball.lastTouch = carrier;
  carrier.hasBall = false;
  return true;
}

export function passToPoint(ball, carrier, x, y) {
  kickBall(ball, x, y, PASS_SPEED, 0);
  ball.lastTouch = carrier;
  carrier.hasBall = false;
}

// The pass a human asks for: Space passes to the best runner in the
// direction the carrier faces; a mouse click on a teammate passes to them.
export function humanPass(ball, carrier, team, mate) {
  const target = mate || bestPassTarget(carrier, team);
  return playPass(ball, carrier, team, target);
}

export function shootTargetFor(team, aimY) {
  const mouth = goalTarget(team.attacks, aimY);
  return mouth;
}
