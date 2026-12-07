// Senja Cup r3 — every frame: players, ball and its trail, the scoreboard,
// the stamina and shot-power meters, banners, and the title, half-time and
// full-time screens. Nothing here changes the game state; it only shows it.

import { CANVAS_W, CANVAS_H, PITCH, TEAMS, TUNING, DIFFICULTY_ORDER } from './config.js';
import { drawArena } from './pitch.js';
import { keeperOf } from './players.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawShadow(ctx, x, y, r, z) {
  const s = Math.max(0.35, 1 - z / 260);
  ctx.fillStyle = `rgba(0,0,0,${0.3 * s})`;
  ctx.beginPath();
  ctx.ellipse(x, y + 8, r * s, (r * 0.42) * s, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlayer(ctx, p, controlled, t) {
  const kit = TEAMS[p.team];
  const diving = !!p.dive;
  drawShadow(ctx, p.x, p.y, 13, 0);
  const bob = diving ? 0 : Math.sin(t * 8 + p.id * 1.7) * (Math.hypot(p.vx, p.vy) > 30 ? 1.6 : 0.5);
  const shirt = p.role === 'GK' ? kit.keeperShirt : kit.shirt;
  // Body.
  ctx.fillStyle = shirt;
  ctx.strokeStyle = kit.shirtDark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(p.x, p.y + bob, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Direction tick: where the player faces.
  const ang = Math.hypot(p.vx, p.vy) > 20 ? Math.atan2(p.vy, p.vx) : (p.team === 'home' ? 0 : Math.PI);
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y + bob);
  ctx.lineTo(p.x + Math.cos(ang) * 13, p.y + bob + Math.sin(ang) * 13);
  ctx.stroke();
  // Number = shirt number by squad order.
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.id % 10 === 0 ? 10 : p.id % 10), p.x, p.y + bob);
  // Stamina ring under a tired player.
  if (p.stamina < 35) {
    ctx.strokeStyle = p.stamina < 18 ? '#ef4444' : '#f59e0b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y + bob, 17, -Math.PI / 2, -Math.PI / 2 + (p.stamina / 100) * Math.PI * 2);
    ctx.stroke();
  }
  // Control ring on the player's own man.
  if (controlled === p) {
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y + bob, 19 + Math.sin(t * 5) * 1.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 26 + bob);
    ctx.lineTo(p.x - 6, p.y - 34 + bob);
    ctx.lineTo(p.x + 6, p.y - 34 + bob);
    ctx.closePath();
    ctx.fill();
  }
}

function drawBall(ctx, ball) {
  // Golden trail while the shot flies.
  if (ball.trail.length > 1) {
    for (let i = 1; i < ball.trail.length; i++) {
      const a = ball.trail[i - 1];
      const b = ball.trail[i];
      ctx.strokeStyle = `rgba(251, 191, 36, ${(i / ball.trail.length) * 0.75})`;
      ctx.lineWidth = 2 + (i / ball.trail.length) * 3;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y - a.z * 0.45);
      ctx.lineTo(b.x, b.y - b.z * 0.45);
      ctx.stroke();
    }
  }
  const lift = ball.z * 0.45;
  drawShadow(ctx, ball.x, ball.y, 7, ball.z);
  const r = 7 + ball.z / 60;
  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y - lift, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y - lift, 2.4, 0, Math.PI * 2);
  ctx.fill();
}

