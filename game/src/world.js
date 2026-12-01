// The rules and state, with no drawing in it: spawning, collisions, score, combo,
// power-ups and wave flow. step() advances one fixed step and returns the sound-worthy
// events as strings, so the caller can react without the world knowing about audio.

import { ARENA, COMBO, PALETTE, PLAYER, POWERUP, WAVE } from './config.js';
import {
  ENEMY_BOSS,
  ENEMY_MINI,
  ENEMY_SPLITTER,
  createEnemy,
  enemyBulletVelocity,
  enemyColor,
  enemyScore,
  updateEnemy,
} from './enemies.js';
import { createParticles } from './particles.js';
import { createPlayer, resetPlayer, updatePlayer } from './player.js';
import { randomPick, randomRange } from './random.js';
import { buildWaveQueue, edgeSpawnPoint, isBossWave, spawnInterval } from './waves.js';

export const POWERUP_SHIELD = 'shield';
export const POWERUP_TWIN = 'twin';
export const POWERUP_BOMB = 'bomb';
export const POWERUP_LIFE = 'life';

const MAX_ENEMIES = 64;

export function createWorld(random) {
  const player = createPlayer();
  const particles = createParticles(random);
  const state = {
    player,
    particles,
    enemies: [],
    bullets: [],
    enemyBullets: [],
    powerups: [],
    score: 0,
    lives: PLAYER.startLives,
    wave: 1,
    combo: 0,
    comboT: 0,
    multiplier: 1,
    maxMultiplier: 1,
    kills: 0,
    time: 0,
    phase: 'banner',
    bannerT: WAVE.bannerSeconds,
    spawnQueue: [],
    spawnT: 0,
    shake: 0,
    flash: 0,
    aimX: 640,
    aimY: 300,
    attract: false,
    over: false,
  };
  const events = [];

  function fireBullet(x, y, angle) {
    state.bullets.push({
      x,
      y,
      vx: Math.cos(angle) * PLAYER.bulletSpeed,
      vy: Math.sin(angle) * PLAYER.bulletSpeed,
      radius: PLAYER.bulletRadius,
      life: 1.1,
    });
  }

  function fireEnemyBullet(x, y, angle) {
    const velocity = enemyBulletVelocity(angle);
    state.enemyBullets.push({ x, y, vx: velocity.vx, vy: velocity.vy, radius: 6, life: 6 });
  }

  function spawnEnemyAt(type, x, y) {
    if (state.enemies.length >= MAX_ENEMIES) return null;
    const enemy = createEnemy(type, x, y, state.wave, random);
    state.enemies.push(enemy);
    particles.ring(x, y, enemy.radius + 16, enemyColor(type));
    return enemy;
  }

  function spawnPowerupAt(type, x, y) {
    state.powerups.push({
      type,
      x,
      y,
      vx: randomRange(random, -25, 25),
      vy: randomRange(random, -25, 25),
      life: POWERUP.lifetime,
      pulse: random() * Math.PI * 2,
    });
  }

  function maybeDropPowerup(x, y) {
    if (random() > POWERUP.dropChance) return;
    const kinds = [POWERUP_SHIELD, POWERUP_TWIN, POWERUP_BOMB];
    if (state.lives < PLAYER.maxLives && random() < 0.18) kinds.push(POWERUP_LIFE);
    spawnPowerupAt(randomPick(random, kinds), x, y);
  }

  function refreshMultiplier() {
    state.multiplier = Math.min(COMBO.maxMultiplier, 1 + Math.floor(state.combo / COMBO.perMultiplier));
    if (state.multiplier > state.maxMultiplier) state.maxMultiplier = state.multiplier;
  }

  function killEnemy(enemy, awardScore = true) {
    enemy.hp = 0;
    particles.burst(enemy.x, enemy.y, enemyColor(enemy.type), enemy.type === ENEMY_BOSS ? 90 : 18, enemy.type === ENEMY_BOSS ? 340 : 250);
    particles.ring(enemy.x, enemy.y, enemy.radius + 30, enemyColor(enemy.type));
    if (enemy.type === ENEMY_SPLITTER) {
      spawnEnemyAt(ENEMY_MINI, enemy.x - 14, enemy.y);
      spawnEnemyAt(ENEMY_MINI, enemy.x + 14, enemy.y);
    }
    if (!awardScore) return;
    state.kills += 1;
    state.combo += 1;
    state.comboT = COMBO.window;
    refreshMultiplier();
    const distance = Math.hypot(enemy.x - player.x, enemy.y - player.y);
    const close = distance < COMBO.closeRange;
    let points = enemyScore(enemy.type) * state.multiplier;
    if (close) points = Math.round(points * (1 + COMBO.closeBonus));
    state.score += points;
    particles.floatText(enemy.x, enemy.y - enemy.radius - 6, close ? `CLOSE +${points}` : `+${points}`, close ? PALETTE.gold : PALETTE.text, close ? 24 : 20);
    if (enemy.type !== ENEMY_MINI) maybeDropPowerup(enemy.x, enemy.y);
    events.push(enemy.type === ENEMY_BOSS ? 'explosion-big' : 'explosion');
  }

  function damagePlayer() {
    if (state.attract || !player.alive || player.invulnerable > 0) return;
    if (player.shield) {
      player.shield = false;
      player.invulnerable = 1.2;
      particles.ring(player.x, player.y, 60, PALETTE.shield);
      particles.floatText(player.x, player.y - 34, 'SHIELD DOWN', PALETTE.shield, 22);
      events.push('shield-down');
      return;
    }
    state.lives -= 1;
    state.combo = 0;
    state.comboT = 0;
    refreshMultiplier();
    player.invulnerable = PLAYER.invulnerable;
    state.shake = Math.min(16, state.shake + 11);
    particles.burst(player.x, player.y, PALETTE.player, 26, 300);
    events.push('hit');
    if (state.lives <= 0) {
      player.alive = false;
      state.over = true;
      state.shake = 20;
      particles.burst(player.x, player.y, PALETTE.player, 80, 380);
      particles.burst(player.x, player.y, '#ffffff', 40, 260);
      particles.ring(player.x, player.y, 150, PALETTE.player);
      events.push('game-over');
    }
  }

  function applyPowerup(powerup) {
    events.push('powerup');
    if (powerup.type === POWERUP_SHIELD) {
      player.shield = true;
      particles.floatText(player.x, player.y - 36, 'SHIELD UP', PALETTE.shield, 24);
    } else if (powerup.type === POWERUP_TWIN) {
      player.twinT = PLAYER.twinSeconds;
      particles.floatText(player.x, player.y - 36, 'TWIN SHOT', PALETTE.twin, 24);
    } else if (powerup.type === POWERUP_LIFE) {
      state.lives = Math.min(PLAYER.maxLives, state.lives + 1);
      particles.floatText(player.x, player.y - 36, '+1 LIFE', PALETTE.life, 24);
    } else if (powerup.type === POWERUP_BOMB) {
      state.flash = 0.55;
      state.shake = Math.min(18, state.shake + 12);
      particles.ring(player.x, player.y, 620, PALETTE.bomb);
      particles.floatText(player.x, player.y - 40, 'NOVA BOMB', PALETTE.bomb, 28);
      events.push('bomb');
      for (const enemy of state.enemies) {
        if (enemy.hp <= 0) continue;
        if (enemy.type === ENEMY_BOSS) enemy.hp -= 14;
        else killEnemy(enemy);
      }
      state.enemyBullets.length = 0;
    }
  }

  function beginWave(wave) {
    state.wave = wave;
    state.phase = 'banner';
    state.bannerT = WAVE.bannerSeconds;
    state.spawnQueue = buildWaveQueue(wave, random);
    state.spawnT = 0.4;
    if (isBossWave(wave)) events.push('boss-alarm');
  }

  function reset() {
    resetPlayer(player);
    particles.clear();
    state.enemies.length = 0;
    state.bullets.length = 0;
    state.enemyBullets.length = 0;
    state.powerups.length = 0;
    state.score = 0;
    state.lives = PLAYER.startLives;
    state.combo = 0;
    state.comboT = 0;
    state.multiplier = 1;
    state.maxMultiplier = 1;
    state.kills = 0;
    state.time = 0;
    state.shake = 0;
    state.flash = 0;
    state.over = false;
    state.attract = false;
    beginWave(1);
  }

  /** Jump straight to a wave with its banner skipped (used by the screenshot scenes). */
  function startAtWave(wave) {
    state.wave = wave;
    state.phase = 'fighting';
    state.bannerT = 0;
    state.spawnQueue = [];
    state.spawnT = 0;
  }

  function updateSpawning(dt) {
    if (state.phase === 'banner') {
      state.bannerT -= dt;
      if (state.bannerT <= 0) state.phase = 'fighting';
      return;
    }
    if (state.spawnQueue.length === 0) return;
    state.spawnT -= dt;
    if (state.spawnT > 0) return;
    state.spawnT = spawnInterval(state.wave);
    const type = state.spawnQueue.shift();
    if (type === ENEMY_BOSS) spawnEnemyAt(type, 640, ARENA.top + 120);
    else {
      const point = edgeSpawnPoint(random, player);
      spawnEnemyAt(type, point.x, point.y);
    }
  }

  function separateEnemies(dt) {
    const list = state.enemies;
    for (let i = 0; i < list.length; i += 1) {
      for (let j = i + 1; j < list.length; j += 1) {
        const a = list[i];
        const b = list[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const min = a.radius + b.radius;
        const distSq = dx * dx + dy * dy;
        if (distSq === 0 || distSq >= min * min) continue;
        const dist = Math.sqrt(distSq);
        const push = ((min - dist) / dist) * 0.5 * Math.min(1, dt * 10);
        if (a.type !== ENEMY_BOSS) {
          a.x -= dx * push;
          a.y -= dy * push;
        }
        if (b.type !== ENEMY_BOSS) {
          b.x += dx * push;
          b.y += dy * push;
        }
      }
    }
  }

  function step(dt, input) {
    events.length = 0;
    state.time += dt;
    state.aimX = input.aimX;
    state.aimY = input.aimY;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 30);
    if (state.flash > 0) state.flash = Math.max(0, state.flash - dt * 1.8);
    if (state.comboT > 0) {
      state.comboT -= dt;
      if (state.comboT <= 0 && state.combo > 0) {
        state.combo = 0;
        refreshMultiplier();
      }
    }

    if (!state.attract) updateSpawning(dt);
    if (updatePlayer(player, dt, input, fireBullet)) events.push('shoot');
    if (player.alive && player.thrust > 0.25 && random() < 0.6) {
      particles.trail(player.x - Math.cos(player.angle) * 14, player.y - Math.sin(player.angle) * 14, PALETTE.player);
    }

    const hooks = { fireEnemyBullet, summonEnemy: spawnEnemyAt };
    for (const enemy of state.enemies) {
      if (enemy.hp > 0) updateEnemy(enemy, dt, player, state.wave, hooks);
    }
    separateEnemies(dt);

    // Player bullets against enemies.
    for (const bullet of state.bullets) {
      bullet.x += bullet.vx * dt;
      bullet.y += bullet.vy * dt;
      bullet.life -= dt;
      if (bullet.x < ARENA.left || bullet.x > ARENA.right || bullet.y < ARENA.top || bullet.y > ARENA.bottom) bullet.life = 0;
      if (bullet.life <= 0) continue;
      for (const enemy of state.enemies) {
        if (enemy.hp <= 0 || enemy.spawnT > 0.15) continue;
        const dx = enemy.x - bullet.x;
        const dy = enemy.y - bullet.y;
        const reach = enemy.radius + bullet.radius;
        if (dx * dx + dy * dy > reach * reach) continue;
        bullet.life = 0;
        enemy.hp -= 1;
        enemy.hitFlash = 0.09;
        if (enemy.type !== ENEMY_BOSS) {
          enemy.vx += bullet.vx * 0.06;
          enemy.vy += bullet.vy * 0.06;
        }
        particles.burst(bullet.x, bullet.y, enemyColor(enemy.type), 4, 140, 3);
        if (enemy.hp <= 0) killEnemy(enemy);
        break;
      }
    }
    state.bullets = state.bullets.filter((bullet) => bullet.life > 0);

    // Enemy bullets against the player.
    for (const bullet of state.enemyBullets) {
      bullet.x += bullet.vx * dt;
      bullet.y += bullet.vy * dt;
      bullet.life -= dt;
      if (bullet.x < ARENA.left || bullet.x > ARENA.right || bullet.y < ARENA.top || bullet.y > ARENA.bottom) bullet.life = 0;
      if (bullet.life <= 0 || !player.alive) continue;
      const dx = player.x - bullet.x;
      const dy = player.y - bullet.y;
      const reach = player.radius + bullet.radius - 3;
      if (dx * dx + dy * dy <= reach * reach) {
        bullet.life = 0;
        damagePlayer();
      }
    }
    state.enemyBullets = state.enemyBullets.filter((bullet) => bullet.life > 0);

    // Enemy bodies against the player: the reason for every death is visible contact.
    if (player.alive) {
      for (const enemy of state.enemies) {
        if (enemy.hp <= 0 || enemy.spawnT > 0.15) continue;
        const dx = player.x - enemy.x;
        const dy = player.y - enemy.y;
        const reach = player.radius + enemy.radius - 4;
        if (dx * dx + dy * dy > reach * reach) continue;
        if (enemy.type === ENEMY_BOSS) {
          damagePlayer();
          player.x += (dx >= 0 ? 1 : -1) * 30;
        } else {
          killEnemy(enemy, false);
          damagePlayer();
        }
      }
    }
    state.enemies = state.enemies.filter((enemy) => enemy.hp > 0);

    // Power-ups drift, expire, and apply on pickup.
    for (const powerup of state.powerups) {
      powerup.life -= dt;
      powerup.pulse += dt * 5;
      powerup.x += powerup.vx * dt;
      powerup.y += powerup.vy * dt;
      powerup.vx *= Math.max(0, 1 - dt * 1.5);
      powerup.vy *= Math.max(0, 1 - dt * 1.5);
      if (powerup.life <= 0 || !player.alive) continue;
      const dx = player.x - powerup.x;
      const dy = player.y - powerup.y;
      if (dx * dx + dy * dy <= (player.radius + POWERUP.radius + 6) ** 2) {
        powerup.life = 0;
        applyPowerup(powerup);
      }
    }
    state.powerups = state.powerups.filter((powerup) => powerup.life > 0);

    particles.update(dt);

    // Wave cleared: bank the bonus and roll into the next banner.
    if (
      !state.attract &&
      player.alive &&
      state.phase === 'fighting' &&
      state.spawnQueue.length === 0 &&
      state.enemies.length === 0
    ) {
      const bonus = WAVE.clearBonusPerWave * state.wave;
      state.score += bonus;
      particles.floatText(640, 330, `WAVE CLEAR +${bonus}`, PALETTE.gold, 30);
      events.push('wave-clear');
      beginWave(state.wave + 1);
    }
    return events;
  }

  reset();
  return { state, reset, step, startAtWave, spawnEnemyAt, spawnPowerupAt };
}
