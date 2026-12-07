// Senja Cup r3 — players: movement, stamina, support runs, pressing and
// the keeper. The keeper is the r3 headline: it holds the line between ball
// and goal, shuffles with the play, and dives at a shot after a reaction
// delay set by the difficulty tier.

import { TUNING, PITCH, TEAMS, clamp, dist, angleTo, formationSpots } from './config.js';

let nextId = 1;

export function makePlayer(team, role, x, y) {
  const kit = TEAMS[team];
  return {
    id: nextId++,
    team,
    role,
    x,
    y,
    homeX: x,
    homeY: y,
    vx: 0,
    vy: 0,
    stamina: 100,
    sprinting: false,
    tackleCd: 0,
    dive: null, // {tx, ty, t, dur} while the keeper is diving
    diveCd: 0,
    name: role === 'GK' ? 'Kiper' : role === 'FW' ? 'Striker' : role === 'MF' ? 'Gelandang' : 'Bek',
  };
}

export function makeSquad() {
  const squad = [];
  for (const team of ['home', 'away']) {
    for (const spot of formationSpots(team)) {
      squad.push(makePlayer(team, spot.role, spot.x, spot.y));
    }
  }
  return squad;
}

export function keeperOf(squad, team) {
  return squad.find((p) => p.team === team && p.role === 'GK');
}

export function moveToward(p, tx, ty, speed, dt) {
  const d = dist(p.x, p.y, tx, ty);
  if (d < 2) {
    p.vx *= 0.8;
    p.vy *= 0.8;
    return;
  }
  const s = Math.min(speed, (d / dt) * 0.9);
  p.vx = ((tx - p.x) / d) * s;
  p.vy = ((ty - p.y) / d) * s;
}

export function applyMotion(p, dt) {
  p.x = clamp(p.x + p.vx * dt, PITCH.x - 20, PITCH.x + PITCH.w + 20);
  p.y = clamp(p.y + p.vy * dt, PITCH.y - 20, PITCH.y + PITCH.h + 20);
  p.vx *= 0.86;
  p.vy *= 0.86;
}

export function drainStamina(p, sprinting, dt) {
  if (sprinting) {
    p.stamina = Math.max(0, p.stamina - TUNING.sprintDrain * dt);
  } else {
    p.stamina = Math.min(100, p.stamina + TUNING.staminaRegen * dt);
  }
  p.sprinting = sprinting;
}

export function speedOf(p, sprinting) {
  const base = sprinting && p.stamina > 1 ? TUNING.sprintSpeed : TUNING.walkSpeed;
  const tired = 0.72 + 0.28 * (p.stamina / 100);
  return base * tired;
}

// --- Keeper ----------------------------------------------------------------
// Holds the goal line: stands on the segment between the ball and the goal
// centre, a step off the line, shuffling as the ball moves. When a shot is
// flying at its goal it waits out its reaction delay, then dives at the
// crossing point. Returns 'save' when a dive meets the ball.
export function keeperUpdate(k, ball, diff, dt) {
  k.diveCd = Math.max(0, k.diveCd - dt);
  const goalX = k.team === 'home' ? PITCH.x : PITCH.x + PITCH.w;
  const dir = k.team === 'home' ? 1 : -1; // keeper faces into the pitch
  const cy = PITCH.y + PITCH.h / 2;

  if (k.dive) {
    k.dive.t += dt;
    const f = Math.min(1, Math.max(0, k.dive.t / k.dive.dur));
    k.x = k.dive.x0 + (k.dive.tx - k.dive.x0) * f;
    k.y = k.dive.y0 + (k.dive.ty - k.dive.y0) * f;
    if (f >= 1) {
      k.dive = null;
      k.diveCd = 0.7;
    }
    return null;
  }

  // A shot is incoming: ball fast, moving toward this goal, low enough.
  const towardGoal = (k.team === 'home' ? ball.vx < -240 : ball.vx > 240) && ball.z < 90;
  if (towardGoal && k.diveCd <= 0) {
    const timeToLine = Math.abs((goalX - ball.x) / (ball.vx || 1));
    const crossY = ball.y + ball.vy * timeToLine;
    const reach = PITCH.goalHalf * diff.keeperReach;
    if (Math.abs(crossY - cy) <= reach + 30 && timeToLine < 1.6) {
      const delay = diff.keeperReaction;
      const diveDur = Math.max(0.12, (timeToLine - delay) * 0.7);
      k.dive = {
        x0: k.x, y0: k.y,
        tx: goalX + dir * 14,
        ty: clamp(crossY, cy - reach, cy + reach),
        t: -delay, // negative time = still reacting, not yet moving
        dur: diveDur,
      };
      return 'diving';
    }
  }

  // Claim a slow ball rolling into the box.
  const inBox = k.team === 'home'
    ? ball.x < PITCH.x + PITCH.boxW && Math.abs(ball.y - cy) < PITCH.boxH / 2
    : ball.x > PITCH.x + PITCH.w - PITCH.boxW && Math.abs(ball.y - cy) < PITCH.boxH / 2;
  const ballSpeed = Math.hypot(ball.vx, ball.vy);
  if (inBox && ballSpeed < 130 && !ball.owner) {
    moveToward(k, ball.x, ball.y, TUNING.walkSpeed * 1.05, dt);
    applyMotion(k, dt);
    return null;
  }

  // Hold the line: halfway between the goal line and the ball, tracking the
  // ball's angle so the keeper is never caught flat on the wrong post.
  const t = clamp(0.28 + 0.18 * (1 - Math.abs(ball.x - goalX) / PITCH.w), 0.2, 0.5);
  const holdX = goalX + dir * 26;
  const holdY = clamp(cy + (ball.y - cy) * t, cy - PITCH.goalHalf + 12, cy + PITCH.goalHalf - 12);
  moveToward(k, holdX, holdY, TUNING.walkSpeed * 0.9, dt);
  applyMotion(k, dt);
  return null;
}

