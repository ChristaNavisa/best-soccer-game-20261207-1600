// Senja Cup — the entry point: loop, title keys and screenshot scenes.
// One clear job: wire the canvas, the input and the match together.

import { VIEW_W, VIEW_H, PITCH, TEAMS } from './config.js';
import { Match, PHASE } from './match.js';
import { Input } from './input.js';
import { render } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const match = new Match();
const input = new Input(canvas);

// Kickoff formation behind the title screen, so the title already shows a match.
match.setupKickoff();
match.phase = PHASE.TITLE;

// --- Screenshot scenes ----------------------------------------------------
// ?shot=kickoff|buildup|goal|fulltime stages one real frame of the game's own
// code, so the screenshots are renders of the game itself, not composites.
function setupShot(name) {
  const cx = PITCH.x + PITCH.w / 2;
  const cy = PITCH.y + PITCH.h / 2;
  if (name === 'kickoff') {
    match.setupKickoff();
    match.phase = PHASE.PLAY;
    match.elapsed = 0;
  } else if (name === 'buildup') {
    match.setupKickoff();
    match.phase = PHASE.PLAY;
    match.elapsed = 46.8; // 23:24 on the clock
    match.score = { home: 1, away: 0 };
    match.passes = { home: 23, away: 17 };
    match.shots = { home: 4, away: 2 };
    match.throughBalls = { home: 2, away: 0 };
    // A through ball is travelling from the Senja midfielder into the space
    // ahead of the striker, who is timing his run beyond the defence.
    const mf = match.players.find((p) => p.team === 'home' && p.role === 'MF');
    const fw = match.players.find((p) => p.team === 'home' && p.role === 'FW');
    mf.x = cx - 60;
    mf.y = cy + 40;
    fw.x = cx + 260;
    fw.y = cy - 120;
    match.ball.owner = null;
    match.ball.x = cx + 40;
    match.ball.y = cy - 10;
    match.ball.vx = 640;
    match.ball.vy = -140;
    match.ball.z = 0;
    match.ball.trail = [
      { x: cx - 60, y: cy + 40 }, { x: cx - 20, y: cy + 25 },
      { x: cx + 10, y: cy + 5 }, { x: cx + 40, y: cy - 10 },
    ];
    const opp = match.players.find((p) => p.team === 'away' && p.role === 'MF');
    opp.x = cx + 90;
    opp.y = cy + 30;
    match.lastEvent = 'Raka threads it through for Arun — the run is on!';
    match.pickControlled();
  } else if (name === 'goal') {
    match.setupKickoff();
    match.phase = PHASE.GOAL;
    match.phaseAt = match.now;
    match.elapsed = 134.6; // 67:18 on the clock
    match.score = { home: 2, away: 1 };
    match.excitement = 1;
    match.wave = { originX: PITCH.x + PITCH.w, dir: -1, startedAt: match.now, strength: 1 };
    const fw = match.players.find((p) => p.team === 'home' && p.role === 'FW');
    fw.x = PITCH.x + PITCH.w - 120;
    fw.y = cy - 60;
    match.ball.owner = null;
    match.ball.x = PITCH.x + PITCH.w + 12;
    match.ball.y = cy + 8;
    match.ball.z = 0;
    match.ball.vx = 0;
    match.ball.vy = 0;
    match.burst(PITCH.x + PITCH.w, cy, TEAMS.home.kit, 90, 260);
    match.burst(PITCH.x + PITCH.w, cy, '#ffd166', 60, 200);
    // The staged frame is frozen, so scatter the confetti by hand: a burst
    // caught half a second into its flight, spread across the goal mouth.
    for (const pt of match.particles) {
      pt.x += pt.vx * 0.5;
      pt.y += pt.vy * 0.5 + 40;
    }
    match.showBanner('GOAL!', "Arun 67' — Senja FC 2 : 1", 3.0);
    match.lastEvent = 'GOAL — Arun makes it 2-1 in the 67th minute. The stands erupt.';
  } else if (name === 'fulltime') {
    match.setupKickoff();
    match.phase = PHASE.FULL;
    match.elapsed = 180;
    match.score = { home: 3, away: 2 };
    match.shots = { home: 11, away: 8 };
    match.passes = { home: 64, away: 51 };
    match.throughBalls = { home: 5, away: 2 };
    match.lastEvent = 'Full time — Senja FC take the twilight derby.';
  }
}

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  setupShot(shot);
  // Freeze the staged frame: draw once now, and keep redrawing the same
  // state so the capture always shows the staged moment.
  render(ctx, match, 1.234);
  window.__shotReady = true;
}

let last = performance.now();
let time = 0;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  time += dt;

  if (!shot) {
    if (match.phase === PHASE.TITLE && input.enterPressed) {
      match.startMatch();
    } else if (match.phase === PHASE.FULL && input.restartPressed) {
      match.startMatch();
    }
    match.update(dt, input);
  }
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  render(ctx, match, time);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
