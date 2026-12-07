// Senja Cup r3 — the match: clock, halves, score, kickoffs, goals and
// restarts, difficulty, and the stats the full-time screen reports.
// Phases: title -> countdown -> play -> goal -> play ... -> half -> play
// -> full. The clock only runs while the ball is in play.

import {
  TUNING, PITCH, DIFFICULTY, MATCH_SECONDS, HALF_SECONDS, GAME_MINUTES,
  clamp, dist, angleTo, formationSpots,
} from './config.js';
import {
  makeSquad, keeperOf, moveToward, applyMotion, drainStamina, speedOf,
  keeperUpdate, supportRuns, pressUpdate, awayBrain,
} from './players.js';
import { makeBall, placeAtCentre, kickBall, shootBall, updateBall, tryTrap, tryKeeperSave } from './ball.js';
import { audio } from './audio.js';

export function freshStats() {
  return { shots: 0, passes: 0, through: 0, saves: 0, tackles: 0 };
}

export class Match {
  constructor() {
    this.squad = makeSquad();
    this.ball = makeBall();
    this.phase = 'title'; // title | countdown | play | goal | half | full
    this.phaseT = 0;
    this.elapsed = 0; // real seconds of play
    this.score = { home: 0, away: 0 };
    this.stats = { home: freshStats(), away: freshStats() };
    this.difficultyKey = 'derby';
    this.diff = DIFFICULTY.derby;
    this.controlled = null;
    this.switchCd = 0;
    this.kickoffTeam = 'home';
    this.goalInfo = null; // {scorer, team, minute}
    this.flash = null; // {text, sub, t, dur} banner on screen
    this.wave = 0; // crowd wave progress 0..1, 0 = off
    this.awayState = { think: 0 };
    this.sparks = []; // post-hit particles {x,y,vx,vy,t}
    this.lastEvent = '';
    this.resetPositions('home');
  }

  get difficultyLabel() {
    return this.diff.label;
  }

  setDifficulty(key) {
    if (!DIFFICULTY[key]) return;
    this.difficultyKey = key;
    this.diff = DIFFICULTY[key];
  }

  cycleDifficulty() {
    const order = ['santai', 'derby', 'legenda'];
    const next = order[(order.indexOf(this.difficultyKey) + 1) % order.length];
    this.setDifficulty(next);
  }

  resetPositions(kickoffTeam) {
    this.kickoffTeam = kickoffTeam;
    for (const p of this.squad) {
      const spots = formationSpots(p.team);
      const spot = spots[this.squad.filter((q) => q.team === p.team).indexOf(p)];
      p.x = spot.x; p.y = spot.y;
      p.homeX = spot.x; p.homeY = spot.y;
      p.vx = 0; p.vy = 0;
      p.stamina = 100;
      p.dive = null;
      p.diveCd = 0;
    }
    placeAtCentre(this.ball);
    const kicker = this.squad.find((p) => p.team === kickoffTeam && p.role === 'FW');
    if (kicker) {
      kicker.x = PITCH.x + PITCH.w / 2 - (kickoffTeam === 'home' ? 26 : -26);
      kicker.y = PITCH.y + PITCH.h / 2;
      this.ball.owner = kicker;
      this.controlled = kickoffTeam === 'home' ? kicker : null;
    }
  }

  startMatch() {
    this.score = { home: 0, away: 0 };
    this.stats = { home: freshStats(), away: freshStats() };
    this.elapsed = 0;
    this.wave = 0;
    this.goalInfo = null;
    this.resetPositions('home');
    this.phase = 'countdown';
    this.phaseT = 0;
    audio.whistle(false);
  }

  clockText() {
    const mins = Math.floor((this.elapsed / MATCH_SECONDS) * GAME_MINUTES);
    return `${String(Math.min(90, mins)).padStart(2, '0')}'`;
  }

  clockSeconds() {
    return Math.floor((this.elapsed / MATCH_SECONDS) * GAME_MINUTES * 60);
  }

