// Senja Cup — the match: clock, score, kickoffs, goals and the crowd's mood.
// One clear job: the state machine that turns play into a match that can end.
// New in this round: the through ball (Q), aimed shots (hold W/S to pick a
// post), and the goal banner names the scorer with the clock minute.

import { PITCH, TEAMS, SQUADS, GOAL_MOUTH, MATCH_SECONDS, HALF_SECONDS, TUNING, clamp, dist } from './config.js';
import { Player } from './players.js';
import { Ball } from './ball.js';
import { SoundBank } from './audio.js';

export const PHASE = {
  TITLE: 'title',
  PLAY: 'play',
  GOAL: 'goal',
  HALF: 'half',
  FULL: 'full',
};

export class Match {
  constructor() {
    this.players = [];
    for (const key of ['home', 'away']) {
      SQUADS[key].forEach((spec, i) => this.players.push(new Player(key, spec, i)));
    }
    this.ball = new Ball();
    this.sounds = new SoundBank();
    this.phase = PHASE.TITLE;
    this.phaseAt = 0;
    this.elapsed = 0; // real seconds of play (both halves)
    this.score = { home: 0, away: 0 };
    this.kickoffTeam = 'home';
    this.controlled = null;
    this.excitement = 0;
    this.wave = null; // { originX, dir, startedAt, strength } — the crowd wave
    this.banner = null; // { text, sub, until }
    this.particles = [];
    this.lastEvent = 'Kick off under the sunset lights.';
    this.shots = { home: 0, away: 0 };
    this.passes = { home: 0, away: 0 };
    this.throughBalls = { home: 0, away: 0 };
    this.now = 0;
  }

  homePlayers() {
    return this.players.filter((p) => p.team === 'home');
  }

  awayPlayers() {
    return this.players.filter((p) => p.team === 'away');
  }

  gameClockSeconds() {
    return (this.elapsed / MATCH_SECONDS) * 90 * 60;
  }

  clockText() {
    const total = Math.floor(this.gameClockSeconds());
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  clockMinute() {
    return Math.floor(this.gameClockSeconds() / 60);
  }

  halfLabel() {
    return this.elapsed < HALF_SECONDS ? '1ST HALF' : '2ND HALF';
  }

  startMatch() {
    this.score = { home: 0, away: 0 };
    this.elapsed = 0;
    this.shots = { home: 0, away: 0 };
    this.passes = { home: 0, away: 0 };
    this.throughBalls = { home: 0, away: 0 };
    this.kickoffTeam = 'home';
    this.setupKickoff();
    this.phase = PHASE.PLAY;
    this.sounds.unlock();
    this.sounds.whistle(1);
    this.lastEvent = 'Senja FC kick off — the twilight derby is on.';
  }

  setupKickoff() {
    const cx = PITCH.x + PITCH.w / 2;
    const cy = PITCH.y + PITCH.h / 2;
    for (const p of this.players) p.placeAtKickoff(cx, cy);
    this.ball.resetCentre();
    const taker = this.players.find((p) => p.team === this.kickoffTeam && p.role === 'FW');
    if (taker) {
      taker.x = cx - TEAMS[this.kickoffTeam].attackDir * 14;
      taker.y = cy;
      this.ball.owner = taker;
      this.ball.lastTouch = taker;
    }
    this.pickControlled();
    this.excitement = 0.25;
    this.wave = null;
  }

  pickControlled() {
    // The human plays the home outfielder nearest the ball.
    let best = null;
    let bestD = Infinity;
    for (const p of this.homePlayers()) {
      if (p.role === 'GK') continue;
      const d = dist(p.x, p.y, this.ball.x, this.ball.y);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    if (this.controlled) this.controlled.controlled = false;
    this.controlled = best;
    if (best) best.controlled = true;
  }

  showBanner(text, sub, seconds) {
    this.banner = { text, sub, until: this.now + seconds };
  }

  burst(x, y, color, n, speed) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.2832;
      const s = speed * (0.4 + Math.random() * 0.8);
      this.particles.push({
        x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60,
        life: 0.9 + Math.random() * 0.7, max: 1.6, color, r: 2 + Math.random() * 3,
      });
    }
  }

