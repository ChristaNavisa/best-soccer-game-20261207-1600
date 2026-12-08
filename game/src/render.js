// Senja Cup — every frame: players, ball, scoreboard, ticker and screens.
// One job: draw the match state. Nothing here changes the state.

import { PITCH, TEAMS, TUNE, VIEW } from './config.js';
import { drawStadium } from './pitch.js';
import { clockText, halfText } from './match.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawScoreboard(ctx, g) {
  const m = g.match;
  const w = 580;
  const h = 66;
  const x = (VIEW.width - w) / 2;
  const y = 14;
  ctx.fillStyle = 'rgba(4, 18, 10, 0.88)';
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 210, 63, 0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 30px system-ui, sans-serif';
  ctx.fillStyle = TEAMS.sen.kit;
  ctx.fillText('SEN', x + 66, y + 26);
  ctx.fillStyle = TEAMS.sam.kit;
  ctx.fillText('SAM', x + w - 66, y + 26);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 36px system-ui, sans-serif';
  ctx.fillText(`${m.score.sen} — ${m.score.sam}`, x + w / 2, y + 26);

  ctx.fillStyle = '#ffd23f';
  ctx.font = '800 28px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(clockText(g), x + w - 150, y + 26);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText(`${halfText(g)}  ·  SENJA CUP`, x + w / 2, y + 56);
}

function drawTicker(ctx, g) {
  const m = g.match;
  const y = VIEW.height - 34;
  // Commentary on the left.
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(4, 18, 10, 0.85)';
  roundRect(ctx, 14, y, 560, 26, 13);
  ctx.fill();
  ctx.fillStyle = '#e8f5e9';
  ctx.font = '500 15px system-ui, sans-serif';
  ctx.fillText(clip(m.commentary, 62), 26, y + 14);

  // Stats pill on the right.
  const s = m.stats;
  const text = `Shots ${s.shots.sen}–${s.shots.sam}   ·   Passes ${s.passes.sen}–${s.passes.sam}   ·   Through balls ${s.through.sen}–${s.through.sam}`;
  ctx.font = '600 15px system-ui, sans-serif';
  const tw = ctx.measureText(text).width;
  ctx.fillStyle = 'rgba(4, 18, 10, 0.85)';
  roundRect(ctx, VIEW.width - tw - 42, y, tw + 28, 26, 13);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'right';
  ctx.fillText(text, VIEW.width - 28, y + 14);
}

function clip(text, max) {
  return text.length > max ? text.slice(0, max - 1) + '…' : text;
}

