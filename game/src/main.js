// Senja Cup r3 — the loop: wire input to the match, step it at a fixed
// 60 Hz, and draw every frame. The ?shot= scenes stage one still frame of
// the game for screenshots: kickoff, buildup, goal and full time.

import { CANVAS_W, CANVAS_H } from './config.js';
import { Match } from './match.js';
import { createInput } from './input.js';
import { render } from './render.js';
import { audio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const match = new Match();
const params = new URLSearchParams(window.location.search);
const shotScene = params.get('shot');

const input = createInput(canvas, match, (code) => {
  if (code === 'Enter') {
    if (match.phase === 'title') {
      audio.unlock();
      audio.ui();
      match.startMatch();
    }
  }
  if (code === 'KeyR') {
    if (match.phase === 'full' || match.phase === 'title') {
      audio.ui();
      match.startMatch();
    }
  }
  if (code === 'Digit1') match.setDifficulty('santai');
  if (code === 'Digit2') match.setDifficulty('derby');
  if (code === 'Digit3') match.setDifficulty('legenda');
  if (code === 'KeyD' && match.phase === 'title') {
    match.cycleDifficulty();
    audio.ui();
  }
});

// --- Screenshot scenes -----------------------------------------------------
// Each scene puts the match in a fixed, readable state and draws one frame.
// The ball, the scoreboard and the clock are all the game's own state.
function stageScene(name) {
  if (name === 'kickoff') {
    match.phase = 'countdown';
    match.phaseT = 1.6;
    return;
  }
  if (name === 'buildup') {
    match.startMatch();
    match.phase = 'play';
    match.phaseT = 0;
    match.elapsed = 32;
    const carrier = match.squad.find((p) => p.team === 'home' && p.role === 'MF');
    carrier.x = 760;
    carrier.y = 330;
    match.ball.owner = carrier;
    match.ball.x = carrier.x + 16;
    match.ball.y = carrier.y + 10;
    // A short golden trail behind the carrier, so the run reads at speed.
    match.ball.trail = [
      { x: 690, y: 322, z: 0 },
      { x: 715, y: 326, z: 0 },
      { x: 740, y: 329, z: 0 },
    ];
    match.controlled = carrier;
    const fw = match.squad.find((p) => p.team === 'home' && p.role === 'FW');
    fw.x = 980;
    fw.y = 300;
    return;
  }
  if (name === 'goal') {
    match.startMatch();
    match.phase = 'goal';
    match.phaseT = 1.2;
    match.elapsed = 41;
    match.score = { home: 1, away: 0 };
    match.goalInfo = { team: 'home', scorer: 'Striker', minute: 27 };
    match.wave = 0.35;
    match.showFlash("GOL! Striker 27'", 'Senja FC 1 - 0 Samudra FC', 3.0);
    // Mid-flash so the banner is fully visible in the still frame.
    if (match.flash) match.flash.t = 1.0;
    // The ball rests inside the net, past the beaten keeper.
    match.ball.x = 1232;
    match.ball.y = 412;
    match.ball.z = 0;
    match.ball.owner = null;
    return;
  }
  if (name === 'fulltime') {
    match.startMatch();
    match.phase = 'full';
    match.phaseT = 0;
    match.elapsed = 150;
    match.score = { home: 2, away: 1 };
    match.stats.home = { shots: 9, passes: 41, through: 4, saves: 3, tackles: 6 };
    match.stats.away = { shots: 7, passes: 36, through: 2, saves: 5, tackles: 8 };
    return;
  }
}

let last = performance.now();
let acc = 0;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  input.tickCharge(dt);
  if (!shotScene) {
    acc += dt;
    const step = 1 / 60;
    let guard = 0;
    while (acc >= step && guard < 5) {
      match.update(step, input);
      acc -= step;
      guard++;
    }
  }
  render(ctx, match, input, now / 1000);
  requestAnimationFrame(frame);
}

if (shotScene) {
  stageScene(shotScene);
  render(ctx, match, input, 1.2);
} else {
  requestAnimationFrame(frame);
}