  halfLabel() {
    return this.elapsed < HALF_SECONDS ? 'Babak 1' : 'Babak 2';
  }

  resultLabel() {
    if (this.score.home > this.score.away) return 'MENANG';
    if (this.score.home < this.score.away) return 'KALAH';
    return 'SERI';
  }

  showFlash(text, sub, dur) {
    this.flash = { text, sub: sub || '', t: 0, dur: dur || 2.2 };
  }

  // --- Actions the controlled player can take ------------------------------
  passToBest() {
    const me = this.controlled;
    if (!me || this.ball.owner !== me || this.phase !== 'play') return false;
    const dir = me.team === 'home' ? 1 : -1;
    const mates = this.squad.filter((p) => p.team === me.team && p !== me && p.role !== 'GK');
    if (!mates.length) return false;
    let best = null;
    let bestScore = -1e9;
    for (const m of mates) {
      const ahead = (m.x - me.x) * dir;
      const d = dist(me.x, me.y, m.x, m.y);
      const s = ahead * 1.4 - d * 0.7 + (m.role === 'FW' ? 60 : 0);
      if (s > bestScore) { bestScore = s; best = m; }
    }
    const err = me.stamina < 30 ? TUNING.tiredPassError : TUNING.freshPassError;
    const tx = best.x + (Math.random() - 0.5) * err * 2;
    const ty = best.y + (Math.random() - 0.5) * err * 2;
    kickBall(this.ball, tx, ty, TUNING.passSpeed, 0, me);
    this.stats[me.team].passes++;
    audio.pass();
    return true;
  }

  passTowardPoint(px, py) {
    const me = this.controlled;
    if (!me || this.ball.owner !== me || this.phase !== 'play') return false;
    const mates = this.squad.filter((p) => p.team === me.team && p !== me && p.role !== 'GK');
    if (!mates.length) return false;
    let best = mates[0];
    let bestD = 1e9;
    for (const m of mates) {
      const d = dist(m.x, m.y, px, py);
      if (d < bestD) { bestD = d; best = m; }
    }
    const err = me.stamina < 30 ? TUNING.tiredPassError : TUNING.freshPassError;
    kickBall(this.ball, best.x + (Math.random() - 0.5) * err, best.y + (Math.random() - 0.5) * err, TUNING.passSpeed, 0, me);
    this.stats[me.team].passes++;
    audio.pass();
    return true;
  }

  throughBall() {
    const me = this.controlled;
    if (!me || this.ball.owner !== me || this.phase !== 'play') return false;
    const dir = me.team === 'home' ? 1 : -1;
    const runners = this.squad.filter((p) => p.team === me.team && p.role === 'FW');
    const runner = runners[0];
    if (!runner) return false;
    // Into the space ahead of the furthest runner, not to feet.
    const tx = clamp(runner.x + dir * 190, PITCH.x + 60, PITCH.x + PITCH.w - 60);
    const ty = clamp(runner.y + (Math.random() - 0.5) * 60, PITCH.y + 40, PITCH.y + PITCH.h - 40);
    kickBall(this.ball, tx, ty, TUNING.throughSpeed, 30, me);
    this.stats[me.team].through++;
    this.stats[me.team].passes++;
    audio.pass();
    return true;
  }

  shoot(power, aimY) {
    const me = this.controlled;
    if (!me || this.ball.owner !== me || this.phase !== 'play') return false;
    const goalX = me.team === 'home' ? PITCH.x + PITCH.w : PITCH.x;
    const cy = PITCH.y + PITCH.h / 2;
    const p = clamp(power || 0.7, 0.3, TUNING.maxPower);
    // Aimed shots pick a post away from where the keeper stands.
    let ty = cy;
    if (aimY !== undefined && aimY !== null) {
      ty = clamp(cy + aimY * (PITCH.goalHalf - 14), cy - PITCH.goalHalf + 12, cy + PITCH.goalHalf - 12);
    } else {
      const keeper = keeperOf(this.squad, me.team === 'home' ? 'away' : 'home');
      const awayFrom = keeper.y > cy ? -1 : 1;
      ty = cy + awayFrom * (PITCH.goalHalf - 22) * (0.5 + Math.random() * 0.5);
    }
    shootBall(this.ball, goalX, ty, p, me);
    this.stats[me.team].shots++;
    audio.kick(p);
    return true;
  }

