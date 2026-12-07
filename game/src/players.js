// Senja Cup — the footballers: movement, stamina, pressing and support runs.
// One clear job: how a player moves and decides, human-controlled or AI.
// The AI carrier slips a through ball when pressed and the striker is free,
// and aims its shots away from where the keeper stands.

import { PITCH, TEAMS, FORMATION, TUNING, clamp, dist } from './config.js';
import { clampToPitch } from './pitch.js';

let NEXT_ID = 1;

export class Player {
  constructor(team, spec, index) {
    this.id = NEXT_ID++;
    this.team = team; // 'home' | 'away'
    this.name = spec.name;
    this.role = spec.role;
    this.num = spec.num;
    this.index = index;
    this.x = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.faceX = TEAMS[team].attackDir;
    this.faceY = 0;
    this.stamina = 100;
    this.sprinting = false;
    this.tackleAt = -10;
    this.passCooldown = 0;
    this.homeX = 0;
    this.homeY = 0;
    this.controlled = false;
  }

  formationSpot(ballX, ballY, attacking) {
    const key = this.role === 'DF' && this.index === 2 ? 'DF2' : this.role;
    const [fx, fy] = FORMATION[key] || [0.5, 0.5];
    // Formation slides with the ball: the team shifts up the pitch when attacking.
    const shift = attacking ? 0.1 : -0.04;
    const ax = clamp(fx + shift + (ballX - (PITCH.x + PITCH.w / 2)) / PITCH.w * 0.12, 0.03, 0.97);
    const ay = clamp(fy + (ballY - (PITCH.y + PITCH.h / 2)) / PITCH.h * 0.1, 0.08, 0.92);
    const dir = TEAMS[this.team].attackDir;
    const px = dir === 1
      ? PITCH.x + ax * PITCH.w
      : PITCH.x + (1 - ax) * PITCH.w;
    return { x: px, y: PITCH.y + ay * PITCH.h };
  }

  placeAtKickoff(ballX, ballY) {
    const spot = this.formationSpot(ballX, ballY, false);
    this.x = spot.x;
    this.y = spot.y;
    this.vx = 0;
    this.vy = 0;
    this.stamina = 100;
    this.homeX = spot.x;
    this.homeY = spot.y;
  }

  speedNow() {
    let s = TUNING.playerSpeed;
    if (this.sprinting && this.stamina > 0) s *= TUNING.sprintMultiplier;
    if (this.stamina < 20) s *= TUNING.tiredMultiplier;
    return s;
  }

  moveToward(tx, ty, dt, sprint) {
    const dx = tx - this.x;
    const dy = ty - this.y;
    const d = Math.hypot(dx, dy);
    if (d < 2) {
      this.vx *= 0.8;
      this.vy *= 0.8;
      return;
    }
    this.sprinting = sprint && this.stamina > TUNING.staminaMinSprint;
    const sp = this.speedNow();
    this.vx = (dx / d) * sp;
    this.vy = (dy / d) * sp;
    this.faceX = dx / d;
    this.faceY = dy / d;
    if (this.sprinting) this.stamina = Math.max(0, this.stamina - TUNING.staminaDrain * dt);
    else this.stamina = Math.min(100, this.stamina + TUNING.staminaRegen * dt);
  }

  idle(dt) {
    this.vx *= 0.85;
    this.vy *= 0.85;
    this.sprinting = false;
    this.stamina = Math.min(100, this.stamina + TUNING.staminaRegen * dt);
  }

  step(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    const p = clampToPitch(this.x, this.y, 12);
    this.x = p.x;
    this.y = p.y;
    if (this.passCooldown > 0) this.passCooldown -= dt;
  }

