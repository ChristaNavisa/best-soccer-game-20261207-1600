// Senja Cup bootstrap: build the match, wire input, run the loop. A staged
// screenshot (?shot=start|play|goal|end&seed=1) renders one frozen frame;
// without a shot the match plays live.

import { CANVAS_H, CANVAS_W } from './config.js';
import { makeInput } from './input.js';
import { drawGame, makeRenderer } from './render.js';
import { applyShot } from './shots.js';
import { makeWorld, updateWorld } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '1');
const shot = params.get('shot');

const world = makeWorld();
const renderer = makeRenderer(seed);
const input = makeInput(canvas);

if (shot) {
  // A staged shot: fixed state, one frame, no clock running.
  applyShot(world, shot);
  drawGame(ctx, renderer, world, input);
} else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    updateWorld(world, input, dt);
    drawGame(ctx, renderer, world, input);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