  // --- Per-frame update ------------------------------------------------------
  update(dt, input) {
    this.phaseT += dt;
    if (this.flash) {
      this.flash.t += dt;
      if (this.flash.t > this.flash.dur) this.flash = null;
    }
    if (this.wave > 0) {
      this.wave += dt / 2.6;
      if (this.wave > 1.15) this.wave = 0;
    }
    for (const s of this.sparks) {
      s.t += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 300 * dt;
    }
    this.sparks = this.sparks.filter((s) => s.t < 0.7);

    if (this.phase === 'title') {
      this.idleDrift(dt);
      return;
    }
    if (this.phase === 'countdown') {
      if (this.phaseT >= TUNING.kickoffCountdown) {
        this.phase = 'play';
        this.phaseT = 0;
        audio.whistle(false);
      }
      return;
    }
    if (this.phase === 'goal') {
      if (this.phaseT >= TUNING.goalCelebrate) {
        this.resetPositions(this.goalInfo && this.goalInfo.team === 'home' ? 'away' : 'home');
        this.phase = 'countdown';
        this.phaseT = 0;
      }
      return;
    }
    if (this.phase === 'half') {
      if (this.phaseT >= TUNING.halftimePause) {
        this.resetPositions('away');
        this.phase = 'countdown';
        this.phaseT = 0;
      }
      return;
    }
    if (this.phase === 'full') return;

    // Phase 'play'.
    this.elapsed += dt;
    if (this.elapsed >= HALF_SECONDS && !this._halfDone) {
      this._halfDone = true;
      this.phase = 'half';
      this.phaseT = 0;
      audio.whistle(true);
      this.showFlash('BABAK PERTAMA SELESAI', `${this.score.home} - ${this.score.away} · Senja FC vs Samudra FC`, 3.4);
      return;
    }
    if (this.elapsed >= MATCH_SECONDS) {
      this.phase = 'full';
      this.phaseT = 0;
      audio.whistle(true);
      return;
    }

    this.switchCd = Math.max(0, this.switchCd - dt);
    this.updateControlled(input, dt);
    this.updateAI(dt);
    const result = updateBall(this.ball, this.squad, dt);
    this.handleBallResult(result);
    if (this.phase === 'play') {
      tryTrap(this.ball, this.squad);
      const hk = keeperOf(this.squad, 'home');
      const ak = keeperOf(this.squad, 'away');
      const s1 = tryKeeperSave(this.ball, hk, this.diff.keeperSpill);
      const s2 = tryKeeperSave(this.ball, ak, this.diff.keeperSpill);
      const save = s1 || s2;
      if (save === 'save') {
        const team = s1 ? 'home' : 'away';
        this.stats[team].saves++;
        audio.save();
        this.showFlash('PENYELAMATAN!', team === 'home' ? 'Kiper Senja menepis bola' : 'Kiper Samudra menepis bola', 1.4);
      } else if (save === 'spill') {
        audio.save();
        this.showFlash('BOLA LEPAS!', 'Kiper menepis, bola liar di kotak penalti', 1.4);
      }
    }
  }

  idleDrift(dt) {
    // On the title screen the teams hold a gentle warm-up shape.
    for (const p of this.squad) {
      if (p.role === 'GK') continue;
      const tx = p.homeX + Math.sin(this.phaseT * 0.5 + p.id) * 14;
      const ty = p.homeY + Math.cos(this.phaseT * 0.4 + p.id * 2) * 10;
      moveToward(p, tx, ty, 40, dt);
      applyMotion(p, dt);
    }
    this.ball.x = PITCH.x + PITCH.w / 2 + Math.sin(this.phaseT * 0.6) * 8;
    this.ball.y = PITCH.y + PITCH.h / 2 + Math.cos(this.phaseT * 0.5) * 6;
  }

