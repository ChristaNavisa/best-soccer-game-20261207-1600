// Senja Cup: everything the eye sees — twilight stands, pitch, players, ball, HUD.
// One job: drawing one frame from the match state. No rules live here.

import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  HUD_HEIGHT,
  HOME_COLOR,
  AWAY_COLOR,
  MATCH_TITLE,
  MATCH_SUBTITLE,
} from './config.js';
import { PITCH } from './pitch.js';
import { makeRandom } from './random.js';
import { displayClock, scoreLine } from './match.js';

const crowdRandom = makeRandom(7);
const CROWD_COLORS = ['#ffd9a0', '#f2e6c9', '#c9d6ff', '#ffb08a', '#e8e8e8', '#9fd8cb'];
const crowdDots = [];
for (let i = 0; i < 520; i += 1) {
  const band = crowdRandom.next();
  let x;
  let y;
  if (band < 0.3) {
    x = crowdRandom.range(4, 1276);
    y = crowdRandom.range(74, 86);
  } else if (band < 0.6) {
    x = crowdRandom.range(4, 1276);
    y = crowdRandom.range(782, 796);
  } else if (band < 0.8) {
    x = crowdRandom.range(4, 34);
    y = crowdRandom.range(96, 772);
  } else {
    x = crowdRandom.range(1246, 1276);
    y = crowdRandom.range(96, 772);
  }
  crowdDots.push({ x, y, color: crowdRandom.pick(CROWD_COLORS), phase: crowdRandom.range(0, 6.28) });
}

const confettiRandom = makeRandom(11);
const confetti = [];
for (let i = 0; i < 46; i += 1) {
  confetti.push({
    x: confettiRandom.range(0, CANVAS_WIDTH),
    speed: confettiRandom.range(90, 240),
    offset: confettiRandom.range(0, 800),
    color: confettiRandom.pick(['#f2a007', '#19b8a6', '#ffffff', '#ff6b4a']),
    size: confettiRandom.range(4, 8),
  });
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx) {
  const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  sky.addColorStop(0, '#241640');
  sky.addColorStop(0.12, '#4a2140');
  sky.addColorStop(0.2, '#7a2d1e');
  sky.addColorStop(0.35, '#141a12');
  sky.addColorStop(1, '#0d120c');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
}