function drawScoreboard(ctx, m) {
  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  roundRect(ctx, CANVAS_W / 2 - 250, 8, 500, 44, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.7)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f59e0b';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText('SEN', CANVAS_W / 2 - 190, 30);
  ctx.fillStyle = '#0ea5e9';
  ctx.fillText('SAM', CANVAS_W / 2 + 190, 30);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(`${m.score.home} - ${m.score.away}`, CANVAS_W / 2, 30);
  // Clock on its own pill so it never collides with the score.
  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  roundRect(ctx, CANVAS_W / 2 - 68, 56, 136, 24, 8);
  ctx.fill();
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText(`${m.halfLabel()} ${m.clockText()}`, CANVAS_W / 2, 68);
  // Stats pill, bottom left.
  const s = m.stats;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
  roundRect(ctx, 12, CANVAS_H - 44, 330, 32, 8);
  ctx.fill();
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(
    `Tembakan ${s.home.shots}-${s.away.shots}  ·  Umpan ${s.home.passes}-${s.away.passes}  ·  Terobosan ${s.home.through}  ·  Penyelamatan ${s.home.saves}-${s.away.saves}`,
    22, CANVAS_H - 28,
  );
  // Difficulty pill, bottom right.
  ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
  roundRect(ctx, CANVAS_W - 242, CANVAS_H - 44, 230, 32, 8);
  ctx.fill();
  ctx.fillStyle = '#fde68a';
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Tingkat: ${m.difficultyLabel}  (tekan D)`, CANVAS_W - 127, CANVAS_H - 28);
}

function drawStamina(ctx, m, input) {
  const p = m.controlled;
  if (!p || m.phase !== 'play') return;
  const w = 150;
  const x = p.x - w / 2;
  const y = p.y + 30;
  ctx.fillStyle = 'rgba(15,23,42,0.7)';
  roundRect(ctx, x - 2, y - 2, w + 4, 10, 4);
  ctx.fill();
  ctx.fillStyle = p.stamina < 30 ? '#ef4444' : '#22c55e';
  roundRect(ctx, x, y, Math.max(4, (w * p.stamina) / 100), 6, 3);
  ctx.fill();
  // Shot power meter while charging.
  const power = input && input.chargingShot;
  if (power !== null && power !== undefined) {
    const pw = 120;
    const px = p.x - pw / 2;
    const py = p.y - 52;
    ctx.fillStyle = 'rgba(15,23,42,0.8)';
    roundRect(ctx, px - 2, py - 2, pw + 4, 12, 5);
    ctx.fill();
    const frac = Math.min(1, power / TUNING.maxPower);
    ctx.fillStyle = frac > 0.85 ? '#ef4444' : frac > 0.55 ? '#f59e0b' : '#22c55e';
    roundRect(ctx, px, py, Math.max(4, pw * frac), 8, 4);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('TEMBAK', p.x, py - 8);
  }
}

function drawBanner(ctx, m) {
  if (!m.flash) return;
  const f = m.flash;
  const a = f.t < 0.25 ? f.t / 0.25 : f.t > f.dur - 0.4 ? Math.max(0, (f.dur - f.t) / 0.4) : 1;
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
  roundRect(ctx, CANVAS_W / 2 - 320, 150, 640, 92, 14);
  ctx.fill();
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 40px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(f.text, CANVAS_W / 2, 186);
  if (f.sub) {
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '17px sans-serif';
    ctx.fillText(f.sub, CANVAS_W / 2, 220);
  }
  ctx.globalAlpha = 1;
}

function drawSparks(ctx, m) {
  for (const s of m.sparks) {
    ctx.globalAlpha = Math.max(0, 1 - s.t / 0.7);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(s.x - 2, s.y - 2, 4, 4);
  }
  ctx.globalAlpha = 1;
}

function drawTitle(ctx, m, t) {
  ctx.fillStyle = 'rgba(15, 23, 42, 0.62)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('SENJA CUP', CANVAS_W / 2, 190);
  ctx.fillStyle = '#fff';
  ctx.font = '22px sans-serif';
  ctx.fillText('Derby senja 5 lawan 5 · Senja FC vs Samudra FC', CANVAS_W / 2, 232);
  // Difficulty picker.
  ctx.font = 'bold 16px sans-serif';
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText('Pilih tingkat kesulitan (1 / 2 / 3):', CANVAS_W / 2, 292);
  DIFFICULTY_ORDER.forEach((key, i) => {
    const x = CANVAS_W / 2 - 210 + i * 210;
    const y = 320;
    const active = m.difficultyKey === key;
    ctx.fillStyle = active ? '#f59e0b' : 'rgba(15,23,42,0.85)';
    roundRect(ctx, x - 90, y, 180, 52, 10);
    ctx.fill();
    if (active) {
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    ctx.fillStyle = active ? '#1e293b' : '#e2e8f0';
    ctx.font = 'bold 18px sans-serif';
    const tierName = key === 'santai' ? 'Santai' : key === 'derby' ? 'Derby' : 'Legenda';
    ctx.fillText(`${i + 1} · ${tierName}`, x, y + 32);
  });
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '16px sans-serif';
  ctx.fillText('WASD / panah gerak · X umpan · Q terobosan · tahan C tembak, lepas untuk menembak', CANVAS_W / 2, 420);
  ctx.fillText('Shift lari cepat · klik mouse umpan ke arah klik · Enter mulai', CANVAS_W / 2, 448);
  const pulse = 0.65 + 0.35 * Math.sin(t * 3);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('Tekan ENTER untuk kick-off', CANVAS_W / 2, 510);
  ctx.globalAlpha = 1;
  ctx.font = '13px sans-serif';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('Kiper membaca arah tembakan dan menukik — tembak ke tiang jauh dari posisinya. Arahkan dengan W/S saat menahan tembakan.', CANVAS_W / 2, 556);
}

function drawCountdown(ctx, m) {
  const n = Math.max(1, Math.ceil(TUNING.kickoffCountdown - m.phaseT));
  const frac = TUNING.kickoffCountdown - m.phaseT - (n - 1);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 120px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.globalAlpha = 0.5 + 0.5 * (1 - frac);
  ctx.fillText(String(n), CANVAS_W / 2, CANVAS_H / 2);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#fff';
  ctx.font = '22px sans-serif';
  ctx.fillText(m.kickoffTeam === 'home' ? 'Kick-off Senja FC' : 'Kick-off Samudra FC', CANVAS_W / 2, CANVAS_H / 2 + 90);
}

function drawHalf(ctx, m) {
  ctx.fillStyle = 'rgba(15, 23, 42, 0.6)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 44px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('BABAK PERTAMA SELESAI', CANVAS_W / 2, 300);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 40px sans-serif';
  ctx.fillText(`Senja FC ${m.score.home} - ${m.score.away} Samudra FC`, CANVAS_W / 2, 360);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '18px sans-serif';
  ctx.fillText('Babak kedua segera dimulai — Samudra FC kick-off', CANVAS_W / 2, 410);
}

function drawFull(ctx, m) {
  ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  const win = m.score.home > m.score.away;
  const draw = m.score.home === m.score.away;
  ctx.fillStyle = win ? '#fde68a' : draw ? '#e2e8f0' : '#f87171';
  ctx.font = 'bold 56px sans-serif';
  ctx.fillText(win ? 'SENJA FC MENANG!' : draw ? 'IMBANG!' : 'SAMUDRA FC MENANG', CANVAS_W / 2, 190);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText(`Senja FC ${m.score.home} - ${m.score.away} Samudra FC`, CANVAS_W / 2, 260);
  const s = m.stats;
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '19px sans-serif';
  ctx.fillText(`Tembakan  ${s.home.shots} - ${s.away.shots}`, CANVAS_W / 2, 330);
  ctx.fillText(`Umpan  ${s.home.passes} - ${s.away.passes}   ·   Terobosan  ${s.home.through} - ${s.away.through}`, CANVAS_W / 2, 364);
  ctx.fillText(`Penyelamatan  ${s.home.saves} - ${s.away.saves}   ·   Tekel  ${s.home.tackles} - ${s.away.tackles}`, CANVAS_W / 2, 398);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '15px sans-serif';
  ctx.fillText(`Tingkat: ${m.difficultyLabel} · Pertandingan penuh 90 menit · Kiper menukik ${s.home.saves + s.away.saves} kali`, CANVAS_W / 2, 440);
  const pulse = 0.65 + 0.35 * Math.sin(Date.now() / 300);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('Tekan R untuk main lagi', CANVAS_W / 2, 500);
  ctx.globalAlpha = 1;
}

export function render(ctx, m, input, t) {
  drawArena(ctx, t, m.wave);
  for (const p of m.squad) drawPlayer(ctx, p, m.controlled, t);
  drawBall(ctx, m.ball);
  drawSparks(ctx, m);
  drawScoreboard(ctx, m);
  drawStamina(ctx, m, input);
  drawBanner(ctx, m);
  if (m.phase === 'title') drawTitle(ctx, m, t);
  if (m.phase === 'countdown') drawCountdown(ctx, m);
  if (m.phase === 'half') drawHalf(ctx, m);
  if (m.phase === 'full') drawFull(ctx, m);
}
