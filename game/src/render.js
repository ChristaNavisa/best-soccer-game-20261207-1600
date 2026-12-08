// Senja Cup drawing: dusk stands and crowd, the pitch, goals, players, the
// ball, the scoreboard, the clock and the banners. One clear job: show the
// match; the rules live in world.js.

import {
  BALL_R,
  CANVAS_H,
  CANVAS_W,
  CROWD_COUNT,
  GOAL_DEPTH,
  GOAL_MOUTH,
  PITCH,
  PLAYER_R,
  STANDS_H,
  TEAMS,
} from './config.js';
import { makeRandom, pickRandom } from './random.js';
import { clockText, goalMouthBottom, goalMouthTop } from './world.js';

const CROWD_COLORS = ['#ffd9a0', '#ff9d76', '#9fd8ff', '#ffffff', '#ffb3c8', '#c9f2c7'];

function crowdDots(seed) {
  const random = makeRandom(seed);
  const dots = [];
  for (let i = 0; i < CROWD_COUNT; i++) {
    dots.push({
      x: pickRandom(random, 12, CANVAS_W - 12),
      y: pickRandom(random, 26, STANDS_H - 8),
      r: pickRandom(random, 2.2, 4.2),
      color: CROWD_COLORS[Math.floor(random() * CROWD_COLORS.length)],
      jump: pickRandom(random, 0, Math.PI * 2),
    });
  }
  return dots;
}

export function makeRenderer(seed) {
  return { crowd: crowdDots(seed) };
}

function drawStands(ctx, renderer, world) {
  const sky = ctx.createLinearGradient(0, 0, 0, STANDS_H);
  sky.addColorStop(0, '#2b1d4e');
  sky.addColorStop(0.55, '#7a3b6e');
  sky.addColorStop(1, '#e8703f');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_W, STANDS_H);
  // Floodlight glow at dusk.
  ctx.fillStyle = 'rgba(255, 236, 180, 0.16)';
  ctx.fillRect(0, 0, CANVAS_W, 10);
  ctx.fillStyle = '#241a33';
  ctx.fillRect(0, STANDS_H - 14, CANVAS_W, 14);
  // The crowd: dots that leap when a goal goes in.
  const jumping = world.crowdJump > 0;
  for (const dot of renderer.crowd) {
    const lift = jumping ? Math.abs(Math.sin(dot.jump + world.phaseTime * 6)) * 9 * world.crowdJump : 0;
    ctx.fillStyle = dot.color;
    ctx.beginPath();
    ctx.arc(dot.x, dot.y - lift, dot.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#f5e6c8';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('S E N J A   C U P', CANVAS_W / 2, 20);
}

function drawPitch(ctx) {
  const { x, y, w, h } = PITCH;
  ctx.fillStyle = '#2f7a33';
  ctx.fillRect(x, y, w, h);
  const stripeW = w / 12;
  ctx.fillStyle = '#35853a';
  for (let i = 0; i < 12; i += 2) {
    ctx.fillRect(x + i * stripeW, y, stripeW, h);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w / 2, y + h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2, 3, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes and six-yard boxes.
  for (const side of [0, 1]) {
    const bx = side === 0 ? x : x + w - 130;
    ctx.strokeRect(bx, y + h / 2 - 130, 130, 260);
    const sx = side === 0 ? x : x + w - 56;
    ctx.strokeRect(sx, y + h / 2 - 78, 56, 156);
  }
}

function drawGoal(ctx, side) {
  // side -1: left goal (home defends), +1: right goal (away defends).
  const top = goalMouthTop();
  const bottom = goalMouthBottom();
  const lineX = side === -1 ? PITCH.x : PITCH.x + PITCH.w;
  const outerX = side === -1 ? lineX - GOAL_DEPTH : lineX + GOAL_DEPTH;
  // Net.
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(Math.min(lineX, outerX), top, GOAL_DEPTH, bottom - top);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1;
  for (let gx = Math.min(lineX, outerX); gx <= Math.max(lineX, outerX); gx += 8) {
    ctx.beginPath();
    ctx.moveTo(gx, top);
    ctx.lineTo(gx, bottom);
    ctx.stroke();
  }
  for (let gy = top; gy <= bottom; gy += 12) {
    ctx.beginPath();
    ctx.moveTo(Math.min(lineX, outerX), gy);
    ctx.lineTo(Math.max(lineX, outerX), gy);
    ctx.stroke();
  }
  // Posts.
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(lineX - 3, top - 5, 6, 10);
  ctx.fillRect(lineX - 3, bottom - 5, 6, 10);
  ctx.fillRect(lineX - 2, top, 4, bottom - top);
}

function drawPlayers(ctx, world) {
  for (const p of world.players) {
    const team = TEAMS[p.team];
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(p.x + 2, p.y + PLAYER_R - 2, PLAYER_R - 1, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    // Controlled player ring.
    if (p === world.controlled) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, PLAYER_R + 5, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = team.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_R, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = team.dark;
    ctx.lineWidth = 2;
    ctx.stroke();
    // Facing tick.
    ctx.strokeStyle = team.dark;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + p.faceX * (PLAYER_R + 3), p.y + p.faceY * (PLAYER_R + 3));
    ctx.stroke();
    ctx.fillStyle = '#1d1d1d';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(p.index + 1), p.x, p.y + 0.5);
    // Stamina bar under the controlled player.
    if (p === world.controlled) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(p.x - 16, p.y + PLAYER_R + 8, 32, 5);
      ctx.fillStyle = p.stamina > 30 ? '#7ee787' : '#ff7b72';
      ctx.fillRect(p.x - 16, p.y + PLAYER_R + 8, 32 * (p.stamina / 100), 5);
    }
  }
}

