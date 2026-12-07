// Senja Cup: the pitch and everything drawn on it.
// One job: pitch geometry — lines, zones, goals — and point tests against them.

import {
  PITCH_MARGIN_X,
  PITCH_TOP,
  PITCH_WIDTH,
  PITCH_HEIGHT,
  GOAL_MOUTH_HEIGHT,
  GOAL_DEPTH,
} from './config.js';

export const PITCH = {
  x: PITCH_MARGIN_X,
  y: PITCH_TOP,
  w: PITCH_WIDTH,
  h: PITCH_HEIGHT,
  get left() { return this.x; },
  get right() { return this.x + this.w; },
  get top() { return this.y; },
  get bottom() { return this.y + this.h; },
  get centerX() { return this.x + this.w / 2; },
  get centerY() { return this.y + this.h / 2; },
  get goalTop() { return this.centerY - GOAL_MOUTH_HEIGHT / 2; },
  get goalBottom() { return this.centerY + GOAL_MOUTH_HEIGHT / 2; },
};

export function clampToPitch(x, y, margin = 0) {
  return {
    x: Math.max(PITCH.left + margin, Math.min(PITCH.right - margin, x)),
    y: Math.max(PITCH.top + margin, Math.min(PITCH.bottom - margin, y)),
  };
}

export function insidePitch(x, y) {
  return x >= PITCH.left && x <= PITCH.right && y >= PITCH.top && y <= PITCH.bottom;
}

// The mouth of the goal a team defends: 'left' defends x = PITCH.left.
export function goalMouth(side) {
  const x = side === 'left' ? PITCH.left - GOAL_DEPTH : PITCH.right;
  return { x, top: PITCH.goalTop, bottom: PITCH.goalBottom, depth: GOAL_DEPTH };
}

export function goalTarget(side, heightFraction) {
  const mouth = goalMouth(side);
  const y = mouth.top + (mouth.bottom - mouth.top) * heightFraction;
  return { x: side === 'left' ? PITCH.left - 4 : PITCH.right + 4, y };
}

// How far a point is from a goal line, used to place the keeper.
export function distanceToGoalLine(x, side) {
  return side === 'left' ? x - PITCH.left : PITCH.right - x;
}

export function angleTo(from, to) {
  return Math.atan2(to.y - from.y, to.x - from.x);
}

export function distance(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
}
