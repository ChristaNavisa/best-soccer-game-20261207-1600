// Senja Cup — the match: clock, score, kickoffs, goals and the whistle.
// One job: the rules. It owns the phase machine and every action the
// players can take with the ball: pass, through ball and shot.

import { PITCH, TEAMS, TUNE } from './config.js';
import { chooseControlled, resetPositions, updatePlayers, updateTackles } from './players.js';
import { crossedGoalLine, keepBallInPlay, kickBall, placeBallCenter, updateBall } from './ball.js';
import { playGoal, playKick, playPass, playSave, playWhistle } from './audio.js';
import { goalMouth } from './pitch.js';

const COMMENTARY_PASS = [
  'keeps it ticking over in midfield.',
  'spreads it wide — patient build-up from the back.',
  'one touch, two touch, move.',
  'finds the feet of the runner.',
];
const COMMENTARY_THROUGH = [
  'threads it through for the run — the flag stays down!',
  'slides it into the channel — the striker is away!',
  'a defence-splitter, perfectly weighted!',
];

export function createMatch() {
  return {
    phase: 'title', // title | kickoff | play | goal | halftime | fulltime
    half: 1,
    clockSeconds: 0,
    score: { sen: 0, sam: 0 },
    stats: {
      shots: { sen: 0, sam: 0 },
      passes: { sen: 0, sam: 0 },
      through: { sen: 0, sam: 0 },
    },
    commentary: 'Kick off under the sunset lights.',
    banner: null, // {title, sub, seconds}
    wave: 0, // crowd wave strength 0..1
    confetti: [],
    kickoffTeam: 'sen',
    phaseTimer: 0,
    goalScorer: null,
    aiTimer: 0,
  };
}

