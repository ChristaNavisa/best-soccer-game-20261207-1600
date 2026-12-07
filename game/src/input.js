// Senja Cup — keyboard and mouse, the only two ways to play.
// One clear job: turn keys and clicks into move / pass / shoot intents.
// Q plays a through ball into space ahead of the furthest runner; holding
// W/S (or Up/Down) while shooting aims the shot toward a post.

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.passQueued = false;
    this.shootQueued = false;
    this.throughQueued = false;
    this.clickPoint = null;
    this.canvas = canvas;

    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      if (e.repeat) return;
      this.keys.add(e.key.toLowerCase());
      if (e.key === 'x' || e.key === 'X') this.passQueued = true;
      if (e.key === 'q' || e.key === 'Q') this.throughQueued = true;
      if (e.key === 'c' || e.key === 'C' || e.key === ' ') this.shootQueued = true;
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.key.toLowerCase());
    });
    canvas.addEventListener('mousedown', (e) => {
      const rect = canvas.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 1280;
      const y = ((e.clientY - rect.top) / rect.height) * 720;
      this.clickPoint = { x, y };
      this.passQueued = true;
    });
    window.addEventListener('blur', () => this.keys.clear());
  }

  get sprint() {
    return this.keys.has('shift');
  }

  // -1 aims toward the top post, +1 toward the bottom post, 0 is central.
  get aimY() {
    const up = this.keys.has('w') || this.keys.has('arrowup');
    const down = this.keys.has('s') || this.keys.has('arrowdown');
    if (up && !down) return -1;
    if (down && !up) return 1;
    return 0;
  }

  moveVector() {
    let x = 0;
    let y = 0;
    if (this.keys.has('a') || this.keys.has('arrowleft')) x -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) x += 1;
    if (this.keys.has('w') || this.keys.has('arrowup')) y -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) y += 1;
    if (x !== 0 && y !== 0) {
      x *= 0.7071;
      y *= 0.7071;
    }
    return { x, y };
  }

  consumePass() {
    const v = this.passQueued;
    this.passQueued = false;
    return v;
  }

  consumeShoot() {
    const v = this.shootQueued;
    this.shootQueued = false;
    return v;
  }

  consumeThroughBall() {
    const v = this.throughQueued;
    this.throughQueued = false;
    return v;
  }

  consumeClick() {
    const v = this.clickPoint;
    this.clickPoint = null;
    return v;
  }

  get enterPressed() {
    return this.keys.has('enter');
  }

  get restartPressed() {
    return this.keys.has('r');
  }
}
