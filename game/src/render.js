// Senja Cup — everything the eye sees: players, ball, scoreboard and screens.
// One clear job: paint one frame of the match from the match state.
// A shot that flies leaves a golden trail; the stats pill counts the match.

import { VIEW_W, VIEW_H, PITCH, TEAMS } from './config.js';
import { drawStands, drawPitch, drawGoals } from './pitch.js';
import { PHASE } from './match.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawScoreboard(ctx, match) {
  const cx = VIEW_W / 2;
  ctx.save();
  ctx.fillStyle = 'rgba(8,20,12,0.88)';
  roundRect(ctx, cx - 250, 18, 500, 64, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = TEAMS.home.kit;
  ctx.font = 'bold 24px Verdana, sans-serif';
  ctx.fillText('SEN', cx - 185, 44);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px Verdana, sans-serif';
  ctx.fillText(`${match.score.home}  —  ${match.score.away}`, cx - 55, 44);
  ctx.fillStyle = TEAMS.away.kit;
  ctx.font = 'bold 24px Verdana, sans-serif';
  ctx.fillText('SAM', cx + 80, 44);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 26px Verdana, sans-serif';
  ctx.fillText(match.clockText(), cx + 185, 44);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '12px Verdana, sans-serif';
  ctx.fillText(match.phase === PHASE.PLAY ? match.halfLabel() : match.phase.toUpperCase(), cx - 55, 70);
  ctx.fillText('SENJA CUP', cx + 185, 70);
  ctx.restore();
}

function drawStats(ctx, match) {
  ctx.save();
  const text = `Shots ${match.shots.home}–${match.shots.away}   ·   Passes ${match.passes.home}–${match.passes.away}   ·   Through balls ${match.throughBalls.home}–${match.throughBalls.away}`;
  ctx.font = '13px Verdana, sans-serif';
  const w = ctx.measureText(text).width + 24;
  ctx.fillStyle = 'rgba(8,20,12,0.75)';
  roundRect(ctx, VIEW_W - w - 24, VIEW_H - 44, w, 28, 8);
  ctx.fill();
  ctx.fillStyle = '#e8f5e9';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, VIEW_W - w - 12, VIEW_H - 29);
  ctx.restore();
}

function drawPlayer(ctx, p, time) {
  const bob = p.sprinting ? Math.sin(time * 16 + p.id) * 1.5 : 0;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 13, 13, 5, 0, 0, 6.2832);
  ctx.fill();
  // Controlled-player ring.
  if (p.controlled) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y - bob, 20, 0, 6.2832);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 34 - bob);
    ctx.lineTo(p.x - 6, p.y - 26 - bob);
    ctx.lineTo(p.x + 6, p.y - 26 - bob);
    ctx.closePath();
    ctx.fill();
  }
  const team = TEAMS[p.team];
  // Body: kit circle with dark trim and number.
  ctx.fillStyle = team.kit;
  ctx.beginPath();
  ctx.arc(p.x, p.y - bob, 13, 0, 6.2832);
  ctx.fill();
  ctx.strokeStyle = team.kitDark;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), p.x, p.y + 0.5 - bob);
  // Facing tick.
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(p.x + p.faceX * 13, p.y - bob + p.faceY * 13);
  ctx.lineTo(p.x + p.faceX * 18, p.y - bob + p.faceY * 18);
  ctx.stroke();
  // Stamina bar under the controlled player.
  if (p.controlled) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(p.x - 20, p.y + 18, 40, 5);
    ctx.fillStyle = p.stamina > 20 ? '#7CFC9A' : '#ff5d5d';
    ctx.fillRect(p.x - 20, p.y + 18, 40 * (p.stamina / 100), 5);
  }
  // Name tag for the ball carrier.
  if (p.team && matchBallOwnerIs(p)) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    const w = ctx.measureText(p.name).width + 10;
    roundRect(ctx, p.x - w / 2, p.y - 52 - bob, w, 16, 7);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '11px Verdana, sans-serif';
    ctx.fillText(p.name, p.x, p.y - 44 - bob);
  }
}

let ballOwnerRef = null;
function matchBallOwnerIs(p) {
  return ballOwnerRef === p;
}

function drawBall(ctx, ball) {
  // Trail: the pass that travels, the shot that rises. A ball flying at
  // shot speed leaves a golden trail so a rising shot reads at a glance.
  const hot = ball.speed() > 500 && !ball.owner;
  ctx.lineWidth = hot ? 4.5 : 3;
  for (let i = 1; i < ball.trail.length; i++) {
    const a = ball.trail[i - 1];
    const b = ball.trail[i];
    const fade = (i / ball.trail.length) * (hot ? 0.75 : 0.35);
    ctx.strokeStyle = hot
      ? `rgba(255,209,102,${fade})`
      : `rgba(255,255,255,${fade})`;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  const bx = ball.x;
  const by = ball.y - ball.z;
  // Shadow stays on the grass and shrinks as the ball climbs.
  const shScale = Math.max(0.4, 1 - ball.z / 160);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 4, 9 * shScale, 3.5 * shScale, 0, 0, 6.2832);
  ctx.fill();
  // The ball: white with black patches, readable at speed.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(bx, by, 8.5, 0, 6.2832);
  ctx.fill();
  ctx.strokeStyle = '#222222';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#222222';
  ctx.beginPath();
  ctx.arc(bx - 2, by - 2, 2.6, 0, 6.2832);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(bx + 3.5, by + 2.5, 1.8, 0, 6.2832);
  ctx.fill();
}