function drawPlayers(ctx, g) {
  for (const p of g.players) {
    const team = TEAMS[p.team];
    // Stamina bar under the controlled player.
    if (p.controlled) {
      const bw = 44;
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(p.x - bw / 2, p.y + 20, bw, 6);
      ctx.fillStyle = p.stamina > 35 ? '#69db7c' : '#ffa94d';
      ctx.fillRect(p.x - bw / 2, p.y + 20, (bw * p.stamina) / 100, 6);
    }
    // Facing tick.
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + p.face * 20, p.y);
    ctx.stroke();

    // Kit disc with number.
    ctx.fillStyle = team.kit;
    ctx.strokeStyle = team.kitDark;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, TUNE.playerRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(p.num), p.x, p.y + 0.5);

    if (p.controlled) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, TUNE.playerRadius + 5, 0, Math.PI * 2);
      ctx.stroke();
      // Name tag above the controlled player.
      ctx.fillStyle = 'rgba(4, 18, 10, 0.9)';
      const label = p.name;
      ctx.font = '700 13px system-ui, sans-serif';
      const lw = ctx.measureText(label).width;
      roundRect(ctx, p.x - lw / 2 - 7, p.y - 42, lw + 14, 20, 10);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillText(label, p.x, p.y - 31);
      // Little marker triangle.
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(p.x - 6, p.y - 20);
      ctx.lineTo(p.x + 6, p.y - 20);
      ctx.lineTo(p.x, p.y - 13);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function drawBall(ctx, g) {
  const ball = g.ball;
  // Golden trail while a shot flies.
  if (ball.trail.length > 2 && !ball.owner) {
    ctx.strokeStyle = 'rgba(255, 210, 63, 0.85)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ball.trail[0].x, ball.trail[0].y - ball.trail[0].z);
    for (const pt of ball.trail) ctx.lineTo(pt.x, pt.y - pt.z);
    ctx.stroke();
  }
  // Shadow on the turf, shrinking as the ball rises.
  const shadowScale = Math.max(0.35, 1 - ball.z / 260);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(
    ball.x, ball.y + 4,
    TUNE.ballRadius * shadowScale, TUNE.ballRadius * 0.45 * shadowScale,
    0, 0, Math.PI * 2,
  );
  ctx.fill();

  const bx = ball.x;
  const by = ball.y - ball.z;
  // Halo so the ball never hides behind a player at kickoff.
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(bx, by, TUNE.ballRadius + 3, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#1c1c1c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(bx, by, TUNE.ballRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#1c1c1c';
  ctx.beginPath();
  ctx.arc(bx, by, 3, 0, Math.PI * 2);
  ctx.fill();
  for (const a of [0.3, 2.4, 4.4]) {
    ctx.beginPath();
    ctx.arc(bx + Math.cos(a) * 6, by + Math.sin(a) * 6, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawConfetti(ctx, g) {
  for (const bit of g.match.confetti) {
    ctx.globalAlpha = Math.max(0, Math.min(1, bit.life));
    ctx.fillStyle = bit.color;
    ctx.beginPath();
    ctx.arc(bit.x, bit.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawGoalBanner(ctx, g) {
  const banner = g.match.banner;
  if (!banner) return;
  const w = 520;
  const h = 116;
  const x = (VIEW.width - w) / 2;
  const y = 250;
  ctx.fillStyle = 'rgba(4, 18, 10, 0.92)';
  roundRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd23f';
  ctx.font = '800 62px system-ui, sans-serif';
  ctx.fillText(banner.title, VIEW.width / 2, y + 44);
  ctx.fillStyle = '#ffffff';
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillText(banner.sub, VIEW.width / 2, y + 90);
}

function drawTitle(ctx, g) {
  ctx.fillStyle = 'rgba(3, 12, 7, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd23f';
  ctx.font = '800 72px system-ui, sans-serif';
  ctx.fillText('SENJA CUP', VIEW.width / 2, 250);
  ctx.fillStyle = '#ffffff';
  ctx.font = '600 26px system-ui, sans-serif';
  ctx.fillText('Senja FC  vs  Samudra FC  —  a twilight derby', VIEW.width / 2, 316);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '500 19px system-ui, sans-serif';
  ctx.fillText('WASD move  ·  X pass  ·  Q through ball  ·  C shoot  ·  Shift sprint', VIEW.width / 2, 380);
  ctx.fillStyle = '#ffd23f';
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillText('Press Enter to kick off', VIEW.width / 2, 440);
}

function drawFullTime(ctx, g) {
  const m = g.match;
  // Lighter dim than a blackout: the pitch and the final score stay readable.
  ctx.fillStyle = 'rgba(3, 12, 7, 0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd23f';
  ctx.font = '800 68px system-ui, sans-serif';
  ctx.fillText('FULL TIME', VIEW.width / 2, 220);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 42px system-ui, sans-serif';
  ctx.fillText(
    `${TEAMS.sen.name}  ${m.score.sen} — ${m.score.sam}  ${TEAMS.sam.name}`,
    VIEW.width / 2, 300,
  );
  ctx.font = '500 22px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.fillText(m.commentary, VIEW.width / 2, 352);
  const s = m.stats;
  ctx.fillText(
    `Shots ${s.shots.sen} — ${s.shots.sam}   ·   Passes ${s.passes.sen} — ${s.passes.sam}   ·   Through balls ${s.through.sen} — ${s.through.sam}`,
    VIEW.width / 2, 392,
  );
  ctx.fillStyle = '#ffd23f';
  ctx.font = '800 22px system-ui, sans-serif';
  ctx.fillText('Press R to play again', VIEW.width / 2, 452);
}

function drawHalftime(ctx, g) {
  ctx.fillStyle = 'rgba(3, 12, 7, 0.4)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd23f';
  ctx.font = '800 56px system-ui, sans-serif';
  ctx.fillText('HALF TIME', VIEW.width / 2, 300);
  ctx.fillStyle = '#ffffff';
  ctx.font = '600 24px system-ui, sans-serif';
  ctx.fillText(
    `${TEAMS.sen.name} ${g.match.score.sen} — ${g.match.score.sam} ${TEAMS.sam.name}`,
    VIEW.width / 2, 360,
  );
}

export function render(ctx, g) {
  drawStadium(ctx, g.match.wave);
  drawPlayers(ctx, g);
  drawBall(ctx, g);
  drawConfetti(ctx, g);
  drawScoreboard(ctx, g);
  drawTicker(ctx, g);
  drawGoalBanner(ctx, g);
  if (g.match.phase === 'title') drawTitle(ctx, g);
  if (g.match.phase === 'halftime') drawHalftime(ctx, g);
  if (g.match.phase === 'fulltime') drawFullTime(ctx, g);
}
