// Senja Cup — the ball: rolling, lofted shots, possession and the net.
// One clear job: where the ball is, how high it flies, and who has it.

import { PITCH, GOAL_MOUTH, GOAL_DEPTH, CROSSBAR_Z, TUNING, clamp, dist } from './config.js';

export class Ball {
  constructor() {
    this.x = PITCH.x + PITCH.w / 2;
    this.y = PITCH.y + PITCH.h / 2;
    this.vx = 0;
    this.vy = 0;
    this.z = 0; // height above the grass, in pixels
    this.vz = 0;
    this.owner = null;
    this.lastTouch = null;
    this.trail = []; // recent positions, for the shot/pass trail
    this.claimAfter = 0; // a kicked ball cannot be claimed before this time
  }

  resetCentre() {
    this.x = PITCH.x + PITCH.w / 2;
    this.y = PITCH.y + PITCH.h / 2;
    this.vx = 0;
    this.vy = 0;
    this.z = 0;
    this.vz = 0;
    this.owner = null;
    this.trail.length = 0;
    this.claimAfter = 0;
  }

  // Loft the ball toward a target: ground passes stay flat, shots rise.
  // `now` starts a short no-claim window so a presser standing on the kicker
  // cannot snuff the kick on the next frame.
  kickTo(tx, ty, speed, loft, now) {
    const dx = tx - this.x;
    const dy = ty - this.y;
    const d = Math.hypot(dx, dy) || 1;
    this.vx = (dx / d) * speed;
    this.vy = (dy / d) * speed;
    this.vz = loft;
    this.owner = null;
    this.claimAfter = (now || 0) + 0.12;
  }

  speed() {
    return Math.hypot(this.vx, this.vy);
  }

  step(dt, players, now) {
    if (this.owner) {
      // Dribbled: ride just ahead of the carrier's feet.
      const o = this.owner;
      this.x = o.x + o.faceX * 16;
      this.y = o.y + o.faceY * 16;
      this.z = 0;
      this.vx = o.vx;
      this.vy = o.vy;
      this.trail.push({ x: this.x, y: this.y });
      if (this.trail.length > 14) this.trail.shift();
      return;
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;
    // Air time: rise, fall, and land with a small bounce.
    if (this.z > 0 || this.vz > 0) {
      this.z += this.vz * dt;
      this.vz -= TUNING.gravity * dt;
      if (this.z <= 0) {
        this.z = 0;
        this.vz = Math.abs(this.vz) > 90 ? -this.vz * 0.35 : 0;
      }
    }
    const drag = this.z > 0 ? TUNING.ballAirDrag : TUNING.ballFriction;
    const keep = Math.max(0, 1 - drag * dt);
    this.vx *= keep;
    this.vy *= keep;
    if (Math.hypot(this.vx, this.vy) < 6) {
      this.vx = 0;
      this.vy = 0;
    }
    this.trail.push({ x: this.x, y: this.y });
    if (this.trail.length > 14) this.trail.shift();

    // A loose ball is claimed by the first player close enough, low enough.
    // A keeper gets a longer reach against a flying shot.
    if (this.z < 26 && now >= this.claimAfter) {
      let best = null;
      let bestD = Infinity;
      for (const p of players) {
        const reach = p.role === 'GK' ? 24 : TUNING.controlRadius;
        const d = dist(this.x, this.y, p.x, p.y);
        if (d < reach && d < bestD) {
          bestD = d;
          best = p;
        }
      }
      if (best) {
        this.owner = best;
        this.lastTouch = best;
        this.vx = 0;
        this.vy = 0;
        this.z = 0;
        this.vz = 0;
      }
    }
  }

  // Which goal line the ball just crossed, if any: 'left' | 'right' | null.
  crossedLine() {
    if (this.x < PITCH.x - GOAL_DEPTH) return 'left';
    if (this.x > PITCH.x + PITCH.w + GOAL_DEPTH) return 'right';
    return null;
  }

  inMouth() {
    const cy = PITCH.y + PITCH.h / 2;
    return Math.abs(this.y - cy) < GOAL_MOUTH / 2 && this.z < CROSSBAR_Z;
  }

  isOut() {
    return this.y < PITCH.y - 6 || this.y > PITCH.y + PITCH.h + 6;
  }
}
