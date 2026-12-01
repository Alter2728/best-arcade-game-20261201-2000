// Drawing only: the world's state and the current screen in, pixels out. Every sprite
// is a bold canvas shape with a white outline so it stays readable at small sizes;
// there are no image assets. The 1280x720 field is scaled to fit the window.

import { ARENA, FIELD, FONT, PALETTE } from './config.js';
import { ENEMY_BOSS, ENEMY_CHASER, ENEMY_DASHER, ENEMY_MINI, ENEMY_SHOOTER, ENEMY_SPLITTER, enemyColor } from './enemies.js';
import { drawBossBar, drawGameOverPanel, drawHud, drawPausePanel, drawTitlePanel, drawWaveBanner } from './hud.js';
import { createRandom } from './random.js';
import { POWERUP_BOMB, POWERUP_LIFE, POWERUP_SHIELD, POWERUP_TWIN } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function polygon(context, x, y, radius, sides, rotation) {
  context.beginPath();
  for (let i = 0; i < sides; i += 1) {
    const angle = rotation + (i / sides) * Math.PI * 2;
    const px = x + Math.cos(angle) * radius;
    const py = y + Math.sin(angle) * radius;
    if (i === 0) context.moveTo(px, py);
    else context.lineTo(px, py);
  }
  context.closePath();
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const starRandom = createRandom(4242);
  const stars = [];
  for (let i = 0; i < 130; i += 1) {
    stars.push({ x: starRandom() * FIELD.width, y: starRandom() * FIELD.height, size: 1 + starRandom() * 2, alpha: 0.15 + starRandom() * 0.4 });
  }

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
    view.scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    view.x = (canvas.width - FIELD.width * view.scale) / 2;
    view.y = (canvas.height - FIELD.height * view.scale) / 2;
  }

  function toField(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const px = ((clientX - rect.left) / rect.width) * canvas.width;
    const py = ((clientY - rect.top) / rect.height) * canvas.height;
    return { x: (px - view.x) / view.scale, y: (py - view.y) / view.scale };
  }

  function drawArena() {
    context.fillStyle = PALETTE.arena;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = '#ffffff';
    for (const star of stars) {
      context.globalAlpha = star.alpha;
      context.fillRect(star.x, star.y, star.size, star.size);
    }
    context.globalAlpha = 1;
    context.strokeStyle = PALETTE.grid;
    context.lineWidth = 1;
    context.beginPath();
    for (let x = ARENA.left; x <= ARENA.right; x += 64) {
      context.moveTo(x, ARENA.top);
      context.lineTo(x, ARENA.bottom);
    }
    for (let y = ARENA.top; y <= ARENA.bottom; y += 64) {
      context.moveTo(ARENA.left, y);
      context.lineTo(ARENA.right, y);
    }
    context.stroke();
    context.strokeStyle = PALETTE.border;
    context.lineWidth = 3;
    context.beginPath();
    context.roundRect(ARENA.left - 6, ARENA.top - 6, ARENA.right - ARENA.left + 12, ARENA.bottom - ARENA.top + 12, 14);
    context.stroke();
  }

  function drawPowerup(powerup) {
    if (powerup.life < 3 && Math.floor(powerup.life * 6) % 2 === 0) return;
    const scale = 1 + Math.sin(powerup.pulse) * 0.12;
    const radius = 15 * scale;
    context.save();
    context.translate(powerup.x, powerup.y);
    if (powerup.type === POWERUP_SHIELD) {
      context.strokeStyle = PALETTE.shield;
      context.lineWidth = 4;
      context.beginPath();
      context.arc(0, 0, radius, 0, Math.PI * 2);
      context.stroke();
      context.fillStyle = PALETTE.shield;
      context.beginPath();
      context.arc(0, 0, 5, 0, Math.PI * 2);
      context.fill();
    } else if (powerup.type === POWERUP_TWIN) {
      context.fillStyle = PALETTE.twin;
      polygon(context, -7, 0, 9, 3, -Math.PI / 2);
      context.fill();
      polygon(context, 7, 0, 9, 3, -Math.PI / 2);
      context.fill();
    } else if (powerup.type === POWERUP_BOMB) {
      context.fillStyle = PALETTE.bomb;
      polygon(context, 0, 0, radius, 8, powerup.pulse * 0.4);
      context.fill();
      context.fillStyle = '#ffffff';
      context.beginPath();
      context.arc(0, 0, 5, 0, Math.PI * 2);
      context.fill();
    } else if (powerup.type === POWERUP_LIFE) {
      context.fillStyle = PALETTE.life;
      context.beginPath();
      context.moveTo(0, -radius);
      context.lineTo(radius * 0.55, radius * 0.7);
      context.lineTo(0, radius * 0.3);
      context.lineTo(-radius * 0.55, radius * 0.7);
      context.closePath();
      context.fill();
    }
    context.restore();
  }

  function drawEnemy(enemy) {
    const scale = enemy.spawnT > 0 ? 1 - enemy.spawnT / 0.35 : 1;
    const radius = enemy.radius * Math.max(0.2, scale);
    const color = enemy.hitFlash > 0 ? '#ffffff' : enemyColor(enemy.type);
    context.save();
    context.translate(enemy.x, enemy.y);
    context.fillStyle = color;
    context.strokeStyle = '#ffffff';
    context.lineWidth = 2.5;
    if (enemy.type === ENEMY_CHASER || enemy.type === ENEMY_MINI) {
      context.rotate(enemy.angle);
      context.beginPath();
      context.moveTo(radius * 1.25, 0);
      context.lineTo(-radius, radius * 0.85);
      context.lineTo(-radius * 0.45, 0);
      context.lineTo(-radius, -radius * 0.85);
      context.closePath();
      context.fill();
      context.stroke();
      context.fillStyle = '#ffffff';
      context.beginPath();
      context.arc(0, 0, radius * 0.28, 0, Math.PI * 2);
      context.fill();
    } else if (enemy.type === ENEMY_DASHER) {
      if (enemy.state === 'telegraph') {
        context.strokeStyle = 'rgba(255,148,48,0.55)';
        context.lineWidth = 3;
        context.beginPath();
        context.moveTo(0, 0);
        context.lineTo(enemy.dashX * 165, enemy.dashY * 165);
        context.stroke();
        context.strokeStyle = '#ffffff';
        context.lineWidth = 2.5;
      }
      context.rotate(enemy.angle);
      context.beginPath();
      context.moveTo(radius * 1.35, 0);
      context.lineTo(0, radius * 0.8);
      context.lineTo(-radius * 1.1, 0);
      context.lineTo(0, -radius * 0.8);
      context.closePath();
      context.fill();
      context.stroke();
    } else if (enemy.type === ENEMY_SHOOTER) {
      polygon(context, 0, 0, radius, 4, enemy.angle);
      context.fill();
      context.stroke();
      context.fillStyle = '#ffffff';
      context.beginPath();
      context.arc(0, 0, radius * 0.34, 0, Math.PI * 2);
      context.fill();
    } else if (enemy.type === ENEMY_SPLITTER) {
      polygon(context, 0, 0, radius, 6, enemy.angle);
      context.fill();
      context.stroke();
      context.strokeStyle = 'rgba(255,255,255,0.8)';
      context.lineWidth = 2;
      polygon(context, 0, 0, radius * 0.55, 3, -enemy.angle);
      context.stroke();
    } else if (enemy.type === ENEMY_BOSS) {
      polygon(context, 0, 0, radius, 8, enemy.angle);
      context.fill();
      context.stroke();
      context.strokeStyle = 'rgba(255,255,255,0.75)';
      context.lineWidth = 3;
      context.beginPath();
      context.arc(0, 0, radius * 1.22, enemy.angle, enemy.angle + Math.PI * 1.3);
      context.stroke();
      context.beginPath();
      context.arc(0, 0, radius * 1.22, enemy.angle + Math.PI, enemy.angle + Math.PI * 2.3);
      context.stroke();
      context.fillStyle = '#ffffff';
      context.beginPath();
      context.arc(0, 0, radius * 0.3 + Math.sin(enemy.age * 5) * 3, 0, Math.PI * 2);
      context.fill();
    }
    context.restore();
    if ((enemy.type === ENEMY_SHOOTER || enemy.type === ENEMY_SPLITTER || enemy.type === ENEMY_DASHER) && enemy.hp < enemy.maxHp) {
      const width = enemy.radius * 2;
      context.fillStyle = 'rgba(255,255,255,0.25)';
      context.fillRect(enemy.x - width / 2, enemy.y - enemy.radius - 12, width, 5);
      context.fillStyle = '#ffffff';
      context.fillRect(enemy.x - width / 2, enemy.y - enemy.radius - 12, width * (enemy.hp / enemy.maxHp), 5);
    }
  }

  function drawPlayer(state) {
    const player = state.player;
    if (!player.alive) return;
    if (player.invulnerable > 0 && Math.floor(player.invulnerable * 12) % 2 === 0) context.globalAlpha = 0.35;
    context.save();
    context.translate(player.x, player.y);
    if (player.shield) {
      context.strokeStyle = PALETTE.shield;
      context.lineWidth = 3;
      context.globalAlpha *= 0.85;
      context.beginPath();
      context.arc(0, 0, player.radius + 11, 0, Math.PI * 2);
      context.stroke();
      context.globalAlpha = player.invulnerable > 0 && Math.floor(player.invulnerable * 12) % 2 === 0 ? 0.35 : 1;
    }
    context.rotate(player.angle);
    if (player.thrust > 0.1) {
      context.fillStyle = PALETTE.bomb;
      context.beginPath();
      context.moveTo(-player.radius, 5);
      context.lineTo(-player.radius - 10 - player.thrust * 10, 0);
      context.lineTo(-player.radius, -5);
      context.closePath();
      context.fill();
    }
    context.fillStyle = PALETTE.player;
    context.strokeStyle = '#ffffff';
    context.lineWidth = 2.5;
    context.beginPath();
    context.moveTo(player.radius * 1.5, 0);
    context.lineTo(-player.radius * 0.7, player.radius * 1.05);
    context.lineTo(-player.radius * 0.25, 0);
    context.lineTo(-player.radius * 0.7, -player.radius * 1.05);
    context.closePath();
    context.fill();
    context.stroke();
    context.fillStyle = PALETTE.playerCore;
    context.beginPath();
    context.arc(2, 0, 5.5, 0, Math.PI * 2);
    context.fill();
    context.restore();
    context.globalAlpha = 1;
  }

  function drawCrosshair(state) {
    context.strokeStyle = 'rgba(255,255,255,0.85)';
    context.lineWidth = 2;
    context.beginPath();
    context.arc(state.aimX, state.aimY, 11, 0, Math.PI * 2);
    context.stroke();
    context.beginPath();
    context.moveTo(state.aimX - 16, state.aimY);
    context.lineTo(state.aimX - 5, state.aimY);
    context.moveTo(state.aimX + 5, state.aimY);
    context.lineTo(state.aimX + 16, state.aimY);
    context.moveTo(state.aimX, state.aimY - 16);
    context.lineTo(state.aimX, state.aimY - 5);
    context.moveTo(state.aimX, state.aimY + 5);
    context.lineTo(state.aimX, state.aimY + 16);
    context.stroke();
  }

  function drawField(state, screen) {
    drawArena();
    for (const powerup of state.powerups) drawPowerup(powerup);
    context.fillStyle = PALETTE.enemyBullet;
    context.strokeStyle = '#ffffff';
    context.lineWidth = 1.5;
    for (const bullet of state.enemyBullets) {
      context.beginPath();
      context.arc(bullet.x, bullet.y, bullet.radius, 0, Math.PI * 2);
      context.fill();
      context.stroke();
    }
    for (const enemy of state.enemies) drawEnemy(enemy);
    context.strokeStyle = PALETTE.bullet;
    context.lineWidth = 6;
    context.lineCap = 'round';
    context.beginPath();
    for (const bullet of state.bullets) {
      context.moveTo(bullet.x - bullet.vx * 0.02, bullet.y - bullet.vy * 0.02);
      context.lineTo(bullet.x, bullet.y);
    }
    context.stroke();
    context.fillStyle = '#ffffff';
    for (const bullet of state.bullets) {
      context.beginPath();
      context.arc(bullet.x, bullet.y, 2.6, 0, Math.PI * 2);
      context.fill();
    }
    drawPlayer(state);
    state.particles.draw(context, FONT);
    if (screen === SCREEN_PLAY) drawCrosshair(state);
    if (state.flash > 0) {
      context.fillStyle = `rgba(255,200,120,${Math.min(0.5, state.flash)})`;
      context.fillRect(0, 0, FIELD.width, FIELD.height);
    }
  }

  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    const shakeX = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;
    const shakeY = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;
    context.setTransform(view.scale, 0, 0, view.scale, view.x + shakeX * view.scale, view.y + shakeY * view.scale);
    drawField(state, screen);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    if (screen === SCREEN_TITLE) {
      drawTitlePanel(context, state, best);
      return;
    }
    drawHud(context, state);
    drawBossBar(context, state);
    drawWaveBanner(context, state);
    if (screen === SCREEN_PAUSED) drawPausePanel(context);
    else if (screen === SCREEN_OVER) drawGameOverPanel(context, state, best);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, toField };
}
