// Senja Cup r3 — keyboard and mouse input. One job: turn keys and clicks
// into the small set of intents the match reads each frame. Shot charging
// lives here: hold C or Space to charge power, release to shoot, and steer
// the aim with W/S or Up/Down while charging.

import { CANVAS_W, CANVAS_H } from './config.js';

export function createInput(canvas, match, onUiKey) {
  const keys = new Set();
  let passQueued = false;
  let throughQueued = false;
  let shotQueued = null; // {power, aimY} once a charged shot is released
  let charging = false;
  let chargePower = 0;
  let clickQueued = null;

  const KEYMAP = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
  };

  function canvasPoint(ev) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - r.left) / r.width) * CANVAS_W,
      y: ((ev.clientY - r.top) / r.height) * CANVAS_H,
    };
  }

  window.addEventListener('keydown', (ev) => {
    if (ev.repeat) return;
    keys.add(ev.code);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(ev.code)) {
      ev.preventDefault();
    }
    if (ev.code === 'KeyX') passQueued = true;
    if (ev.code === 'KeyQ') throughQueued = true;
    if (ev.code === 'KeyC' || ev.code === 'Space') {
      charging = true;
      chargePower = 0.3;
    }
    if (ev.code === 'Enter' || ev.code === 'KeyR' || ev.code === 'Digit1' || ev.code === 'Digit2' || ev.code === 'Digit3' || ev.code === 'ShiftLeft' || ev.code === 'ShiftRight') {
      if (onUiKey) onUiKey(ev.code);
    }
  });

  window.addEventListener('keyup', (ev) => {
    keys.delete(ev.code);
    if ((ev.code === 'KeyC' || ev.code === 'Space') && charging) {
      charging = false;
      const aimUp = keys.has('KeyW') || keys.has('ArrowUp');
      const aimDown = keys.has('KeyS') || keys.has('ArrowDown');
      const aimY = aimUp ? -1 : aimDown ? 1 : null;
      shotQueued = { power: chargePower, aimY };
      chargePower = 0;
    }
  });

  canvas.addEventListener('mousedown', (ev) => {
    clickQueued = canvasPoint(ev);
  });

  return {
    moveVector() {
      let x = 0;
      let y = 0;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
      return { x, y };
    },
    get sprint() {
      return keys.has('ShiftLeft') || keys.has('ShiftRight');
    },
    get chargingShot() {
      return charging ? chargePower : null;
    },
    tickCharge(dt) {
      if (charging) chargePower = Math.min(1.35, chargePower + 1.6 * dt);
    },
    consumePass() {
      const v = passQueued;
      passQueued = false;
      return v;
    },
    consumeThrough() {
      const v = throughQueued;
      throughQueued = false;
      return v;
    },
    consumeShoot() {
      const v = shotQueued;
      shotQueued = null;
      return v;
    },
    consumeClick() {
      const v = clickQueued;
      clickQueued = null;
      return v;
    },
  };
}