  goalScored(teamKey, scorer) {
    this.score[teamKey]++;
    const team = TEAMS[teamKey];
    this.phase = PHASE.GOAL;
    this.phaseAt = this.now;
    this.excitement = 1;
    const gx = team.attackDir === 1 ? PITCH.x + PITCH.w : PITCH.x;
    this.burst(gx, PITCH.y + PITCH.h / 2, team.kit, 90, 260);
    this.burst(gx, PITCH.y + PITCH.h / 2, '#ffd166', 60, 200);
    // The wave rolls out from the end that scored, across the stands.
    this.wave = { originX: gx, dir: team.attackDir === 1 ? -1 : 1, startedAt: this.now, strength: 1 };
    const scorerLine = scorer ? `${scorer.name} ${this.clockMinute()}' — ` : '';
    this.showBanner('GOAL!', `${scorerLine}${team.name} ${this.score.home} : ${this.score.away}`, TUNING.goalCelebrateSeconds);
    this.lastEvent = scorer
      ? `GOAL — ${scorer.name} makes it ${this.score.home}-${this.score.away} in the ${this.clockMinute()}th minute. The stands erupt.`
      : `GOAL — ${team.name} make it ${this.score.home}-${this.score.away}. The stands erupt.`;
    this.sounds.cheerStart();
    this.sounds.goalHorn();
    this.sounds.whistle(1);
    // The conceding team restarts.
    this.kickoffTeam = teamKey === 'home' ? 'away' : 'home';
  }

  outOfPlay() {
    // Throw-in, simplified: the other team restarts from the touchline.
    const other = this.ball.lastTouch && this.ball.lastTouch.team === 'home' ? 'away' : 'home';
    this.ball.x = clamp(this.ball.x, PITCH.x + 30, PITCH.x + PITCH.w - 30);
    this.ball.y = this.ball.y < PITCH.y ? PITCH.y + 14 : PITCH.y + PITCH.h - 14;
    this.ball.vx = 0;
    this.ball.vy = 0;
    this.ball.z = 0;
    this.ball.vz = 0;
    // The midfielder takes it from the touchline.
    const recv = this.players.find((p) => p.team === other && p.role === 'MF');
    if (recv) {
      recv.x = this.ball.x + (other === 'home' ? -24 : 24);
      recv.y = this.ball.y;
      this.ball.owner = recv;
      this.ball.lastTouch = recv;
    }
    this.lastEvent = 'Throw-in — play restarts on the touchline.';
    this.pickControlled();
  }

  tryPass(player, targetPoint) {
    if (this.ball.owner !== player || player.passCooldown > 0) return false;
    player.passCooldown = 0.45;
    let receiver = null;
    if (targetPoint) {
      // Mouse pass: the teammate nearest the click.
      let bestD = Infinity;
      for (const p of this.players) {
        if (p.team !== player.team || p === player) continue;
        const d = dist(p.x, p.y, targetPoint.x, targetPoint.y);
        if (d < bestD) {
          bestD = d;
          receiver = p;
        }
      }
    } else {
      // Keyboard pass: best teammate ahead of the carrier.
      const dir = TEAMS[player.team].attackDir;
      let bestScore = -Infinity;
      for (const p of this.players) {
        if (p.team !== player.team || p === player) continue;
        const ahead = (p.x - player.x) * dir;
        const d = dist(player.x, player.y, p.x, p.y);
        const score = ahead * 1.4 - d * 0.5;
        if (score > bestScore) {
          bestScore = score;
          receiver = p;
        }
      }
    }
    if (!receiver) return false;
    const leadX = receiver.x + receiver.vx * TUNING.passLead;
    const leadY = receiver.y + receiver.vy * TUNING.passLead;
    const tired = player.stamina < 20;
    const err = tired ? 26 : 8;
    this.ball.kickTo(
      leadX + (Math.random() - 0.5) * err * 2,
      leadY + (Math.random() - 0.5) * err * 2,
      TUNING.passSpeed,
      0,
      this.now,
    );
    this.ball.lastTouch = player;
    this.passes[player.team]++;
    this.sounds.pass();
    this.lastEvent = `${player.name} slides it to ${receiver.name} — build the move.`;
    this.pickControlled();
    return true;
  }

