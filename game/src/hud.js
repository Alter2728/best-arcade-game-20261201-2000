// Heads-up display and the three panels (title, pause, game over). Everything is sized
// to stay readable when the frame is shrunk: score large in the centre of the top bar,
// lives as ship icons in the top-left corner, the wave number top-right, and the combo
// multiplier with its decay bar underneath the wave.

import { BOSS_NAME, FIELD, FONT, GAME_NAME, HUD_HEIGHT, PALETTE, PLAYER } from './config.js';
import { ENEMY_BOSS } from './enemies.js';

export function formatScore(score) {
  return String(Math.max(0, Math.floor(score))).padStart(6, '0');
}

function text(context, value, x, y, size, color, align = 'center', weight = 'bold') {
  context.font = `${weight} ${size}px ${FONT}`;
  context.fillStyle = color;
  context.textAlign = align;
  context.textBaseline = 'alphabetic';
  context.fillText(value, x, y);
}

function drawLifeIcon(context, x, y, size, filled) {
  context.beginPath();
  context.moveTo(x, y - size / 2);
  context.lineTo(x + size * 0.42, y + size / 2);
  context.lineTo(x, y + size * 0.22);
  context.lineTo(x - size * 0.42, y + size / 2);
  context.closePath();
  if (filled) {
    context.fillStyle = PALETTE.player;
    context.fill();
  } else {
    context.strokeStyle = 'rgba(120,150,200,0.45)';
    context.lineWidth = 2;
    context.stroke();
  }
}

export function drawHud(context, state) {
  context.fillStyle = PALETTE.hudBar;
  context.fillRect(0, 0, FIELD.width, HUD_HEIGHT);
  context.fillStyle = PALETTE.border;
  context.fillRect(0, HUD_HEIGHT - 2, FIELD.width, 2);

  // Lives, top-left corner: a label and one ship icon per life.
  text(context, 'LIVES', 30, 28, 16, PALETTE.muted, 'left');
  for (let i = 0; i < PLAYER.maxLives; i += 1) {
    drawLifeIcon(context, 44 + i * 34, 58, 24, i < state.lives);
  }
  const active = [];
  if (state.player.shield) active.push('SHIELD');
  if (state.player.twinT > 0) active.push(`TWIN ${Math.ceil(state.player.twinT)}s`);
  if (active.length > 0) text(context, active.join('  ·  '), 214, 66, 17, PALETTE.gold, 'left');

  // Score, large in the centre.
  text(context, 'SCORE', FIELD.width / 2, 26, 15, PALETTE.muted);
  text(context, formatScore(state.score), FIELD.width / 2, 68, 42, PALETTE.text);

  // Wave number, top-right, with the combo multiplier and its decay bar below it.
  text(context, `WAVE ${state.wave}`, FIELD.width - 30, 40, 34, PALETTE.text, 'right');
  const barWidth = 190;
  const barX = FIELD.width - 30 - barWidth;
  context.fillStyle = 'rgba(120,150,200,0.25)';
  context.fillRect(barX, 52, barWidth, 10);
  if (state.combo > 0) {
    context.fillStyle = PALETTE.gold;
    context.fillRect(barX, 52, barWidth * Math.max(0, state.comboT / 4), 10);
  }
  text(context, `x${state.multiplier}`, barX - 12, 64, 24, state.multiplier > 1 ? PALETTE.gold : PALETTE.muted, 'right');
}

export function drawBossBar(context, state) {
  const boss = state.enemies.find((enemy) => enemy.type === ENEMY_BOSS);
  if (!boss) return;
  const width = 560;
  const x = (FIELD.width - width) / 2;
  const y = FIELD.height - 48;
  text(context, BOSS_NAME, FIELD.width / 2, y - 6, 16, PALETTE.boss);
  context.fillStyle = 'rgba(120,150,200,0.25)';
  context.fillRect(x, y, width, 14);
  context.fillStyle = PALETTE.boss;
  context.fillRect(x, y, width * Math.max(0, boss.hp / boss.maxHp), 14);
  context.strokeStyle = PALETTE.text;
  context.lineWidth = 1.5;
  context.strokeRect(x, y, width, 14);
}

