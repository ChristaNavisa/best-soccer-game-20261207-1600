// Keyboard and mouse state. One clear job: remember what the player is
// pressing right now, and whether a shoot or pass was just asked for.

import { PITCH } from './config.js';

export function makeInput(canvas) {
  const keys = new Set();
  const input = {
    // Aim at the far goal until the mouse moves: the aim line then reads
    // as an aimed shot, not a line to the corner.
    mouseX: PITCH.x + PITCH.w,
    mouseY: PITCH.y + PITCH.h / 2,
    shootQueued: false,
    passQueued: false,
  };

  function keyName(event) {
    const k = event.key.toLowerCase();
    if (k === ' ') return 'space';
    return k;
  }

  window.addEventListener('keydown', (event) => {
    const k = keyName(event);
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
      event.preventDefault();
    }
    if (k === 'space' && !keys.has('space')) input.shootQueued = true;
    if (k === 'q' && !keys.has('q')) input.passQueued = true;
    keys.add(k);
  });
  window.addEventListener('keyup', (event) => keys.delete(keyName(event)));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.mouseY = ((event.clientY - rect.top) / rect.height) * canvas.height;
  });
  canvas.addEventListener('mousedown', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.mouseY = ((event.clientY - rect.top) / rect.height) * canvas.height;
    input.shootQueued = true;
  });

  input.moveX = function moveX() {
    let x = 0;
    if (keys.has('a') || keys.has('arrowleft')) x -= 1;
    if (keys.has('d') || keys.has('arrowright')) x += 1;
    return x;
  };
  input.moveY = function moveY() {
    let y = 0;
    if (keys.has('w') || keys.has('arrowup')) y -= 1;
    if (keys.has('s') || keys.has('arrowdown')) y += 1;
    return y;
  };
  input.sprinting = function sprinting() {
    return keys.has('shift');
  };
  input.consumeShoot = function consumeShoot() {
    const queued = input.shootQueued;
    input.shootQueued = false;
    return queued;
  };
  input.consumePass = function consumePass() {
    const queued = input.passQueued;
    input.passQueued = false;
    return queued;
  };

  return input;
}