  updateControlled(input, dt) {
    const me = this.controlled;
    // Auto-switch: when we do not have the ball, control goes to the home
    // player nearest the ball; when we do, it stays with the carrier.
    if (this.ball.owner && this.ball.owner.team === 'home') {
      this.controlled = this.ball.owner;
    } else if (!this.ball.owner || this.ball.owner.team === 'away') {
      if (this.switchCd <= 0) {
        const cands = this.squad.filter((p) => p.team === 'home' && p.role !== 'GK');
        let best = cands[0];
        let bestD = 1e9;
        for (const p of cands) {
          const d = dist(p.x, p.y, this.ball.x, this.ball.y);
          if (d < bestD) { bestD = d; best = p; }
        }
        if (best !== this.controlled) {
          this.controlled = best;
          this.switchCd = TUNING.controlSwitchDelay;
        }
      }
    }
    if (!me && this.controlled) return;
    const p = this.controlled;
    if (!p) return;
    const mv = input.moveVector ? input.moveVector() : { x: 0, y: 0 };
    const sprint = !!(input.sprint && p.stamina > 1);
    const sp = speedOf(p, sprint);
    const len = Math.hypot(mv.x, mv.y);
    if (len > 0.1) {
      p.vx = (mv.x / len) * sp;
      p.vy = (mv.y / len) * sp;
    } else {
      p.vx *= 0.8;
      p.vy *= 0.8;
    }
    drainStamina(p, sprint && len > 0.1, dt);
    applyMotion(p, dt);
    if (input.consumePass && input.consumePass()) this.passToBest();
    if (input.consumeThrough && input.consumeThrough()) this.throughBall();
    if (input.consumeShoot) {
      const shot = input.consumeShoot();
      if (shot) this.shoot(shot.power, shot.aimY);
    }
    if (input.consumeClick) {
      const pt = input.consumeClick();
      if (pt) this.passTowardPoint(pt.x, pt.y);
    }
  }

  updateAI(dt) {
    // Keepers always live their own life.
    keeperUpdate(keeperOf(this.squad, 'home'), this.ball, this.diff, dt);
    keeperUpdate(keeperOf(this.squad, 'away'), this.ball, this.diff, dt);
    // Support runs for the team in possession; pressing for the other side.
    supportRuns(this.squad, this.ball, dt);
    const tackler = pressUpdate(this.squad, this.ball, this.diff, dt);
    if (tackler && this.ball.owner) {
      const carrier = this.ball.owner;
      if (carrier.team === 'home') {
        this.stats.away.tackles++;
        // A boxed-in carrier slips the through ball instead of losing it.
        if (Math.random() < 0.45) {
          this.throughBall();
        } else {
          this.ball.owner = tackler;
          this.lastEvent = 'tackle';
        }
      } else {
        this.stats.home.tackles++;
        this.ball.owner = tackler;
        this.lastEvent = 'tackle';
      }
    }
    // Away team with the ball plays its own game.
    if (this.ball.owner && this.ball.owner.team === 'away') {
      const act = awayBrain(this.squad, this.ball, this.diff, dt, this.awayState);
      if (act && act.type === 'shoot') {
        shootBall(this.ball, act.tx, act.ty, 0.85, this.ball.owner);
        this.stats.away.shots++;
        audio.kick(0.85);
      } else if (act && act.type === 'pass' && act.target) {
        const err = this.diff.awayPassError;
        kickBall(this.ball, act.target.x + (Math.random() - 0.5) * err, act.target.y + (Math.random() - 0.5) * err, TUNING.passSpeed, 0, this.ball.owner);
        this.stats.away.passes++;
        audio.pass();
      }
    }
    // The away keeper distributes after a save instead of holding the ball.
    const holdingKeeper = this.ball.owner && this.ball.owner.role === 'GK' ? this.ball.owner : null;
    this.keeperHold = holdingKeeper ? (this.keeperHold || 0) + dt : 0;
    for (const team of ['home', 'away']) {
      const k = keeperOf(this.squad, team);
      if (this.ball.owner === k && (this.keeperHold || 0) > 1.2) {
        const mates = this.squad.filter((p) => p.team === team && p.role === 'DF');
        const m = mates[Math.floor(Math.random() * mates.length)];
        if (m) {
          kickBall(this.ball, m.x, m.y, TUNING.passSpeed * 0.9, 0, k);
          this.stats[team].passes++;
        }
      }
    }
  }

