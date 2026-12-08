// Senja Cup — the players: movement, stamina, pressing and support runs.
// One job: decide where each of the ten players goes and move them there.

import { FORMATION, PITCH, TEAMS, TUNE } from './config.js';
import { pitchPoint } from './pitch.js';

export function makeSquad() {
  const players = [];
  for (const teamId of ['sen', 'sam']) {
    for (const slot of FORMATION[teamId]) {
      const spot = pitchPoint(slot.fx, slot.fy);
      players.push({
        team: teamId,
        num: slot.num,
        name: slot.name,
        role: slot.role,
        home: { x: spot.x, y: spot.y },
        x: spot.x,
        y: spot.y,
        vx: 0,
        vy: 0,
        face: TEAMS[teamId].attacks,
        stamina: TUNE.staminaMax,
        controlled: false,
        tackleTimer: 0,
      });
    }
  }
  return players;
}

export function resetPositions(players, kickoffTeam) {
  for (const player of players) {
    player.x = player.home.x;
    player.y = player.home.y;
    player.vx = 0;
    player.vy = 0;
    player.stamina = TUNE.staminaMax;
    player.controlled = false;
  }
  // Kickoff shape: the taker stands beside the ball, a partner close by.
  const taker = players.find(
    (p) => p.team === kickoffTeam && p.role === 'striker',
  );
  const mate = players.find(
    (p) => p.team === kickoffTeam && p.role === 'midfield',
  );
  const cx = PITCH.x + PITCH.width / 2;
  const cy = PITCH.y + PITCH.height / 2;
  if (taker) {
    taker.x = cx - 26 * TEAMS[kickoffTeam].attacks;
    taker.y = cy;
  }
  if (mate) {
    mate.x = cx - 26 * TEAMS[kickoffTeam].attacks;
    mate.y = cy + 44;
  }
}

function clampToPitch(player) {
  const r = TUNE.playerRadius;
  player.x = Math.max(PITCH.x + r, Math.min(PITCH.x + PITCH.width - r, player.x));
  player.y = Math.max(PITCH.y + r, Math.min(PITCH.y + PITCH.height - r, player.y));
}

function steer(player, tx, ty, speed, dt) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) {
    player.vx *= 0.8;
    player.vy *= 0.8;
    return;
  }
  const want = Math.min(speed, dist * 6);
  player.vx += ((dx / dist) * want - player.vx) * Math.min(1, (TUNE.accel / want) * dt);
  player.vy += ((dy / dist) * want - player.vy) * Math.min(1, (TUNE.accel / want) * dt);
  if (Math.abs(player.vx) > 4) player.face = player.vx > 0 ? 1 : -1;
}

function integrate(player, dt) {
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  player.vx *= TUNE.friction;
  player.vy *= TUNE.friction;
  clampToPitch(player);
}

function nearestTo(players, team, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const p of players) {
    if (p.team !== team || p.role === 'keeper') continue;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  return best;
}

function keeperSpot(keeper, ball) {
  const goalX = keeper.team === 'sen'
    ? PITCH.x + 14
    : PITCH.x + PITCH.width - 14;
  const cy = PITCH.y + PITCH.height / 2;
  const t = Math.max(-1, Math.min(1, (ball.y - cy) / 220));
  return { x: goalX, y: cy + t * 52 };
}