export function clockText(g) {
  const total = Math.floor(g.match.clockSeconds);
  const mm = String(Math.floor(total / 60)).padStart(2, '0');
  const ss = String(total % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export function halfText(g) {
  if (g.match.phase === 'fulltime') return 'FULL';
  if (g.match.phase === 'halftime') return 'HALF TIME';
  return g.match.half === 1 ? '1ST HALF' : '2ND HALF';
}

function startKickoff(g, team) {
  g.match.kickoffTeam = team;
  g.match.phase = 'kickoff';
  g.match.phaseTimer = 0.6;
  resetPositions(g.players, team);
  placeBallCenter(g.ball);
  const taker = g.players.find((p) => p.team === team && p.role === 'striker');
  if (taker) g.ball.owner = taker;
  chooseControlled(g);
  g.match.commentary = team === 'sen'
    ? 'Senja FC to kick off — the derby is underway.'
    : 'Samudra FC restart from the centre spot.';
}

export function startMatch(g) {
  g.match.score = { sen: 0, sam: 0 };
  g.match.stats = {
    shots: { sen: 0, sam: 0 },
    passes: { sen: 0, sam: 0 },
    through: { sen: 0, sam: 0 },
  };
  g.match.half = 1;
  g.match.clockSeconds = 0;
  g.match.banner = null;
  g.match.wave = 0;
  g.match.confetti = [];
  g.match.commentary = 'Kick off under the sunset lights.';
  startKickoff(g, 'sen');
}

function doGoal(g, scoringTeam, scorer) {
  const m = g.match;
  m.score[scoringTeam] += 1;
  m.phase = 'goal';
  m.phaseTimer = TUNE.goalBannerSeconds;
  m.goalScorer = scorer;
  const minute = Math.floor(m.clockSeconds / 60) + 1;
  const scoreLine = `${TEAMS.sen.name} ${m.score.sen} : ${m.score.sam} ${TEAMS.sam.name}`;
  m.banner = {
    title: 'GOAL!',
    sub: `${scorer.name} ${minute}' — ${scoreLine}`,
  };
  m.commentary = `GOAL — ${scorer.name} makes it ${m.score.sen}-${m.score.sam} in the ${minute}th minute. The stands erupt.`;
  m.wave = 1;
  m.confetti = makeConfetti(scoringTeam);
  playGoal();
}

function makeConfetti(scoringTeam) {
  const mouth = goalMouth(scoringTeam === 'sen' ? 1 : 0);
  const bits = [];
  for (let i = 0; i < 90; i++) {
    bits.push({
      x: mouth.x,
      y: mouth.cy + (Math.random() - 0.5) * 140,
      vx: (Math.random() - 0.5) * 340,
      vy: (Math.random() - 0.5) * 340 - 60,
      color: ['#ffd23f', '#ff8c1a', '#f4f6f8', '#2f7fe0'][i % 4],
      life: 1.4 + Math.random(),
    });
  }
  return bits;
}

// Pick the best pass target: forward, open, and near the click if given.
function pickPassTarget(g, carrier, click) {
  const mates = g.players.filter(
    (p) => p.team === carrier.team && p !== carrier && p.role !== 'keeper',
  );
  let best = null;
  let bestScore = -Infinity;
  for (const mate of mates) {
    const dx = mate.x - carrier.x;
    const dy = mate.y - carrier.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 30 || dist > 520) continue;
    const dir = TEAMS[carrier.team].attacks;
    let score = dx * dir * 1.4 - dist * 0.55;
    // Prefer the runner ahead of the ball.
    if (mate.role === 'striker') score += 40;
    if (click) {
      const cd = Math.hypot(mate.x - click.x, mate.y - click.y);
      score -= cd * 0.9;
    }
    // Prefer a mate with space around them.
    let nearestFoe = Infinity;
    for (const foe of g.players) {
      if (foe.team === carrier.team) continue;
      nearestFoe = Math.min(nearestFoe, Math.hypot(foe.x - mate.x, foe.y - mate.y));
    }
    score += Math.min(60, nearestFoe);
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

function doPass(g, click) {
  const carrier = g.ball.owner;
  if (!carrier) return;
  const target = pickPassTarget(g, carrier, click);
  if (!target) return;
  // Tired legs pass wide: stamina bends the pass off target.
  const wobble = carrier.stamina < 35 ? (Math.random() - 0.5) * 46 : 0;
  kickBall(
    g.ball,
    target.x + target.vx * 0.25 + wobble,
    target.y + target.vy * 0.25,
    TUNE.passSpeed, 0, carrier,
  );
  g.match.stats.passes[carrier.team] += 1;
  g.match.commentary = `${carrier.name} ${COMMENTARY_PASS[Math.floor(Math.random() * COMMENTARY_PASS.length)]}`;
  playPass();
}

function doThroughBall(g) {
  const carrier = g.ball.owner;
  if (!carrier) return;
  const dir = TEAMS[carrier.team].attacks;
  const runner = g.players
    .filter((p) => p.team === carrier.team && p.role === 'striker')
    .sort((a, b) => b.x * dir - a.x * dir)[0];
  if (!runner) return;
  const tx = runner.x + dir * 150;
  const ty = runner.y;
  kickBall(g.ball, tx, ty, TUNE.throughSpeed, 0, carrier);
  g.match.stats.through[carrier.team] += 1;
  g.match.stats.passes[carrier.team] += 1;
  g.match.commentary = `${carrier.name} ${COMMENTARY_THROUGH[Math.floor(Math.random() * COMMENTARY_THROUGH.length)]}`;
  playPass();
}

function doShoot(g, aimUp) {
  const carrier = g.ball.owner;
  if (!carrier) return;
  const dir = TEAMS[carrier.team].attacks;
  const mouth = goalMouth(dir === 1 ? 1 : 0);
  // Aim for the post away from where the keeper stands.
  const keeper = g.players.find(
    (p) => p.team !== carrier.team && p.role === 'keeper',
  );
  const keeperHigh = keeper ? keeper.y < mouth.cy : false;
  const aimY = aimUp
    ? (keeperHigh ? mouth.bottom - 22 : mouth.top + 22)
    : (keeperHigh ? mouth.top + 22 : mouth.bottom - 22);
  const dist = Math.hypot(mouth.x - carrier.x, aimY - carrier.y);
  const power = Math.min(TUNE.shotSpeed, 520 + dist * 0.55);
  kickBall(g.ball, mouth.x, aimY, power, TUNE.shotLoft, carrier);
  g.match.stats.shots[carrier.team] += 1;
  g.match.commentary = `${carrier.name} pulls the trigger!`;
  playKick();
}

function aiAct(g, dt) {
  const m = g.match;
  m.aiTimer -= dt;
  if (m.aiTimer > 0) return;
  m.aiTimer = 0.5 + Math.random() * 0.4;
  const ball = g.ball;
  if (!ball.owner || ball.owner.team !== 'sam') return;
  const carrier = ball.owner;
  // A keeper distributes — they never shoot at the goal they defend.
  if (carrier.role === 'keeper') {
    doPass(g, null);
    return;
  }
  const dir = TEAMS.sam.attacks;
  const mouth = goalMouth(0);
  const distGoal = Math.hypot(mouth.x - carrier.x, mouth.cy - carrier.y);
  const pressed = g.players.some(
    (p) => p.team === 'sen' && Math.hypot(p.x - carrier.x, p.y - carrier.y) < 46,
  );
  if (distGoal < 270 && Math.random() < 0.6) {
    doShoot(g, Math.random() < 0.5);
    return;
  }
  if (pressed || Math.random() < 0.35) {
    if (Math.random() < 0.4) doThroughBall(g);
    else doPass(g, null);
    return;
  }
  // Otherwise the carrier keeps dribbling (players.js steers them).
}

function handleOutOfPlay(g) {
  const ball = g.ball;
  const p = PITCH;
  const cy = p.y + p.height / 2;
  const inMouth = ball.y > cy - p.goalMouth / 2 && ball.y < cy + p.goalMouth / 2;
  if (ball.x < p.x || ball.x > p.x + p.width) {
    if (!inMouth) {
      // Goal kick: the defending keeper restarts from the six-yard box.
      const defending = ball.x < p.x ? 'sen' : 'sam';
      const keeper = g.players.find(
        (pl) => pl.team === defending && pl.role === 'keeper',
      );
      if (keeper) {
        ball.x = keeper.x + (defending === 'sen' ? 40 : -40);
        ball.y = keeper.y;
        ball.owner = keeper;
        ball.vx = 0;
        ball.vy = 0;
        g.match.commentary = 'Goal kick — the keeper restarts play.';
      }
      return;
    }
  }
  if (ball.y < p.y || ball.y > p.y + p.height) {
    // Throw-in to the team that did not touch it last.
    const throwTeam = ball.lastTouch && ball.lastTouch.team === 'sen' ? 'sam' : 'sen';
    const taker = g.players
      .filter((pl) => pl.team === throwTeam && pl.role !== 'keeper')
      .sort((a, b) => Math.hypot(a.x - ball.x, a.y - ball.y)
        - Math.hypot(b.x - ball.x, b.y - ball.y))[0];
    if (taker) {
      ball.x = Math.max(p.x + 30, Math.min(p.x + p.width - 30, ball.x));
      ball.y = Math.max(p.y + 30, Math.min(p.y + p.height - 30, ball.y));
      ball.owner = taker;
      ball.vx = 0;
      ball.vy = 0;
      g.match.commentary = `Throw-in — ${taker.name} takes it quickly.`;
    }
  }
}

export function updateMatch(g, dt, input) {
  const m = g.match;
  const actions = input.consumeActions();

  if (actions.restart && (m.phase === 'fulltime' || m.phase === 'title')) {
    startMatch(g);
    return;
  }
  if (m.phase === 'title') {
    if (actions.kickoff) {
      startMatch(g);
      playWhistle(false);
    }
    return;
  }
  if (m.phase === 'fulltime') return;

  if (m.phase === 'kickoff') {
    m.phaseTimer -= dt;
    if (m.phaseTimer <= 0) {
      m.phase = 'play';
      playWhistle(false);
    }
    return;
  }

  if (m.phase === 'goal') {
    m.phaseTimer -= dt;
    m.wave = Math.max(0, m.phaseTimer / TUNE.goalBannerSeconds);
    updateConfetti(g, dt);
    if (m.phaseTimer <= 0) {
      m.banner = null;
      m.wave = 0;
      const conceded = m.goalScorer.team === 'sen' ? 'sam' : 'sen';
      startKickoff(g, conceded);
    }
    return;
  }

  if (m.phase === 'halftime') {
    m.phaseTimer -= dt;
    if (m.phaseTimer <= 0) {
      m.half = 2;
      startKickoff(g, m.kickoffTeam === 'sen' ? 'sam' : 'sen');
    }
    return;
  }

  // Phase 'play'.
  m.clockSeconds += dt * TUNE.clockRate;
  const halfEnd = m.half === 1 ? 45 * 60 : 90 * 60;
  if (m.clockSeconds >= halfEnd) {
    if (m.half === 1) {
      m.phase = 'halftime';
      m.phaseTimer = TUNE.halftimeSeconds;
      m.commentary = 'Half time — Senja FC hold the lead at the break.';
      playWhistle(true);
    } else {
      m.phase = 'fulltime';
      m.commentary = m.score.sen > m.score.sam
        ? 'Senja FC win the twilight derby!'
        : m.score.sen < m.score.sam
          ? 'Samudra FC steal the derby at the death!'
          : 'Honours even in the twilight derby.';
      playWhistle(true);
    }
    return;
  }

  // Human actions with the ball.
  const carrier = g.ball.owner;
  if (carrier && carrier.team === 'sen' && carrier.controlled) {
    if (actions.pass) doPass(g, null);
    else if (actions.through) doThroughBall(g);
    else if (actions.shoot) doShoot(g, input.up);
    if (actions.click) doPass(g, actions.click);
  }

  aiAct(g, dt);
  updatePlayers(g, dt, input.moveVector(), input.sprint);
  updateBall(g, dt);
  keeperSaveCheck(g);
  updateTackles(g, dt);
  chooseControlled(g);

  const scorer = crossedGoalLine(g.ball);
  if (scorer) {
    const scorerPlayer = g.ball.lastTouch;
    g.ball.inNet = true;
    doGoal(g, scorer, scorerPlayer && scorerPlayer.team === scorer
      ? scorerPlayer
      : g.players.find((p) => p.team === scorer && p.role === 'striker'));
    return;
  }

  handleOutOfPlay(g);
  keepBallInPlay(g.ball);
  updateConfetti(g, dt);
  if (m.wave > 0) m.wave = Math.max(0, m.wave - dt * 0.25);
}

function updateConfetti(g, dt) {
  const m = g.match;
  for (const bit of m.confetti) {
    bit.x += bit.vx * dt;
    bit.y += bit.vy * dt;
    bit.vy += 300 * dt;
    bit.life -= dt;
  }
  m.confetti = m.confetti.filter((bit) => bit.life > 0);
}

// Keeper read: a fast ball at the goal is saved if the keeper gets there.
export function keeperSaveCheck(g) {
  const ball = g.ball;
  if (ball.owner || Math.hypot(ball.vx, ball.vy) < 420) return;
  const defending = ball.vx > 0 ? 'sam' : 'sen';
  const keeper = g.players.find(
    (p) => p.team === defending && p.role === 'keeper',
  );
  if (!keeper) return;
  const mouth = goalMouth(defending === 'sen' ? 0 : 1);
  const willScore = ball.y > mouth.top && ball.y < mouth.bottom;
  if (!willScore) return;
  const d = Math.hypot(keeper.x - ball.x, keeper.y - ball.y);
  if (d < 70 && Math.random() < 0.55) {
    ball.vx = -ball.vx * 0.5;
    ball.vy = (Math.random() - 0.5) * 300;
    ball.vz = 120;
    g.match.commentary = `${keeper.name} gets a glove to it — what a save!`;
    playSave();
  }
}
