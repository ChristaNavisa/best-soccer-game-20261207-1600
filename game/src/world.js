// Senja Cup match state and rules: players, the ball, pressing, through
// balls, aimed shots, stamina, goals and the clock. One clear job: advance
// the match one step at a time; drawing lives in render.js.

import {
  BALL_FRICTION,
  BALL_R,
  DRIBBLE_SPEED,
  FORMATION,
  GOAL_DEPTH,
  GOAL_MOUTH,
  KICK_SPEED,
  MATCH_SECONDS,
  PASS_SPEED,
  PITCH,
  PLAYER_R,
  SPRINT_SPEED,
  STAMINA_DRAIN,
  STAMINA_MAX,
  STAMINA_REGEN,
  TEAMS,
  WALK_SPEED,
} from './config.js';

function pitchX(frac) {
  return PITCH.x + frac * PITCH.w;
}
function pitchY(frac) {
  return PITCH.y + frac * PITCH.h;
}
function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}
function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function makePlayer(team, slot, index) {
  const attack = TEAMS[team].attack;
  const fx = attack === 1 ? slot.x : 1 - slot.x;
  return {
    team,
    role: slot.role,
    index,
    x: pitchX(fx),
    y: pitchY(slot.y),
    homeX: pitchX(fx),
    homeY: pitchY(slot.y),
    vx: 0,
    vy: 0,
    stamina: STAMINA_MAX,
    tackleWait: 0,
    faceX: attack,
    faceY: 0,
  };
}

export function makeWorld() {
  const players = [];
  for (const team of ['home', 'away']) {
    FORMATION.forEach((slot, i) => players.push(makePlayer(team, slot, i)));
  }
  const world = {
    players,
    ball: { x: pitchX(0.5), y: pitchY(0.5), vx: 0, vy: 0, owner: null },
    score: { home: 0, away: 0 },
    clock: MATCH_SECONDS,
    phase: 'play', // 'play' | 'goal' | 'fulltime'
    phaseTime: 0,
    goalScorer: null,
    controlled: null,
    crowdJump: 0,
    message: '',
  };
  world.controlled = nearestOutfield(world, 'home');
  return world;
}

export function teamPlayers(world, team) {
  return world.players.filter((p) => p.team === team);
}