  handleBallResult(result) {
    if (!result) return;
    const cy = PITCH.y + PITCH.h / 2;
    if (result === 'goal-home' || result === 'goal-away') {
      const team = result === 'goal-home' ? 'home' : 'away';
      this.score[team]++;
      const scorer = this.ball.lastTouch;
      const minute = Math.floor((this.elapsed / MATCH_SECONDS) * GAME_MINUTES);
      this.goalInfo = { team, scorer: scorer ? scorer.name : 'Striker', minute: Math.max(1, minute) };
      this.phase = 'goal';
      this.phaseT = 0;
      this.wave = 0.001;
      audio.goalCheer();
      if (team === 'home') {
        this.showFlash(`GOL! ${this.goalInfo.scorer} ${this.goalInfo.minute}'`, `Senja FC ${this.score.home} - ${this.score.away} Samudra FC`, 3.0);
      } else {
        this.showFlash(`GOL SAMUDRA ${this.goalInfo.minute}'`, `Senja FC ${this.score.home} - ${this.score.away} Samudra FC`, 3.0);
      }
      return;
    }
    if (result === 'post') {
      const hit = this.ball.postHit;
      if (hit) {
        for (let i = 0; i < 14; i++) {
          this.sparks.push({
            x: hit.x, y: hit.y,
            vx: (Math.random() - 0.5) * 320,
            vy: -Math.random() * 260,
            t: 0,
          });
        }
      }
      audio.post();
      this.showFlash('KENA TIANG!', 'Bola memantul kembali ke permainan', 1.6);
      return;
    }
    if (result === 'out') {
      // Near-miss feedback: a shot that sails just past the post.
      const nearPost = Math.abs(this.ball.y - cy) < PITCH.goalHalf + 34
        && (this.ball.x <= PITCH.x + 4 || this.ball.x >= PITCH.x + PITCH.w - 4);
      if (nearPost && this.ball.lastTouch && this.ball.lastTouch.team) {
        audio.nearMiss();
        this.showFlash('HAMPIR!', 'Tembakan meleset tipis dari gawang', 1.5);
      }
      // Restart with a throw-in: the nearest player of the team that did
      // not touch it last takes it from the touchline.
      const lastTeam = this.ball.lastTouch ? this.ball.lastTouch.team : 'home';
      const team = lastTeam === 'home' ? 'away' : 'home';
      const taker = this.squad
        .filter((p) => p.team === team && p.role !== 'GK')
        .sort((a, b) => dist(a.x, a.y, this.ball.x, this.ball.y) - dist(b.x, b.y, this.ball.x, this.ball.y))[0];
      if (taker) {
        taker.x = clamp(this.ball.x, PITCH.x + 30, PITCH.x + PITCH.w - 30);
        taker.y = this.ball.y < cy ? PITCH.y + 24 : PITCH.y + PITCH.h - 24;
        this.ball.x = taker.x;
        this.ball.y = taker.y;
        this.ball.owner = taker;
        this.ball.vx = 0; this.ball.vy = 0; this.ball.vz = 0; this.ball.z = 0;
        if (team === 'home') this.controlled = taker;
      }
    }
  }
}
