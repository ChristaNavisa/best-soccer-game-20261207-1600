// Senja Cup r3 — the stadium: twilight sky, stands, crowd and pitch.
// One job: draw everything that never moves, plus the crowd wave that
// rolls across the stands after a goal.

import { PITCH, CANVAS_W, CANVAS_H } from './config.js';

// A fixed crowd: each dot keeps its seat, colour and phase so the stands
// look alive without any per-frame randomness.
const CROWD = [];
(function seedCrowd() {
  let s = 20261207;
  const rnd = () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
  const palette = ['#f8fafc', '#fbbf24', '#38bdf8', '#f472b6', '#a3e635', '#f87171', '#e2e8f0'];
  for (let row = 0; row < 4; row++) {
    for (let i = 0; i < 150; i++) {
      CROWD.push({
        x: 30 + rnd() * (CANVAS_W - 60),
        y: 18 + row * 17 + rnd() * 8,
        c: palette[Math.floor(rnd() * palette.length)],
        ph: rnd() * Math.PI * 2,
      });
    }
  }
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 110; i++) {
      CROWD.push({
        x: 30 + rnd() * (CANVAS_W - 60),
        y: CANVAS_H - 34 + row * 15 + rnd() * 7,
        c: palette[Math.floor(rnd() * palette.length)],
        ph: rnd() * Math.PI * 2,
      });
    }
  }
})();

export function drawSky(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  g.addColorStop(0, '#1e1b4b');
  g.addColorStop(0.45, '#7c2d12');
  g.addColorStop(0.75, '#f59e0b');
  g.addColorStop(1, '#451a03');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  // Low sun sinking behind the stands.
  const sun = ctx.createRadialGradient(980, 78, 4, 980, 78, 90);
  sun.addColorStop(0, 'rgba(254, 243, 199, 0.95)');
  sun.addColorStop(0.4, 'rgba(251, 191, 36, 0.55)');
  sun.addColorStop(1, 'rgba(251, 191, 36, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(860, 0, 260, 190);
  // A few early stars.
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  for (let i = 0; i < 24; i++) {
    const x = (i * 197.3) % CANVAS_W;
    const y = (i * 89.7) % 90;
    const tw = 0.4 + 0.3 * Math.sin(t * 1.4 + i);
    ctx.globalAlpha = tw;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;
}

export function drawStands(ctx) {
  ctx.fillStyle = '#312e81';
  ctx.fillRect(0, 0, CANVAS_W, 92);
  ctx.fillRect(0, CANVAS_H - 46, CANVAS_W, 46);
  ctx.fillStyle = '#1e1b4b';
  ctx.fillRect(0, 88, CANVAS_W, 6);
  ctx.fillRect(0, CANVAS_H - 50, CANVAS_W, 6);
  // Floodlight masts.
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 4;
  [[90, 0], [1190, 0]].forEach(([x]) => {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 46);
    ctx.stroke();
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(x - 22, 40, 44, 12);
  });
}

export function drawCrowd(ctx, t, wave) {
  // wave: 0..1 progress of the goal wave rolling left to right.
  for (const dot of CROWD) {
    let lift = 0;
    if (wave > 0) {
      const front = wave * (CANVAS_W + 200) - 100;
      const d = Math.abs(dot.x - front);
      if (d < 130) lift = (1 - d / 130) * 7;
    }
    const bob = Math.sin(t * 2 + dot.ph) * 0.8;
    ctx.fillStyle = dot.c;
    ctx.fillRect(dot.x, dot.y - lift + bob, 4, 4);
  }
}

export function drawPitch(ctx) {
  const { x, y, w, h } = PITCH;
  const cy = y + h / 2;
  // Grass stripes.
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 ? '#15803d' : '#16a34a';
    ctx.fillRect(x + (i * w) / 10, y, w / 10 + 1, h);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w / 2, y + h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + w / 2, cy, PITCH.centerR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(x + w / 2, cy, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes and arcs, both ends.
  for (const side of [0, 1]) {
    const bx = side === 0 ? x : x + w - PITCH.boxW;
    ctx.strokeRect(bx, cy - PITCH.boxH / 2, PITCH.boxW, PITCH.boxH);
    ctx.strokeRect(side === 0 ? x : x + w - 64, cy - 130, 64, 260);
    ctx.beginPath();
    ctx.arc(side === 0 ? x + PITCH.boxW : x + w - PITCH.boxW, cy, PITCH.arcR, side === 0 ? -0.93 : Math.PI - 0.93, side === 0 ? 0.93 : Math.PI + 0.93);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(side === 0 ? x + 96 : x + w - 96, cy, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Corner arcs.
  for (const [cx2, cy2, a0] of [
    [x, y, 0], [x + w, y, Math.PI / 2], [x, y + h, -Math.PI / 2], [x + w, y + h, Math.PI],
  ]) {
    ctx.beginPath();
    ctx.arc(cx2, cy2, 14, a0, a0 + Math.PI / 2);
    ctx.stroke();
  }
}

export function drawGoals(ctx) {
  const { x, y, w, h } = PITCH;
  const cy = y + h / 2;
  const gh = PITCH.goalHalf;
  for (const side of [0, 1]) {
    const gx = side === 0 ? x : x + w;
    const dir = side === 0 ? -1 : 1;
    // Net.
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(Math.min(gx, gx + dir * PITCH.goalDepth), cy - gh, PITCH.goalDepth, gh * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(gx + dir * (i * PITCH.goalDepth) / 4, cy - gh);
      ctx.lineTo(gx + dir * (i * PITCH.goalDepth) / 4, cy + gh);
      ctx.stroke();
    }
    for (let i = 1; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(gx, cy - gh + (i * gh * 2) / 5);
      ctx.lineTo(gx + dir * PITCH.goalDepth, cy - gh + (i * gh * 2) / 5);
      ctx.stroke();
    }
    // Posts and bar.
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(gx, cy - gh);
    ctx.lineTo(gx + dir * PITCH.goalDepth, cy - gh);
    ctx.lineTo(gx + dir * PITCH.goalDepth, cy + gh);
    ctx.lineTo(gx, cy + gh);
    ctx.stroke();
  }
}

export function drawArena(ctx, t, wave) {
  drawSky(ctx, t);
  drawStands(ctx);
  drawCrowd(ctx, t, wave);
  drawPitch(ctx);
  drawGoals(ctx);
}