function drawParticles(ctx, particles) {
  for (const pt of particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.max);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.r, 0, 6.2832);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawBanner(ctx, banner) {
  if (!banner) return;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(8,20,12,0.82)';
  roundRect(ctx, VIEW_W / 2 - 260, 250, 520, 110, 16);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 52px Verdana, sans-serif';
  ctx.fillText(banner.text, VIEW_W / 2, 292);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px Verdana, sans-serif';
  ctx.fillText(banner.sub, VIEW_W / 2, 330);
  ctx.restore();
}

function drawCommentary(ctx, text) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,20,12,0.75)';
  roundRect(ctx, 24, VIEW_H - 44, 700, 28, 8);
  ctx.fill();
  ctx.fillStyle = '#e8f5e9';
  ctx.font = '14px Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 36, VIEW_H - 29);
  ctx.restore();
}

function drawTitle(ctx, match) {
  ctx.fillStyle = 'rgba(6,18,10,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 84px Verdana, sans-serif';
  ctx.fillText('SENJA CUP', VIEW_W / 2, 250);
  ctx.fillStyle = '#ffffff';
  ctx.font = '28px Verdana, sans-serif';
  ctx.fillText('Twilight Soccer — Senja FC vs Samudra FC', VIEW_W / 2, 310);
  ctx.font = '18px Verdana, sans-serif';
  ctx.fillStyle = '#cfe8d4';
  ctx.fillText('Five-a-side under the sunset lights. Thread the through ball, pick your post,', VIEW_W / 2, 380);
  ctx.fillText('rise the shot — and make the crowd erupt.', VIEW_W / 2, 406);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px Verdana, sans-serif';
  ctx.fillText('Press ENTER to kick off', VIEW_W / 2, 480);
  ctx.font = '15px Verdana, sans-serif';
  ctx.fillStyle = '#9fc7a8';
  ctx.fillText('WASD / Arrows move · X / click pass · Q through ball · C / Space shoot (hold W/S to aim) · Shift sprint · R restart', VIEW_W / 2, 530);
  ctx.restore();
}

function drawFullTime(ctx, match) {
  ctx.fillStyle = 'rgba(6,18,10,0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.save();
  ctx.textAlign = 'center';
  const winner = match.score.home > match.score.away ? TEAMS.home
    : match.score.away > match.score.home ? TEAMS.away : null;
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 64px Verdana, sans-serif';
  ctx.fillText('FULL TIME', VIEW_W / 2, 220);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px Verdana, sans-serif';
  ctx.fillText(`${TEAMS.home.name}  ${match.score.home} — ${match.score.away}  ${TEAMS.away.name}`, VIEW_W / 2, 300);
  ctx.font = '24px Verdana, sans-serif';
  ctx.fillStyle = '#cfe8d4';
  ctx.fillText(
    winner ? `${winner.name} win the twilight derby!` : 'Honours even under the lights.',
    VIEW_W / 2,
    360,
  );
  ctx.font = '17px Verdana, sans-serif';
  ctx.fillText(
    `Shots ${match.shots.home} — ${match.shots.away}   ·   Passes ${match.passes.home} — ${match.passes.away}   ·   Through balls ${match.throughBalls.home} — ${match.throughBalls.away}`,
    VIEW_W / 2,
    410,
  );
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px Verdana, sans-serif';
  ctx.fillText('Press R to play again', VIEW_W / 2, 480);
  ctx.restore();
}

export function render(ctx, match, time) {
  ballOwnerRef = match.ball.owner;
  drawStands(ctx, time, match.excitement, match.wave);
  drawPitch(ctx);
  drawGoals(ctx);
  drawScoreboard(ctx, match);
  // Players, sorted so lower ones draw over higher ones.
  const ordered = [...match.players].sort((a, b) => a.y - b.y);
  for (const p of ordered) drawPlayer(ctx, p, time);
  drawBall(ctx, match.ball);
  drawParticles(ctx, match.particles);
  drawBanner(ctx, match.banner);
  if (match.phase === PHASE.TITLE) drawTitle(ctx, match);
  else if (match.phase === PHASE.FULL) drawFullTime(ctx, match);
  else {
    drawCommentary(ctx, match.lastEvent);
    drawStats(ctx, match);
  }
}
