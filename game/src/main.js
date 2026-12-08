// Senja Cup — the loop and the screenshot scenes.
// One job: wire input, match and render together, and stage the four
// moments the screenshots show: kickoff, build-up, goal, full time.
// Scenes are real renders of this game's own code, set up deterministically
// from ?shot=kickoff|buildup|goal|fulltime&seed=1.

import { PITCH, mulberry32 } from './config.js';
import { createInput } from './input.js';
import { unlockAudio } from './audio.js';
import { createMatch, startMatch, updateMatch } from './match.js';
import { makeBall, placeBallCenter } from './ball.js';
import { makeSquad, resetPositions } from './players.js';
import { render } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const g = {
  players: makeSquad(),
  ball: makeBall(),
  match: createMatch(),
  input: createInput(canvas),
};

function applyScene(name) {
  const m = g.match;
  const cx = PITCH.x + PITCH.width / 2;
  const cy = PITCH.y + PITCH.height / 2;
  if (name === 'kickoff') {
    startMatch(g);
    m.commentary = 'Kick off under the sunset lights.';
    m.stats = {
      shots: { sen: 0, sam: 0 },
      passes: { sen: 0, sam: 0 },
      through: { sen: 0, sam: 0 },
    };
  } else if (name === 'buildup') {
    startMatch(g);
    m.phase = 'play';
    m.clockSeconds = 23 * 60 + 24;
    m.score = { sen: 1, sam: 0 };
    m.stats = {
      shots: { sen: 4, sam: 2 },
      passes: { sen: 23, sam: 17 },
      through: { sen: 2, sam: 0 },
    };
    // Raka (8) has just threaded it through for Arun (9).
    const raka = g.players.find((p) => p.name === 'Raka');
    const arun = g.players.find((p) => p.name === 'Arun');
    const yoga = g.players.find((p) => p.name === 'Yoga');
    resetPositions(g.players, 'sen');
    raka.x = cx - 60;
    raka.y = cy + 66;
    arun.x = cx + 150;
    arun.y = cy - 30;
    yoga.x = cx + 130;
    yoga.y = cy + 60;
    g.ball.owner = null;
    g.ball.x = cx + 20;
    g.ball.y = cy + 18;
    g.ball.z = 0;
    g.ball.vx = 430;
    g.ball.vy = -90;
    g.ball.trail = [
      { x: cx - 60, y: cy + 66, z: 0 },
      { x: cx - 30, y: cy + 50, z: 0 },
      { x: cx, y: cy + 34, z: 0 },
      { x: cx + 20, y: cy + 18, z: 0 },
    ];
    g.ball.lastTouch = raka;
    m.commentary = 'Raka threads it through for Arun — the run is on!';
    const controlled = g.players.find((p) => p.controlled);
    if (controlled) controlled.controlled = false;
    arun.controlled = true;
  } else if (name === 'goal') {
    startMatch(g);
    m.phase = 'play';
    m.half = 2;
    m.clockSeconds = 67 * 60 + 18;
    m.score = { sen: 2, sam: 1 };
    m.stats = {
      shots: { sen: 9, sam: 6 },
      passes: { sen: 51, sam: 44 },
      through: { sen: 4, sam: 1 },
    };
    const arun = g.players.find((p) => p.name === 'Arun');
    const eko = g.players.find((p) => p.name === 'Eko');
    resetPositions(g.players, 'sam');
    arun.x = PITCH.x + PITCH.width - 190;
    arun.y = cy + 8;
    eko.x = PITCH.x + PITCH.width - 60;
    eko.y = cy + 52;
    g.ball.owner = null;
    g.ball.x = PITCH.x + PITCH.width - 6;
    g.ball.y = cy + 26;
    g.ball.z = 0;
    g.ball.vx = 0;
    g.ball.vy = 0;
    g.ball.inNet = true;
    g.ball.lastTouch = arun;
    m.banner = { title: 'GOAL!', sub: "Arun 67' — Senja FC 2 : 1 Samudra FC" };
    m.wave = 1;
    m.commentary = 'GOAL — Arun makes it 2-1 in the 67th minute. The stands erupt.';
    // Frozen confetti over the goal: the scene holds still, so the bits
    // are placed once from a fixed seed instead of falling.
    const rng = mulberry32(7);
    m.confetti = [];
    for (let i = 0; i < 60; i++) {
      m.confetti.push({
        x: PITCH.x + PITCH.width - 40 + (rng() - 0.5) * 220,
        y: cy + (rng() - 0.5) * 260,
        vx: 0,
        vy: 0,
        color: ['#ffd23f', '#ff8c1a', '#f4f6f8', '#2f7fe0'][i % 4],
        life: 1.5,
      });
    }
    const controlled = g.players.find((p) => p.controlled);
    if (controlled) controlled.controlled = false;
    arun.controlled = true;
  } else if (name === 'fulltime') {
    startMatch(g);
    m.phase = 'fulltime';
    m.clockSeconds = 90 * 60;
    m.score = { sen: 3, sam: 2 };
    m.stats = {
      shots: { sen: 11, sam: 8 },
      passes: { sen: 64, sam: 51 },
      through: { sen: 5, sam: 2 },
    };
    m.commentary = 'Senja FC win the twilight derby!';
    m.banner = null;
    m.wave = 0;
  }
}

function frame(now) {
  const dt = Math.min(0.05, (now - frame.last) / 1000 || 0.016);
  frame.last = now;
  updateMatch(g, dt, g.input);
  render(ctx, g);
  requestAnimationFrame(frame);
}

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  // Screenshot mode: a clean 1280x720 frame, no help text below the game.
  document.querySelector('.help')?.remove();
  const stage = document.querySelector('.stage');
  if (stage) stage.style.padding = '0';
  canvas.style.width = '1280px';
  canvas.style.height = '720px';
  applyScene(shot);
  render(ctx, g);
  // Keep rendering: the crowd wave and confetti animate, the scene holds.
  requestAnimationFrame(function still(now) {
    frame.last = now;
    render(ctx, g);
    requestAnimationFrame(still);
  });
} else {
  canvas.addEventListener('pointerdown', unlockAudio, { once: true });
  window.addEventListener('keydown', unlockAudio, { once: true });
  placeBallCenter(g.ball);
  requestAnimationFrame(frame);
}