  // Through ball: play it into the space ahead of the furthest runner, not
  // to feet. The striker has to time the run — a defender who reads it cuts
  // it out, a runner who times it is clean through on goal.
  tryThroughBall(player) {
    if (this.ball.owner !== player || player.passCooldown > 0) return false;
    const dir = TEAMS[player.team].attackDir;
    let runner = null;
    let furthest = -Infinity;
    for (const p of this.players) {
      if (p.team !== player.team || p === player || p.role === 'GK') continue;
      const ahead = (p.x - player.x) * dir;
      if (ahead <= 20) continue; // the runner must be ahead of the ball
      const score = ahead + (p.role === 'FW' ? 120 : 0);
      if (score > furthest) {
        furthest = score;
        runner = p;
      }
    }
    if (!runner) return false;
    player.passCooldown = 0.5;
    const tx = clamp(
      runner.x + dir * TUNING.throughBallLead + runner.vx * TUNING.passLead,
      PITCH.x + 20, PITCH.x + PITCH.w - 20,
    );
    const ty = clamp(
      runner.y + runner.vy * TUNING.passLead,
      PITCH.y + 20, PITCH.y + PITCH.h - 20,
    );
    const tired = player.stamina < 20;
    const err = tired ? 22 : 7;
    this.ball.kickTo(
      tx + (Math.random() - 0.5) * err * 2,
      ty + (Math.random() - 0.5) * err * 2,
      TUNING.throughBallSpeed,
      0,
      this.now,
    );
    this.ball.lastTouch = player;
    this.passes[player.team]++;
    this.throughBalls[player.team]++;
    this.sounds.throughBall();
    this.lastEvent = `${player.name} threads it through for ${runner.name} — the run is on!`;
    this.pickControlled();
    return true;
  }

  // A shot toward the goal. `aim` picks a post: -1 top, +1 bottom, 0 central.
  // Close, central shots beat the keeper; a placed shot beats the dive.
  tryShoot(player, aim) {
    if (this.ball.owner !== player) return false;
    const team = TEAMS[player.team];
    const gx = team.attackDir === 1 ? PITCH.x + PITCH.w + 6 : PITCH.x - 6;
    const cy = PITCH.y + PITCH.h / 2;
    const a = aim || 0;
    const gy = cy + a * TUNING.aimOffset + (Math.random() - 0.5) * (GOAL_MOUTH - 36 - Math.abs(a) * 40);
    const d = dist(player.x, player.y, gx, gy);
    const power = TUNING.shootSpeed * clamp(1.15 - d / 1400, 0.72, 1.05);
    this.ball.kickTo(gx, gy, power, TUNING.shootLoft * clamp(1 - d / 1600, 0.45, 1), this.now);
    this.ball.lastTouch = player;
    this.shots[player.team]++;
    this.sounds.kick(0.8);
    const post = a === -1 ? 'top corner' : a === 1 ? 'bottom corner' : 'goal';
    this.lastEvent = `${player.name} shoots for the ${post} — it rises towards the ${team.attackDir === 1 ? 'right' : 'left'} goal!`;
    return true;
  }

  tryTackle(player) {
    const ball = this.ball;
    if (!ball.owner || ball.owner.team === player.team) return;
    if (this.now - player.tackleAt < TUNING.tackleCooldown) return;
    const d = dist(player.x, player.y, ball.x, ball.y);
    if (d > TUNING.tackleRadius) return;
    player.tackleAt = this.now;
    if (Math.random() < TUNING.stealChance + 0.05) {
      ball.owner = player;
      ball.lastTouch = player;
      ball.vx = 0;
      ball.vy = 0;
      this.sounds.kick(0.35);
      this.lastEvent = `${player.name} wins it back with a clean tackle.`;
      this.pickControlled();
    }
  }