function drawBall(ctx, world) {
  const ball = world.ball;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(ball.x + 2, ball.y + BALL_R - 1, BALL_R, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, BALL_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222222';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#222222';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, 2.2, 0, Math.PI * 2);
  ctx.fill();
}

function drawAim(ctx, world, input) {
  const me = world.controlled;
  if (!me || world.ball.owner !== me || world.phase !== 'play') return;
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.setLineDash([6, 6]);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(me.x, me.y);
  ctx.lineTo(input.mouseX, input.mouseY);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(input.mouseX, input.mouseY, 8, 0, Math.PI * 2);
  ctx.stroke();
}

function drawScoreboard(ctx, world) {
  const x = 14;
  const y = 8;
  ctx.fillStyle = 'rgba(10, 10, 18, 0.72)';
  ctx.fillRect(x, y, 250, 46);
  ctx.fillStyle = TEAMS.home.color;
  ctx.fillRect(x, y, 5, 46);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`SEN ${world.score.home} - ${world.score.away} REM`, x + 14, y + 16);
  ctx.fillStyle = '#ffd9a0';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(`SENJA CUP  •  ${clockText(world)}`, x + 14, y + 36);
  // Help line, bottom-left.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('WASD move  •  Shift sprint  •  Click / Space shoot  •  Q through ball', 14, CANVAS_H - 12);
}

function drawBanner(ctx, world) {
  if (world.phase === 'goal') {
    ctx.fillStyle = 'rgba(10, 10, 18, 0.55)';
    ctx.fillRect(0, CANVAS_H / 2 - 52, CANVAS_W, 104);
    ctx.fillStyle = '#ffd60a';
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('GOAL!', CANVAS_W / 2, CANVAS_H / 2 - 8);
    ctx.fillStyle = '#ffffff';
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText(`${TEAMS[world.goalScorer].name} scores  •  ${world.score.home} - ${world.score.away}`, CANVAS_W / 2, CANVAS_H / 2 + 34);
  } else if (world.phase === 'fulltime') {
    ctx.fillStyle = 'rgba(10, 10, 18, 0.62)';
    ctx.fillRect(0, CANVAS_H / 2 - 56, CANVAS_W, 112);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 52px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('FULL TIME', CANVAS_W / 2, CANVAS_H / 2 - 12);
    ctx.fillStyle = '#ffd9a0';
    ctx.font = '22px system-ui, sans-serif';
    ctx.fillText(`SENJA ${world.score.home} - ${world.score.away} REMBULAN`, CANVAS_W / 2, CANVAS_H / 2 + 32);
  }
}

export function drawGame(ctx, renderer, world, input) {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  drawStands(ctx, renderer, world);
  drawPitch(ctx);
  drawGoal(ctx, -1);
  drawGoal(ctx, 1);
  drawPlayers(ctx, world);
  drawBall(ctx, world);
  drawAim(ctx, world, input);
  drawScoreboard(ctx, world);
  drawBanner(ctx, world);
}