  // --- AI ---------------------------------------------------------------
  // Decide where this AI player wants to be, then move there.
  decide(dt, world) {
    const { ball, players } = world;
    const myTeamHasBall = ball.owner && ball.owner.team === this.team;
    const iAmCarrier = ball.owner === this;
    const attackDir = TEAMS[this.team].attackDir;
    const goalX = attackDir === 1 ? PITCH.x + PITCH.w : PITCH.x;
    const goalY = PITCH.y + PITCH.h / 2;

    if (this.role === 'GK') {
      // With the ball, distribute: roll it out to a defender, don't hold it.
      if (ball.owner === this) {
        world.tryPass(this, null);
        this.idle(dt);
        return;
      }
      // Stay goal-side: just off our own line, shading toward the ball.
      const ownGoalX = attackDir === 1 ? PITCH.x : PITCH.x + PITCH.w;
      const cy = PITCH.y + PITCH.h / 2;
      // Dive: a loose ball flying at our goal — race to its crossing point.
      // The read is imperfect: a well-placed shot beats the dive.
      const ballSpeed = Math.hypot(ball.vx, ball.vy);
      if (!ball.owner && ballSpeed > 300 && ball.vx * attackDir < 0) {
        const tHit = (ownGoalX - ball.x) / ball.vx;
        if (tHit > 0 && tHit < 0.9) {
          const crossY = ball.y + ball.vy * tHit + (Math.random() - 0.5) * 80;
          if (Math.abs(crossY - cy) < 110) {
            this.moveToward(ownGoalX + attackDir * 10, crossY, dt, true);
            return;
          }
        }
      }
      const tx = ownGoalX + attackDir * 18 + (ball.x - ownGoalX) * 0.1;
      const ty = cy + (ball.y - cy) * 0.32;
      this.moveToward(tx, clamp(ty, cy - 70, cy + 70), dt, false);
      return;
    }

    if (iAmCarrier) {
      // Dribble upfield, veer away from the nearest presser.
      let tx = this.x + attackDir * 120;
      let ty = this.y;
      const presser = nearestOpponent(this, players, 130);
      if (presser) {
        ty += (this.y < presser.y ? -1 : 1) * 70;
      }
      // Shoot when close enough; aim away from the keeper's position.
      const dGoal = dist(this.x, this.y, goalX, goalY);
      if (dGoal < 250 && Math.abs(this.y - goalY) < 130) {
        const keeper = players.find((p) => p.team !== this.team && p.role === 'GK');
        const aim = keeper && keeper.y > goalY ? -1 : 1;
        world.tryShoot(this, aim);
      } else if (presser && dist(this.x, this.y, presser.x, presser.y) < 55) {
        // Boxed in: slip a through ball to the striker if one is free ahead,
        // otherwise lay it off to a teammate.
        if (!world.tryThroughBall(this)) world.tryPass(this, null);
      }
      this.moveToward(tx, clamp(ty, PITCH.y + 30, PITCH.y + PITCH.h - 30), dt, dGoal < 320);
      return;
    }

    if (myTeamHasBall) {
      // Support run: push into space ahead of the ball, stay onside of it.
      // The striker times a run beyond the last defender for a through ball.
      const spot = this.formationSpot(ball.x, ball.y, true);
      const ahead = ball.x + attackDir * 90;
      const tx = this.role === 'FW' ? ahead : spot.x;
      const ty = this.role === 'FW'
        ? clamp(ball.y + (this.index % 2 === 0 ? -90 : 90), PITCH.y + 40, PITCH.y + PITCH.h - 40)
        : spot.y;
      this.moveToward(tx, ty, dt, false);
      return;
    }

    // Defending: the two closest outfielders press, the rest mark goal-side.
    const outfield = players.filter((p) => p.team === this.team && p.role !== 'GK');
    const sorted = [...outfield].sort((a, b) => dist(a.x, a.y, ball.x, ball.y) - dist(b.x, b.y, ball.x, ball.y));
    const pressing = sorted[0] === this || sorted[1] === this;
    if (pressing && ball.owner) {
      const lead = 0.25;
      const dBall = dist(this.x, this.y, ball.x, ball.y);
      this.moveToward(ball.x + ball.vx * lead, ball.y + ball.vy * lead, dt, dBall > 90);
      world.tryTackle(this);
    } else {
      const spot = this.formationSpot(ball.x, ball.y, false);
      // Stand goal-side of the ball: between the ball and our own goal.
      const ownGoalX = attackDir === 1 ? PITCH.x : PITCH.x + PITCH.w;
      const tx = spot.x * 0.6 + (ball.x * 0.25 + ownGoalX * 0.15);
      this.moveToward(tx, spot.y, dt, false);
    }
  }
}

export function nearestOpponent(player, players, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const p of players) {
    if (p.team === player.team) continue;
    const d = dist(player.x, player.y, p.x, p.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

export function nearestTeammate(player, players, exclude) {
  let best = null;
  let bestD = Infinity;
  for (const p of players) {
    if (p.team !== player.team || p === player || p === exclude) continue;
    const d = dist(player.x, player.y, p.x, p.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}