// --- Outfield AI -----------------------------------------------------------
// Teammates of the carrier push ahead into space; the striker times a run
// beyond the defensive line so a through ball has somewhere to go.
export function supportRuns(squad, ball, dt) {
  const carrier = ball.owner;
  if (!carrier) return;
  const dir = carrier.team === 'home' ? 1 : -1;
  for (const p of squad) {
    if (p.team !== carrier.team || p === carrier || p.role === 'GK') continue;
    const ahead = p.role === 'FW'
      ? carrier.x + dir * 170
      : carrier.x + dir * 90;
    const ty = clamp(p.homeY + (carrier.y - p.homeY) * 0.35, PITCH.y + 30, PITCH.y + PITCH.h - 30);
    const tx = clamp(ahead, PITCH.x + 40, PITCH.x + PITCH.w - 40);
    if (dist(p.x, p.y, tx, ty) > 26) {
      moveToward(p, tx, ty, TUNING.walkSpeed * 0.72, dt);
      applyMotion(p, dt);
    }
  }
}

// The two nearest defenders close the carrier down; one tackles when close.
// Returns the tackler when a tackle lands.
export function pressUpdate(squad, ball, diff, dt) {
  if (!ball.owner) return null;
  const carrier = ball.owner;
  const defenders = squad
    .filter((p) => p.team !== carrier.team && p.role !== 'GK')
    .sort((a, b) => dist(a.x, a.y, carrier.x, carrier.y) - dist(b.x, b.y, carrier.x, carrier.y));
  let landed = null;
  defenders.slice(0, 2).forEach((d, i) => {
    d.tackleCd = Math.max(0, d.tackleCd - dt);
    const speed = TUNING.walkSpeed * diff.pressSpeed * (i === 0 ? 1.12 : 0.9);
    moveToward(d, carrier.x, carrier.y, speed, dt);
    applyMotion(d, dt);
    if (i === 0 && d.tackleCd <= 0 && dist(d.x, d.y, carrier.x, carrier.y) < TUNING.tackleRadius) {
      d.tackleCd = TUNING.tackleCooldown;
      landed = d;
    }
  });
  // The rest hold their shape, drifting back toward home spots.
  for (const p of defenders.slice(2)) {
    if (dist(p.x, p.y, p.homeX, p.homeY) > 30) {
      moveToward(p, p.homeX, p.homeY, TUNING.walkSpeed * 0.6, dt);
      applyMotion(p, dt);
    }
  }
  return landed;
}

// Away-team brain: dribble up the pitch, pass when pressed, shoot in range.
// Returns an action {type:'pass'|'shoot'|'through', ...} or null.
export function awayBrain(squad, ball, diff, dt, state) {
  const carrier = ball.owner;
  if (!carrier || carrier.team !== 'away') return null;
  state.think = (state.think || 0) - dt;
  const goalX = PITCH.x;
  const goalY = PITCH.y + PITCH.h / 2;
  const dGoal = dist(carrier.x, carrier.y, goalX, goalY);
  if (dGoal < diff.awayShotRange && state.think <= 0) {
    state.think = 0.7 + Math.random() * 0.5;
    return { type: 'shoot', tx: goalX, ty: goalY + (Math.random() - 0.5) * 90 };
  }
  const nearest = squad
    .filter((p) => p.team === 'home' && p.role !== 'GK')
    .reduce((best, p) => Math.min(best, dist(p.x, p.y, carrier.x, carrier.y)), 9999);
  if (nearest < 46 && state.think <= 0) {
    state.think = 0.9;
    const mates = squad.filter((p) => p.team === 'away' && p !== carrier && p.role !== 'GK');
    const mate = mates[Math.floor(Math.random() * mates.length)];
    if (mate) return { type: 'pass', target: mate };
  }
  // Dribble toward goal, hugging the open lane.
  const tx = goalX + 60;
  const ty = carrier.y + (goalY - carrier.y) * 0.15;
  moveToward(carrier, tx, ty, TUNING.walkSpeed * 0.94, dt);
  applyMotion(carrier, dt);
  return null;
}