  update(dt, input) {
    this.now += dt;
    this.excitement = Math.max(0, this.excitement - dt * 0.22);
    if (this.wave) {
      this.wave.strength = Math.max(0, this.wave.strength - dt * 0.35);
      if (this.wave.strength <= 0) this.wave = null;
    }
    for (const pt of this.particles) {
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 300 * dt;
    }
    this.particles = this.particles.filter((pt) => pt.life > 0);
    if (this.banner && this.now > this.banner.until) this.banner = null;

    if (this.phase === PHASE.TITLE) {
      // Idle sway behind the title screen.
      for (const p of this.players) p.idle(dt);
      return;
    }

    if (this.phase === PHASE.GOAL) {
      this.ball.step(dt, [], this.now);
      if (this.now - this.phaseAt >= TUNING.goalCelebrateSeconds) {
        this.setupKickoff();
        this.phase = PHASE.PLAY;
      }
      return;
    }

    if (this.phase === PHASE.HALF) {
      if (this.now - this.phaseAt >= TUNING.halfTimeSeconds) {
        this.kickoffTeam = 'away';
        this.setupKickoff();
        this.phase = PHASE.PLAY;
        this.showBanner('SECOND HALF', 'Samudra FC kick off', 2.0);
        this.sounds.whistle(1);
      }
      return;
    }

    if (this.phase !== PHASE.PLAY) return;

    this.elapsed += dt;

    // Human control: move, pass, through ball, shoot, sprint.
    const me = this.controlled;
    if (me && this.ball.owner === me) {
      const mv = input.moveVector();
      if (mv.x !== 0 || mv.y !== 0) {
        me.moveToward(me.x + mv.x * 100, me.y + mv.y * 100, dt, input.sprint);
      } else {
        me.idle(dt);
      }
      if (input.consumeThroughBall()) this.tryThroughBall(me);
      if (input.consumePass()) this.tryPass(me, input.consumeClick());
      if (input.consumeShoot()) this.tryShoot(me, input.aimY);
    } else if (me) {
      // Chasing the ball without it: sprint to close down.
      const mv = input.moveVector();
      if (mv.x !== 0 || mv.y !== 0) {
        me.moveToward(me.x + mv.x * 100, me.y + mv.y * 100, dt, input.sprint);
      } else {
        me.moveToward(this.ball.x, this.ball.y, dt, false);
      }
      this.tryTackle(me);
    }

    // Everyone else plays their AI; the carrier's team builds, the other presses.
    for (const p of this.players) {
      if (p === me) continue;
      p.decide(dt, this);
    }

    for (const p of this.players) p.step(dt);
    this.ball.step(dt, this.players, this.now);

    // The human's controlled player follows the ball when possession changes.
    if (this.ball.owner && this.ball.owner.team === 'home' && this.controlled !== this.ball.owner) {
      this.pickControlled();
    }

    // Goal or out of play?
    const line = this.ball.crossedLine();
    if (line && !this.ball.owner) {
      if (this.ball.inMouth()) {
        this.goalScored(line === 'right' ? 'home' : 'away', this.ball.lastTouch);
        return;
      }
      // Behind the goal but outside the mouth: goal kick, reset to the keeper.
      const defending = line === 'right' ? 'away' : 'home';
      const gk = this.players.find((p) => p.team === defending && p.role === 'GK');
      this.ball.resetCentre();
      if (gk) {
        this.ball.x = gk.x + TEAMS[defending].attackDir * 20;
        this.ball.y = gk.y;
        this.ball.owner = gk;
        this.ball.lastTouch = gk;
      }
      this.lastEvent = 'Wide of the post — goal kick.';
      this.pickControlled();
    } else if (this.ball.isOut() && !this.ball.owner) {
      this.outOfPlay();
    }

    // Half time, then full time.
    if (this.elapsed >= HALF_SECONDS && this.elapsed - dt < HALF_SECONDS) {
      this.phase = PHASE.HALF;
      this.phaseAt = this.now;
      this.showBanner('HALF TIME', `${TEAMS.home.short} ${this.score.home} — ${this.score.away} ${TEAMS.away.short}`, TUNING.halfTimeSeconds);
      this.sounds.whistle(2);
      this.lastEvent = 'Half time at the Senja Arena.';
    }
    if (this.elapsed >= MATCH_SECONDS) {
      this.elapsed = MATCH_SECONDS;
      this.phase = PHASE.FULL;
      this.phaseAt = this.now;
      this.sounds.whistle(3);
      const winner = this.score.home > this.score.away ? TEAMS.home.name
        : this.score.away > this.score.home ? TEAMS.away.name : null;
      this.lastEvent = winner ? `Full time — ${winner} take the twilight derby.` : 'Full time — honours even under the lights.';
    }
  }
}