function drawLampGlow(ctx) {
  const corners = [
    [PITCH.left, PITCH.top],
    [PITCH.right, PITCH.top],
    [PITCH.left, PITCH.bottom],
    [PITCH.right, PITCH.bottom],
  ];
  for (const [cx, cy] of corners) {
    const glow = ctx.createRadialGradient(cx, cy, 10, cx, cy, 260);
    glow.addColorStop(0, 'rgba(255, 196, 110, 0.20)');
    glow.addColorStop(1, 'rgba(255, 196, 110, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(cx - 260, cy - 260, 520, 520);
  }
}

function drawCrowd(ctx, crowd, time) {
  for (const dot of crowdDots) {
    const jump = crowd > 0.4 ? Math.abs(Math.sin(time * 9 + dot.phase)) * 4 * crowd : 0;
    ctx.fillStyle = dot.color;
    ctx.globalAlpha = 0.85;
    ctx.fillRect(dot.x, dot.y - jump, 3, 3);
  }
  ctx.globalAlpha = 1;
}

function drawPitch(ctx) {
  // Mowing stripes.
  const stripes = 10;
  for (let i = 0; i < stripes; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? '#2f8f4e' : '#2a8347';
    ctx.fillRect(PITCH.left + (PITCH.w / stripes) * i, PITCH.top, PITCH.w / stripes + 1, PITCH.h);
  }
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.left, PITCH.top, PITCH.w, PITCH.h);
  // Halfway line and center circle.
  ctx.beginPath();
  ctx.moveTo(PITCH.centerX, PITCH.top);
  ctx.lineTo(PITCH.centerX, PITCH.bottom);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.centerX, PITCH.centerY, 82, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(PITCH.centerX, PITCH.centerY, 4, 0, Math.PI * 2);
  ctx.fill();
  // Boxes, spots and arcs on both ends.
  for (const side of ['left', 'right']) {
    const dir = side === 'left' ? 1 : -1;
    const edge = side === 'left' ? PITCH.left : PITCH.right;
    ctx.strokeRect(
      side === 'left' ? edge : edge - 150,
      PITCH.centerY - 150,
      150,
      300,
    );
    ctx.strokeRect(
      side === 'left' ? edge : edge - 64,
      PITCH.centerY - 92,
      64,
      184,
    );
    const spotX = edge + dir * 108;
    ctx.beginPath();
    ctx.arc(spotX, PITCH.centerY, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(spotX, PITCH.centerY, 72, side === 'left' ? -0.9 : Math.PI - 0.9, side === 'left' ? 0.9 : Math.PI + 0.9);
    ctx.stroke();
    // Corner arcs: a quarter circle inside the pitch at each corner.
    const cornerAngles =
      side === 'left'
        ? [[PITCH.top, 0, Math.PI / 2], [PITCH.bottom, -Math.PI / 2, 0]]
        : [[PITCH.top, Math.PI / 2, Math.PI], [PITCH.bottom, Math.PI, (3 * Math.PI) / 2]];
    for (const [cy, start, end] of cornerAngles) {
      ctx.beginPath();
      ctx.arc(edge, cy, 14, start, end);
      ctx.stroke();
    }
  }
}

function drawGoals(ctx) {
  for (const side of ['left', 'right']) {
    const edge = side === 'left' ? PITCH.left : PITCH.right;
    const netX = side === 'left' ? edge - 26 : edge;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.fillRect(netX, PITCH.goalTop, 26, PITCH.goalBottom - PITCH.goalTop);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeRect(netX, PITCH.goalTop, 26, PITCH.goalBottom - PITCH.goalTop);
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    for (let y = PITCH.goalTop + 14; y < PITCH.goalBottom; y += 14) {
      ctx.beginPath();
      ctx.moveTo(netX, y);
      ctx.lineTo(netX + 26, y);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(edge, PITCH.goalTop, 5, 0, Math.PI * 2);
    ctx.arc(edge, PITCH.goalBottom, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlayer(ctx, player, team, controlled, time) {
  const isControlled = controlled && player.id === controlled.id;
  ctx.beginPath();
  ctx.arc(player.x, player.y, 15, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(player.x, player.y - 2, 13, 0, Math.PI * 2);
  ctx.fillStyle = team.color;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = team.dark;
  ctx.stroke();
  if (isControlled) {
    ctx.beginPath();
    ctx.arc(player.x, player.y - 2, 18, 0, Math.PI * 2);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    // Stamina bar under the controlled player.
    const w = 34;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.fillRect(player.x - w / 2, player.y + 16, w, 5);
    ctx.fillStyle = player.stamina > 25 ? '#7be382' : '#ff5d4d';
    ctx.fillRect(player.x - w / 2, player.y + 16, (w * player.stamina) / 100, 5);
  }
  // Facing tick.
  ctx.beginPath();
  ctx.moveTo(player.x + Math.cos(player.face) * 8, player.y - 2 + Math.sin(player.face) * 8);
  ctx.lineTo(player.x + Math.cos(player.face) * 15, player.y - 2 + Math.sin(player.face) * 15);
  ctx.lineWidth = 3;
  ctx.strokeStyle = team.kitText;
  ctx.stroke();
  // Shirt number.
  ctx.fillStyle = team.kitText;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.number), player.x, player.y - 2);
  if (player.role === 'keeper') {
    ctx.fillStyle = 'rgba(12, 8, 26, 0.75)';
    roundRect(ctx, player.x - 10, player.y - 31, 20, 12, 4);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 9px system-ui, sans-serif';
    ctx.fillText('GK', player.x, player.y - 25);
  }
  void time;
}

function drawBall(ctx, ball) {
  // Ground shadow, then the ball lifted by its height.
  const shadowScale = Math.max(0.45, 1 - ball.z / 160);
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 4, 9 * shadowScale, 3.5 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.fill();
  // Motion streak when the ball travels fast.
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 240 && !ball.owner) {
    ctx.beginPath();
    ctx.moveTo(ball.x, ball.y - ball.z);
    ctx.lineTo(ball.x - (ball.vx / speed) * 24, ball.y - ball.z - (ball.vy / speed) * 24);
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.stroke();
  }
  const by = ball.y - ball.z;
  ctx.beginPath();
  ctx.arc(ball.x, by, 7, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#222222';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(ball.x - 1, by - 1, 2.2, 0, Math.PI * 2);
  ctx.fillStyle = '#222222';
  ctx.fill();
}

function drawHud(ctx, match) {
  ctx.fillStyle = 'rgba(12, 8, 26, 0.88)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, HUD_HEIGHT);
  ctx.fillStyle = '#f2a007';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(MATCH_TITLE, 24, 24);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(MATCH_SUBTITLE, 24, 52);
  // Scoreboard pill.
  const pillW = 300;
  const pillX = (CANVAS_WIDTH - pillW) / 2;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, pillX, 8, pillW, 56, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(scoreLine(match), CANVAS_WIDTH / 2, 28);
  ctx.fillStyle = '#ffc95e';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText(displayClock(match), CANVAS_WIDTH / 2, 52);
  // Team names beside the pill.
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillStyle = HOME_COLOR;
  ctx.fillText(match.home.name, pillX - 14, 30);
  ctx.textAlign = 'left';
  ctx.fillStyle = AWAY_COLOR;
  ctx.fillText(match.away.name, pillX + pillW + 14, 30);
  // Stamina of the controlled player, right side.
  const controlled = match.controlled;
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(`#${controlled.number} STAMINA ${Math.round(controlled.stamina)}`, CANVAS_WIDTH - 24, 24);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.fillRect(CANVAS_WIDTH - 164, 36, 140, 8);
  ctx.fillStyle = controlled.stamina > 25 ? '#7be382' : '#ff5d4d';
  ctx.fillRect(CANVAS_WIDTH - 164, 36, (140 * controlled.stamina) / 100, 8);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('SPRINT: hold SHIFT', CANVAS_WIDTH - 24, 58);
}

function drawHint(ctx, match, muted) {
  ctx.fillStyle = 'rgba(12, 8, 26, 0.7)';
  ctx.fillRect(0, CANVAS_HEIGHT - 22, CANVAS_WIDTH, 22);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const phase = match.phase === 'fulltime' ? 'Press R to play again' : 'WASD / arrows move · SPACE pass · K shoot · SHIFT sprint · CLICK a teammate to pass';
  ctx.fillText(`${phase}   ·   M ${muted ? 'unmute' : 'mute'} sound`, CANVAS_WIDTH / 2, CANVAS_HEIGHT - 11);
}

function drawBanner(ctx, match, time) {
  if (!match.banner || match.bannerTime <= 0) return;
  const isGoal = match.phase === 'goal';
  if (isGoal) {
    for (const piece of confetti) {
      const y = (piece.offset + time * piece.speed) % 820;
      ctx.fillStyle = piece.color;
      ctx.fillRect(piece.x, y - 20, piece.size, piece.size);
    }
  }
  ctx.font = 'bold 44px system-ui, sans-serif';
  const text = match.banner;
  const width = ctx.measureText(text).width;
  const x = (CANVAS_WIDTH - width) / 2 - 28;
  ctx.fillStyle = 'rgba(12, 8, 26, 0.88)';
  ctx.strokeStyle = isGoal ? '#f2a007' : 'rgba(255, 255, 255, 0.4)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, 330, width + 56, 76, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = isGoal ? '#ffc95e' : '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, CANVAS_WIDTH / 2, 368);
}

export function drawScene(ctx, match, time, muted) {
  drawSky(ctx);
  drawPitch(ctx);
  drawLampGlow(ctx);
  drawGoals(ctx);
  drawCrowd(ctx, match.crowd, time);
  for (const p of match.home.players) drawPlayer(ctx, p, match.home, match.controlled, time);
  for (const p of match.away.players) drawPlayer(ctx, p, match.away, match.controlled, time);
  drawBall(ctx, match.ball);
  drawHud(ctx, match);
  drawHint(ctx, match, muted);
  drawBanner(ctx, match, time);
}