// Where a player should be this frame. Returns {x, y, sprint}.
export function decideTarget(player, g) {
  const ball = g.ball;
  const myTeam = player.team;
  const attackDir = TEAMS[myTeam].attacks;
  const weHaveIt = ball.owner && ball.owner.team === myTeam;
  const loose = !ball.owner;

  if (player.role === 'keeper') {
    return keeperSpot(player, ball);
  }

  // The carrier is driven by the human (Senja) or dribbles (Samudra AI).
  if (ball.owner === player) {
    if (myTeam === 'sen') return null; // human input drives this one
    const goalX = attackDir === 1 ? PITCH.x + PITCH.width : PITCH.x;
    const cy = PITCH.y + PITCH.height / 2;
    return { x: goalX, y: cy + (player.y - cy) * 0.4, sprint: false };
  }

  if (weHaveIt || loose) {
    const carrier = ball.owner;
    if (loose) {
      // Chase the loose ball; closest outfield player goes.
      const closest = nearestTo(g.players, myTeam, ball.x, ball.y);
      if (closest === player) return { x: ball.x, y: ball.y, sprint: true };
    } else if (carrier && player.role === 'striker') {
      // Time a run beyond the defence when the ball is with midfield.
      const ahead = carrier.x + attackDir * 130;
      return { x: ahead, y: player.home.y + (ball.y - player.home.y) * 0.3, sprint: true };
    }
    // Support run: hold a shape shifted toward the ball and up the pitch.
    const shift = carrier ? (carrier.x - player.home.x) * 0.35 : 0;
    return {
      x: player.home.x + shift + attackDir * 46,
      y: player.home.y + (ball.y - player.home.y) * 0.25,
      sprint: false,
    };
  }

  // Defending: the two nearest outfielders press the carrier, the rest
  // drop goal-side into shape.
  const carrier = ball.owner;
  const ranked = g.players
    .filter((p) => p.team === myTeam && p.role !== 'keeper')
    .sort((a, b) => Math.hypot(a.x - carrier.x, a.y - carrier.y)
      - Math.hypot(b.x - carrier.x, b.y - carrier.y));
  if (ranked[0] === player || ranked[1] === player) {
    const lead = 0.12;
    return {
      x: carrier.x + carrier.vx * lead,
      y: carrier.y + carrier.vy * lead,
      sprint: true,
    };
  }
  const goalX = attackDir === 1 ? PITCH.x : PITCH.x + PITCH.width;
  return {
    x: player.home.x + (goalX - player.home.x) * 0.22,
    y: player.home.y + (ball.y - player.home.y) * 0.3,
    sprint: false,
  };
}

export function updatePlayers(g, dt, move, sprinting) {
  const controlled = g.players.find((p) => p.controlled);
  for (const player of g.players) {
    let target = null;
    let wantSprint = false;
    if (player === controlled && player.team === 'sen') {
      // Human: direct steering, sprint drains stamina.
      const speed = sprinting && player.stamina > 1 ? TUNE.sprintSpeed : TUNE.walkSpeed;
      if (sprinting && (move.x !== 0 || move.y !== 0)) {
        player.stamina = Math.max(0, player.stamina - TUNE.sprintDrain * dt);
      }
      player.vx += (move.x * speed - player.vx) * Math.min(1, 12 * dt);
      player.vy += (move.y * speed - player.vy) * Math.min(1, 12 * dt);
      if (Math.abs(player.vx) > 4) player.face = player.vx > 0 ? 1 : -1;
    } else {
      target = decideTarget(player, g);
      if (target) {
        wantSprint = !!target.sprint && player.stamina > 1;
        const speed = wantSprint ? TUNE.sprintSpeed : TUNE.walkSpeed;
        steer(player, target.x, target.y, speed, dt);
        if (wantSprint) {
          player.stamina = Math.max(0, player.stamina - TUNE.sprintDrain * dt);
        }
      }
    }
    if (!sprinting || player !== controlled) {
      player.stamina = Math.min(
        TUNE.staminaMax,
        player.stamina + TUNE.staminaRegen * dt,
      );
    }
    integrate(player, dt);
  }
}

// Pick who the human controls: the carrier when we have it, else the
// home player nearest the ball. Keeps the ring on a sensible player.
export function chooseControlled(g) {
  const ball = g.ball;
  if (ball.owner && ball.owner.team === 'sen') {
    setControlled(g, ball.owner);
    return;
  }
  const best = nearestTo(g.players, 'sen', ball.x, ball.y);
  if (best) setControlled(g, best);
}

export function setControlled(g, player) {
  for (const p of g.players) p.controlled = false;
  if (player) player.controlled = true;
}

// A defender glued to the carrier for a beat wins the ball loose.
export function updateTackles(g, dt) {
  const ball = g.ball;
  if (!ball.owner) return;
  const carrier = ball.owner;
  for (const p of g.players) {
    if (p.team === carrier.team) continue;
    const d = Math.hypot(p.x - carrier.x, p.y - carrier.y);
    if (d < TUNE.tackleRange) {
      p.tackleTimer += dt;
      if (p.tackleTimer > TUNE.tackleHold) {
        p.tackleTimer = 0;
        ball.owner = null;
        ball.vx = (Math.random() - 0.5) * 260;
        ball.vy = (Math.random() - 0.5) * 260;
        ball.vz = 60;
        g.commentary = `${p.name} wins it back with a crunching tackle.`;
        return;
      }
    } else {
      p.tackleTimer = 0;
    }
  }
}