export function drawWaveBanner(context, state) {
  if (state.phase !== 'banner' || state.attract) return;
  const alpha = Math.min(1, state.bannerT * 2.2);
  context.globalAlpha = alpha;
  const boss = state.wave % 5 === 0;
  text(context, boss ? `WARNING — ${BOSS_NAME}` : `WAVE ${state.wave}`, FIELD.width / 2, 330, boss ? 52 : 64, boss ? PALETTE.boss : PALETTE.text);
  context.globalAlpha = 1;
}

function panel(context, width, height) {
  const x = (FIELD.width - width) / 2;
  const y = (FIELD.height - height) / 2;
  context.fillStyle = 'rgba(8,13,28,0.92)';
  context.beginPath();
  context.roundRect(x, y, width, height, 18);
  context.fill();
  context.strokeStyle = PALETTE.border;
  context.lineWidth = 2;
  context.stroke();
  return { x, y, width, height };
}

export function drawTitlePanel(context, state, best) {
  const box = panel(context, 720, 380);
  const gradient = context.createLinearGradient(box.x + 120, 0, box.x + box.width - 120, 0);
  gradient.addColorStop(0, PALETTE.player);
  gradient.addColorStop(1, PALETTE.chaser);
  context.font = `bold 68px ${FONT}`;
  context.fillStyle = gradient;
  context.textAlign = 'center';
  context.fillText(GAME_NAME, FIELD.width / 2, box.y + 92);
  text(context, 'Blast the prism swarm. Chain kills to raise your multiplier — one hit resets it.', FIELD.width / 2, box.y + 140, 20, PALETTE.text, 'center', 'normal');
  text(context, 'WASD / arrows move   ·   Mouse aim   ·   Hold click or Space to fire', FIELD.width / 2, box.y + 182, 20, PALETTE.muted, 'center', 'normal');
  text(context, 'Close kills pay +50% · Shields, twin shots & nova bombs drop from kills', FIELD.width / 2, box.y + 214, 18, PALETTE.muted, 'center', 'normal');
  text(context, 'P pause · M mute · R restart', FIELD.width / 2, box.y + 242, 18, PALETTE.muted, 'center', 'normal');
  if (best > 0) text(context, `BEST ${formatScore(best)}`, FIELD.width / 2, box.y + 262, 22, PALETTE.gold);
  text(context, 'Press Enter or click to start', FIELD.width / 2, box.y + 326, 26, PALETTE.gold);
}

export function drawPausePanel(context) {
  const box = panel(context, 460, 210);
  text(context, 'PAUSED', FIELD.width / 2, box.y + 84, 44, PALETTE.text);
  text(context, 'Press P to resume · R to restart', FIELD.width / 2, box.y + 140, 21, PALETTE.muted, 'center', 'normal');
}

export function drawGameOverPanel(context, state, best) {
  const box = panel(context, 680, 400);
  text(context, 'GAME OVER', FIELD.width / 2, box.y + 84, 56, PALETTE.boss);
  text(context, 'FINAL SCORE', FIELD.width / 2, box.y + 128, 17, PALETTE.muted);
  text(context, formatScore(state.score), FIELD.width / 2, box.y + 196, 72, PALETTE.gold);
  text(
    context,
    `WAVE ${state.wave} REACHED   ·   ${state.kills} KILLS   ·   BEST COMBO x${state.maxMultiplier}`,
    FIELD.width / 2,
    box.y + 244,
    21,
    PALETTE.text,
  );
  text(context, `BEST ${formatScore(best)}`, FIELD.width / 2, box.y + 286, 22, PALETTE.muted);
  text(context, 'Press R or Enter to play again', FIELD.width / 2, box.y + 348, 25, PALETTE.gold);
}
