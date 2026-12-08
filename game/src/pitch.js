// Senja Cup — the stadium: stands, crowd, floodlights, pitch and goals.
// One job: draw everything that never moves. The crowd is seeded, so the
// stands look identical in every screenshot run.

import { CROWD_COLORS, PITCH, VIEW, mulberry32 } from './config.js';

const crowd = buildCrowd(20261207);

function buildCrowd(seed) {
  const rng = mulberry32(seed);
  const dots = [];
  // Four stands: top, bottom, left, right. The pitch frame stays clear.
  const bands = [
    { x0: 8, y0: 6, x1: VIEW.width - 8, y1: PITCH.y - 14 }, // top
    { x0: 8, y0: PITCH.y + PITCH.height + 14, x1: VIEW.width - 8, y1: VIEW.height - 8 }, // bottom
    { x0: 8, y0: PITCH.y - 8, x1: PITCH.x - 16, y1: PITCH.y + PITCH.height + 8 }, // left
    { x0: PITCH.x + PITCH.width + 16, y0: PITCH.y - 8, x1: VIEW.width - 8, y1: PITCH.y + PITCH.height + 8 }, // right
  ];
  for (const band of bands) {
    const area = (band.x1 - band.x0) * (band.y1 - band.y0);
    const count = Math.floor(area / 260);
    for (let i = 0; i < count; i++) {
      dots.push({
        x: band.x0 + rng() * (band.x1 - band.x0),
        y: band.y0 + rng() * (band.y1 - band.y0),
        r: 2 + rng() * 2.4,
        color: CROWD_COLORS[Math.floor(rng() * CROWD_COLORS.length)],
        phase: rng() * Math.PI * 2,
      });
    }
  }
  return dots;
}

export function drawStadium(ctx, wave) {
  // Night sky behind the stands.
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, '#0a1f14');
  sky.addColorStop(1, '#06130c');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Floodlight glow in the top corners.
  for (const gx of [70, VIEW.width - 70]) {
    const glow = ctx.createRadialGradient(gx, 26, 8, gx, 26, 260);
    glow.addColorStop(0, 'rgba(255, 244, 200, 0.34)');
    glow.addColorStop(1, 'rgba(255, 244, 200, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(gx - 260, 0, 520, 260);
  }

  // The crowd. A goal sends a wave rolling across the stands.
  for (const dot of crowd) {
    let y = dot.y;
    if (wave > 0) {
      const lift = Math.sin(dot.x * 0.03 - wave * 9 + dot.phase) * 7 * wave;
      y += lift;
    }
    ctx.fillStyle = dot.color;
    ctx.beginPath();
    ctx.arc(dot.x, y, dot.r, 0, Math.PI * 2);
    ctx.fill();
  }

  drawPitch(ctx);
}

function drawPitch(ctx) {
  const p = PITCH;
  // Mowing stripes.
  const stripeW = p.width / 12;
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2f9e4f' : '#2a8f47';
    ctx.fillRect(p.x + i * stripeW, p.y, stripeW + 1, p.height);
  }

  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;

  // Boundary.
  ctx.strokeRect(p.x, p.y, p.width, p.height);
  // Halfway line and centre circle.
  const cx = p.x + p.width / 2;
  const cy = p.y + p.height / 2;
  ctx.beginPath();
  ctx.moveTo(cx, p.y);
  ctx.lineTo(cx, p.y + p.height);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 4, 0, Math.PI * 2);
  ctx.fill();

  // Boxes, spots and corner arcs on both ends.
  for (const side of [0, 1]) {
    const left = side === 0;
    const gx = left ? p.x : p.x + p.width;
    const dir = left ? 1 : -1;
    // Penalty box.
    ctx.strokeRect(
      left ? p.x : p.x + p.width - p.boxWidth,
      cy - p.boxHeight / 2, p.boxWidth, p.boxHeight,
    );
    // Six-yard box.
    ctx.strokeRect(
      left ? p.x : p.x + p.width - p.sixYardWidth,
      cy - p.sixYardHeight / 2, p.sixYardWidth, p.sixYardHeight,
    );
    // Penalty spot.
    ctx.beginPath();
    ctx.arc(gx + dir * p.spotDistance, cy, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Corner arcs: only the quarter inside the pitch, one per corner.
  const corners = [
    [p.x, p.y, 0, Math.PI / 2],
    [p.x + p.width, p.y, Math.PI / 2, Math.PI],
    [p.x, p.y + p.height, -Math.PI / 2, 0],
    [p.x + p.width, p.y + p.height, Math.PI, (Math.PI * 3) / 2],
  ];
  for (const [ax, ay, from, to] of corners) {
    ctx.beginPath();
    ctx.arc(ax, ay, 14, from, to);
    ctx.stroke();
  }

  drawGoal(ctx, 0);
  drawGoal(ctx, 1);
}

// A goal with a real net: posts, crossbar and mesh hanging outside the line,
// on BOTH ends, so the cover reads as a complete game at a glance.
function drawGoal(ctx, side) {
  const p = PITCH;
  const cy = p.y + p.height / 2;
  const top = cy - p.goalMouth / 2;
  const bottom = cy + p.goalMouth / 2;
  const left = side === 0;
  const lineX = left ? p.x : p.x + p.width;
  const netX0 = left ? lineX - p.goalDepth : lineX;
  const netX1 = left ? lineX : lineX + p.goalDepth;

  // Net mesh.
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(netX0, top, p.goalDepth, p.goalMouth);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1;
  for (let y = top; y <= bottom; y += 12) {
    ctx.beginPath();
    ctx.moveTo(netX0, y);
    ctx.lineTo(netX1, y);
    ctx.stroke();
  }
  for (let x = netX0; x <= netX1; x += 9) {
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x, bottom);
    ctx.stroke();
  }

  // Posts and crossbar, bright white so they read at small size.
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(lineX, top);
  ctx.lineTo(netX0 + (left ? 0 : p.goalDepth), top);
  ctx.lineTo(netX0 + (left ? 0 : p.goalDepth), bottom);
  ctx.lineTo(lineX, bottom);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(lineX, top);
  ctx.lineTo(lineX, bottom);
  ctx.stroke();
}

export function goalMouth(side) {
  const p = PITCH;
  const cy = p.y + p.height / 2;
  return {
    x: side === 0 ? p.x : p.x + p.width,
    top: cy - p.goalMouth / 2,
    bottom: cy + p.goalMouth / 2,
    cy,
  };
}

export function pitchPoint(fx, fy) {
  return {
    x: PITCH.x + fx * PITCH.width,
    y: PITCH.y + fy * PITCH.height,
  };
}
