// Senja Cup — the stadium: grass stripes, pitch markings, goals and the crowd.
// One clear job: draw everything that never moves, plus the crowd that reacts.
// When a goal goes in, a wave rolls across the stands from the end that scored.

import { PITCH, VIEW_W, VIEW_H, GOAL_DEPTH, GOAL_MOUTH, clamp } from './config.js';

const STAND_TOP = 96;
const STAND_BOTTOM = 668;
const STAND_SIDE = 66;

// Crowd dots are fixed at build time so the stands look the same every frame.
function buildCrowd() {
  const dots = [];
  let seed = 20261207;
  const rnd = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
  const palette = ['#ffd166', '#ef476f', '#06d6a0', '#f8f9fa', '#ff9f1c', '#8ecae6', '#e07a5f'];
  // Top and bottom stands.
  for (let x = 60; x < VIEW_W - 60; x += 13) {
    for (let y = 34; y < STAND_TOP - 8; y += 12) {
      dots.push({ x: x + rnd() * 6, y: y + rnd() * 5, c: palette[Math.floor(rnd() * palette.length)], p: rnd() * 6.28 });
    }
    for (let y = STAND_BOTTOM + 10; y < VIEW_H - 26; y += 12) {
      dots.push({ x: x + rnd() * 6, y: y + rnd() * 5, c: palette[Math.floor(rnd() * palette.length)], p: rnd() * 6.28 });
    }
  }
  // Left and right stands.
  for (let y = STAND_TOP + 10; y < STAND_BOTTOM - 8; y += 12) {
    for (let x = 18; x < STAND_SIDE - 6; x += 12) {
      dots.push({ x: x + rnd() * 5, y: y + rnd() * 5, c: palette[Math.floor(rnd() * palette.length)], p: rnd() * 6.28 });
    }
    for (let x = VIEW_W - STAND_SIDE + 8; x < VIEW_W - 16; x += 12) {
      dots.push({ x: x + rnd() * 5, y: y + rnd() * 5, c: palette[Math.floor(rnd() * palette.length)], p: rnd() * 6.28 });
    }
  }
  return dots;
}

const CROWD = buildCrowd();

export function drawStands(ctx, time, excitement, wave) {
  // Stadium bowl.
  ctx.fillStyle = '#0d2b18';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#123a22';
  ctx.fillRect(48, 22, VIEW_W - 96, STAND_TOP - 30);
  ctx.fillRect(48, STAND_BOTTOM + 2, VIEW_W - 96, VIEW_H - STAND_BOTTOM - 24);
  ctx.fillRect(8, STAND_TOP, STAND_SIDE - 14, STAND_BOTTOM - STAND_TOP);
  ctx.fillRect(VIEW_W - STAND_SIDE + 6, STAND_TOP, STAND_SIDE - 14, STAND_BOTTOM - STAND_TOP);

  // Floodlight glow at the corners.
  const glow = ctx.createRadialGradient(90, 60, 4, 90, 60, 130);
  glow.addColorStop(0, 'rgba(255,244,200,0.28)');
  glow.addColorStop(1, 'rgba(255,244,200,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 220, 180);
  const glow2 = ctx.createRadialGradient(VIEW_W - 90, 60, 4, VIEW_W - 90, 60, 130);
  glow2.addColorStop(0, 'rgba(255,244,200,0.28)');
  glow2.addColorStop(1, 'rgba(255,244,200,0)');
  ctx.fillStyle = glow2;
  ctx.fillRect(VIEW_W - 220, 0, 220, 180);

  // Crowd dots; excitement makes them jump, and a goal sends a wave
  // rolling across the stands from the end that scored.
  for (const d of CROWD) {
    let jump = 0;
    if (excitement > 0.05) jump = Math.abs(Math.sin(time * 9 + d.p)) * excitement * 7;
    if (wave && wave.strength > 0) {
      const front = wave.originX + wave.dir * (time - wave.startedAt) * 520;
      const gap = Math.abs(d.x - front);
      if (gap < 110) jump += Math.cos((gap / 110) * 1.5708) * 16 * wave.strength;
    }
    ctx.fillStyle = d.c;
    ctx.beginPath();
    ctx.arc(d.x, d.y - jump, 3.1, 0, 6.2832);
    ctx.fill();
  }
}

export function drawPitch(ctx) {
  const { x, y, w, h } = PITCH;
  // Mown stripes.
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2f9e4f' : '#2a8f47';
    ctx.fillRect(x + (w / 10) * i, y, w / 10 + 1, h);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 2.5;
  // Boundary.
  ctx.strokeRect(x, y, w, h);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w / 2, y + h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2, 62, 0, 6.2832);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2, 4, 0, 6.2832);
  ctx.fill();
  // Penalty areas and six-yard boxes, both ends.
  for (const side of [0, 1]) {
    const gx = side === 0 ? x : x + w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(side === 0 ? x : x + w - 150, y + 78, 150, h - 156);
    ctx.strokeRect(side === 0 ? x : x + w - 62, y + 150, 62, h - 300);
    // Penalty spot.
    ctx.beginPath();
    ctx.arc(gx + dir * 104, y + h / 2, 3.5, 0, 6.2832);
    ctx.fill();
    // Corner arcs.
    for (const cy of [y, y + h]) {
      ctx.beginPath();
      ctx.arc(gx, cy, 14, 0, 6.2832);
      ctx.stroke();
    }
  }
}

export function drawGoals(ctx) {
  const { x, y, w, h } = PITCH;
  const cy = y + h / 2;
  const top = cy - GOAL_MOUTH / 2;
  const bottom = cy + GOAL_MOUTH / 2;
  for (const side of [0, 1]) {
    const outer = side === 0 ? x - GOAL_DEPTH : x + w;
    const inner = side === 0 ? x : x + w;
    // Net.
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(Math.min(outer, inner), top, GOAL_DEPTH, GOAL_MOUTH);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1;
    for (let gy = top; gy <= bottom; gy += 10) {
      ctx.beginPath();
      ctx.moveTo(Math.min(outer, inner), gy);
      ctx.lineTo(Math.max(outer, inner), gy);
      ctx.stroke();
    }
    for (let gx = Math.min(outer, inner); gx <= Math.max(outer, inner); gx += 10) {
      ctx.beginPath();
      ctx.moveTo(gx, top);
      ctx.lineTo(gx, bottom);
      ctx.stroke();
    }
    // Posts and crossbar.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(inner, top);
    ctx.lineTo(outer, top);
    ctx.lineTo(outer, bottom);
    ctx.lineTo(inner, bottom);
    ctx.stroke();
  }
}

export function clampToPitch(px, py, margin) {
  return {
    x: clamp(px, PITCH.x - GOAL_DEPTH + margin, PITCH.x + PITCH.w + GOAL_DEPTH - margin),
    y: clamp(py, PITCH.y + margin, PITCH.y + PITCH.h - margin),
  };
}
