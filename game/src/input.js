// Senja Cup — keyboard and mouse, nothing else.
// One job: turn raw events into one tidy input state the match reads.

export function createInput(canvas) {
  const input = {
    up: false,
    down: false,
    left: false,
    right: false,
    sprint: false,
    passPressed: false,
    throughPressed: false,
    shootPressed: false,
    kickoffPressed: false,
    restartPressed: false,
    click: null, // {x, y} in canvas pixels, consumed by the match
  };

  const downKeys = new Set();

  function press(code) {
    if (downKeys.has(code)) return false;
    downKeys.add(code);
    return true;
  }

  window.addEventListener('keydown', (event) => {
    const code = event.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      event.preventDefault();
    }
    if (code === 'KeyW' || code === 'ArrowUp') input.up = true;
    if (code === 'KeyS' || code === 'ArrowDown') input.down = true;
    if (code === 'KeyA' || code === 'ArrowLeft') input.left = true;
    if (code === 'KeyD' || code === 'ArrowRight') input.right = true;
    if (code === 'ShiftLeft' || code === 'ShiftRight') input.sprint = true;
    if (code === 'KeyX' && press(code)) input.passPressed = true;
    if (code === 'KeyQ' && press(code)) input.throughPressed = true;
    if ((code === 'KeyC' || code === 'Space') && press(code)) input.shootPressed = true;
    if (code === 'Enter' && press(code)) input.kickoffPressed = true;
    if (code === 'KeyR' && press(code)) input.restartPressed = true;
  });

  window.addEventListener('keyup', (event) => {
    const code = event.code;
    downKeys.delete(code);
    if (code === 'KeyW' || code === 'ArrowUp') input.up = false;
    if (code === 'KeyS' || code === 'ArrowDown') input.down = false;
    if (code === 'KeyA' || code === 'ArrowLeft') input.left = false;
    if (code === 'KeyD' || code === 'ArrowRight') input.right = false;
    if (code === 'ShiftLeft' || code === 'ShiftRight') input.sprint = false;
  });

  canvas.addEventListener('mousedown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    input.click = {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  });

  // The match clears these every frame after reading them.
  input.consumeActions = function consumeActions() {
    const actions = {
      pass: input.passPressed,
      through: input.throughPressed,
      shoot: input.shootPressed,
      kickoff: input.kickoffPressed,
      restart: input.restartPressed,
      click: input.click,
    };
    input.passPressed = false;
    input.throughPressed = false;
    input.shootPressed = false;
    input.kickoffPressed = false;
    input.restartPressed = false;
    input.click = null;
    return actions;
  };

  input.moveVector = function moveVector() {
    const x = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const y = (input.down ? 1 : 0) - (input.up ? 1 : 0);
    if (x === 0 && y === 0) return { x: 0, y: 0 };
    const len = Math.hypot(x, y);
    return { x: x / len, y: y / len };
  };

  return input;
}