function nearestOutfield(world, team) {
  let best = null;
  let bestD = Infinity;
  for (const p of teamPlayers(world, team)) {
    if (p.role === 'GK') continue;
    const d = dist(p.x, p.y, world.ball.x, world.ball.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

function moveToward(player, tx, ty, speed, dt) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const d = Math.hypot(dx, dy);
  if (d < 2) {
    player.vx = 0;
    player.vy = 0;
    return;
  }
  const s = Math.min(speed, d / Math.max(dt, 0.001));
  player.vx = (dx / d) * s;
  player.vy = (dy / d) * s;
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  player.faceX = dx / d;
  player.faceY = dy / d;
}

function keepOnPitch(player) {
  player.x = clamp(player.x, PITCH.x + PLAYER_R, PITCH.x + PITCH.w - PLAYER_R);
  player.y = clamp(player.y, PITCH.y + PLAYER_R, PITCH.y + PITCH.h - PLAYER_R);
}

function goalLineX(team) {
  // The line this team defends: home defends the left goal.
  return team === 'home' ? PITCH.x : PITCH.x + PITCH.w;
}

function goalMouthTop() {
  return PITCH.y + PITCH.h / 2 - GOAL_MOUTH / 2;
}
function goalMouthBottom() {
  return PITCH.y + PITCH.h / 2 + GOAL_MOUTH / 2;
}

function resetKickoff(world, teamWithBall) {
  for (const p of world.players) {
    p.x = p.homeX;
    p.y = p.homeY;
    p.vx = 0;
    p.vy = 0;
    p.stamina = STAMINA_MAX;
  }
  const carrier = teamPlayers(world, teamWithBall).find((p) => p.role === 'FW');
  world.ball.x = pitchX(0.5);
  world.ball.y = pitchY(0.5);
  world.ball.vx = 0;
  world.ball.vy = 0;
  world.ball.owner = carrier;
  world.controlled = nearestOutfield(world, 'home');
  world.phase = 'play';
  world.phaseTime = 0;
  world.goalScorer = null;
}

function awardGoal(world, scoringTeam) {
  world.score[scoringTeam] += 1;
  world.goalScorer = scoringTeam;
  world.phase = 'goal';
  world.phaseTime = 0;
  world.crowdJump = 1;
  world.message = 'GOAL!';
  world.ball.vx = 0;
  world.ball.vy = 0;
  world.ball.owner = null;
}

function updateBall(world, dt) {
  const ball = world.ball;
  if (ball.owner) {
    // The ball rides just ahead of its carrier.
    ball.x = ball.owner.x + ball.owner.faceX * (PLAYER_R + BALL_R - 1);
    ball.y = ball.owner.y + ball.owner.faceY * (PLAYER_R + BALL_R - 1);
    ball.vx = 0;
    ball.vy = 0;
    return;
  }
  const drag = Math.exp(-BALL_FRICTION * dt);
  ball.vx *= drag;
  ball.vy *= drag;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const inMouth = ball.y > goalMouthTop() && ball.y < goalMouthBottom();
  // Left and right goal lines: inside the mouth the ball goes in as soon as
  // it crosses the line.
  if (ball.x <= PITCH.x && inMouth) {
    awardGoal(world, 'away');
    return;
  }
  if (ball.x >= PITCH.x + PITCH.w && inMouth) {
    awardGoal(world, 'home');
    return;
  }
  // Posts and walls: bounce everywhere except through an open mouth.
  if (ball.y < PITCH.y + BALL_R) {
    ball.y = PITCH.y + BALL_R;
    ball.vy = Math.abs(ball.vy);
  }
  if (ball.y > PITCH.y + PITCH.h - BALL_R) {
    ball.y = PITCH.y + PITCH.h - BALL_R;
    ball.vy = -Math.abs(ball.vy);
  }
  if (ball.x < PITCH.x + BALL_R && !inMouth) {
    ball.x = PITCH.x + BALL_R;
    ball.vx = Math.abs(ball.vx);
  }
  if (ball.x > PITCH.x + PITCH.w - BALL_R && !inMouth) {
    ball.x = PITCH.x + PITCH.w - BALL_R;
    ball.vx = -Math.abs(ball.vx);
  }
  // Net backstop: a ball already in the goal settles inside the net.
  if (inMouth && ball.x < PITCH.x - GOAL_DEPTH + BALL_R) {
    ball.x = PITCH.x - GOAL_DEPTH + BALL_R;
    ball.vx = 0;
  }
  if (inMouth && ball.x > PITCH.x + PITCH.w + GOAL_DEPTH - BALL_R) {
    ball.x = PITCH.x + PITCH.w + GOAL_DEPTH - BALL_R;
    ball.vx = 0;
  }
  // Loose ball pickup: the nearest player to it takes it.
  let best = null;
  let bestD = Infinity;
  for (const p of world.players) {
    const d = dist(p.x, p.y, ball.x, ball.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  if (best && bestD < PLAYER_R + BALL_R + 4) {
    ball.owner = best;
  }
}

function updateTackles(world, dt) {
  const ball = world.ball;
  if (!ball.owner) return;
  const carrier = ball.owner;
  for (const p of world.players) {
    if (p.tackleWait > 0) p.tackleWait -= dt;
    if (p.team === carrier.team || p.tackleWait > 0) continue;
    if (dist(p.x, p.y, ball.x, ball.y) < PLAYER_R + BALL_R + 3) {
      // A pressing tackle wins the ball.
      ball.owner = p;
      p.tackleWait = 0.6;
      carrier.tackleWait = 0.6;
      if (p.team === 'home') world.controlled = nearestOutfield(world, 'home');
      return;
    }
  }
}

function updateControlled(world, input, dt) {
  const me = world.controlled;
  if (!me) return;
  // Switch control to a closer teammate when the ball moves away.
  const nearest = nearestOutfield(world, 'home');
  if (nearest && nearest !== me) {
    const dMe = dist(me.x, me.y, world.ball.x, world.ball.y);
    const dNear = dist(nearest.x, nearest.y, world.ball.x, world.ball.y);
    if (dNear + 30 < dMe) world.controlled = nearest;
  }
  const mx = input.moveX();
  const my = input.moveY();
  const wantSprint = input.sprinting() && me.stamina > 1 && (mx !== 0 || my !== 0);
  const speed = wantSprint ? SPRINT_SPEED : WALK_SPEED;
  if (wantSprint) me.stamina = Math.max(0, me.stamina - STAMINA_DRAIN * dt);
  else me.stamina = Math.min(STAMINA_MAX, me.stamina + STAMINA_REGEN * dt);
  if (mx !== 0 || my !== 0) {
    const len = Math.hypot(mx, my);
    me.vx = (mx / len) * speed;
    me.vy = (my / len) * speed;
    me.x += me.vx * dt;
    me.y += me.vy * dt;
    me.faceX = mx / len;
    me.faceY = my / len;
  } else {
    me.vx = 0;
    me.vy = 0;
  }
  keepOnPitch(me);
  // Aimed shot: click or Space shoots the ball at the mouse.
  if (input.consumeShoot() && world.ball.owner === me) {
    const dx = input.mouseX - me.x;
    const dy = input.mouseY - me.y;
    const d = Math.hypot(dx, dy) || 1;
    world.ball.owner = null;
    world.ball.vx = (dx / d) * KICK_SPEED;
    world.ball.vy = (dy / d) * KICK_SPEED;
  }
  // Through ball: Q slips it ahead of the furthest forward teammate.
  if (input.consumePass() && world.ball.owner === me) {
    const mates = teamPlayers(world, 'home').filter((p) => p !== me && p.role !== 'GK');
    const attack = TEAMS.home.attack;
    mates.sort((a, b) => (b.x - a.x) * attack);
    const target = mates[0];
    if (target) {
      const tx = target.x + attack * 90;
      const ty = target.y;
      const dx = tx - me.x;
      const dy = ty - me.y;
      const d = Math.hypot(dx, dy) || 1;
      world.ball.owner = null;
      world.ball.vx = (dx / d) * PASS_SPEED;
      world.ball.vy = (dy / d) * PASS_SPEED;
    }
  }
}

function updateTeammates(world, dt) {
  // Home players without the ball hold their shape, shifted toward the ball,
  // and the furthest forward makes a run when a teammate carries it.
  const ball = world.ball;
  const attack = TEAMS.home.attack;
  for (const p of teamPlayers(world, 'home')) {
    if (p === world.controlled || p.role === 'GK') continue;
    let tx = p.homeX + (ball.x - pitchX(0.5)) * 0.25;
    let ty = p.homeY + (ball.y - pitchY(0.5)) * 0.35;
    if (ball.owner && ball.owner.team === 'home' && p.role === 'FW') {
      tx = pitchX(0.5) + attack * PITCH.w * 0.38;
      ty = ball.y + (p.index % 2 === 0 ? -70 : 70);
    }
    moveToward(p, clamp(tx, PITCH.x, PITCH.x + PITCH.w), clamp(ty, PITCH.y, PITCH.y + PITCH.h), WALK_SPEED * 0.82, dt);
    keepOnPitch(p);
  }
}

function updateAway(world, dt) {
  // Away presses: the two nearest outfield players hunt the ball carrier,
  // the rest hold shape; the keeper tracks the ball along his line.
  const ball = world.ball;
  const pressers = teamPlayers(world, 'away')
    .filter((p) => p.role !== 'GK')
    .sort((a, b) => dist(a.x, a.y, ball.x, ball.y) - dist(b.x, b.y, ball.x, ball.y))
    .slice(0, 2);
  for (const p of teamPlayers(world, 'away')) {
    if (p.role === 'GK') {
      const gx = goalLineX('away') - TEAMS.away.attack * 14;
      moveToward(p, gx, clamp(ball.y, goalMouthTop() - 20, goalMouthBottom() + 20), WALK_SPEED * 0.9, dt);
      keepOnPitch(p);
      continue;
    }
    if (pressers.includes(p)) {
      const speed = ball.owner && ball.owner.team === 'home' ? SPRINT_SPEED * 0.92 : WALK_SPEED;
      moveToward(p, ball.x, ball.y, speed, dt);
    } else {
      const tx = p.homeX + (ball.x - pitchX(0.5)) * 0.25;
      const ty = p.homeY + (ball.y - pitchY(0.5)) * 0.35;
      moveToward(p, clamp(tx, PITCH.x, PITCH.x + PITCH.w), clamp(ty, PITCH.y, PITCH.y + PITCH.h), WALK_SPEED * 0.8, dt);
    }
    keepOnPitch(p);
  }
}

function updateKeeper(world, dt) {
  const ball = world.ball;
  const gk = teamPlayers(world, 'home').find((p) => p.role === 'GK');
  if (!gk) return;
  const gx = goalLineX('home') - TEAMS.home.attack * 14;
  moveToward(gk, gx, clamp(ball.y, goalMouthTop() - 20, goalMouthBottom() + 20), WALK_SPEED * 0.9, dt);
  keepOnPitch(gk);
}

function updateDribble(world) {
  // A carrier pushing into the box keeps the ball glued; nothing to do here
  // beyond the owner's ride-along in updateBall, but a sprinting carrier
  // knocks it a touch further ahead so tackles can land.
  const ball = world.ball;
  if (!ball.owner) return;
  const carrier = ball.owner;
  const speed = Math.hypot(carrier.vx, carrier.vy);
  if (speed > SPRINT_SPEED * 0.9) {
    ball.x = carrier.x + carrier.faceX * (PLAYER_R + BALL_R + 6);
    ball.y = carrier.y + carrier.faceY * (PLAYER_R + BALL_R + 6);
  }
}

export function updateWorld(world, input, dt) {
  world.crowdJump = Math.max(0, world.crowdJump - dt * 0.4);
  if (world.phase === 'fulltime') return;
  if (world.phase === 'goal') {
    world.phaseTime += dt;
    updateBall(world, dt);
    if (world.phaseTime > 2.2) {
      if (world.clock <= 0) {
        world.phase = 'fulltime';
        world.message = 'FULL TIME';
      } else {
        resetKickoff(world, world.goalScorer === 'home' ? 'away' : 'home');
      }
    }
    return;
  }
  world.clock = Math.max(0, world.clock - dt);
  updateControlled(world, input, dt);
  updateTeammates(world, dt);
  updateAway(world, dt);
  updateKeeper(world, dt);
  updateDribble(world);
  updateBall(world, dt);
  updateTackles(world, dt);
  if (world.clock <= 0 && world.phase === 'play') {
    world.phase = 'fulltime';
    world.message = 'FULL TIME';
  }
}

export function clockText(world) {
  const total = Math.ceil(world.clock);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export { goalLineX, goalMouthTop, goalMouthBottom };
