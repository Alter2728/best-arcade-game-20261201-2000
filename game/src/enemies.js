// The prism swarm: five enemy kinds plus the boss. Each kind has one readable rule —
// chasers hunt you, dashers telegraph then lunge, shooters keep their distance and
// fire, splitters break into minis, and the Prism Warden fills the screen with rings
// of shots. Movement lives here; collisions and scoring live in world.js.

import { ARENA, ENEMY_BULLET, PALETTE } from './config.js';

export const ENEMY_CHASER = 'chaser';
export const ENEMY_MINI = 'mini';
export const ENEMY_DASHER = 'dasher';
export const ENEMY_SHOOTER = 'shooter';
export const ENEMY_SPLITTER = 'splitter';
export const ENEMY_BOSS = 'boss';

const STATS = {
  chaser: { radius: 17, hp: 1, score: 100, color: PALETTE.chaser },
  mini: { radius: 11, hp: 1, score: 50, color: PALETTE.mini },
  dasher: { radius: 16, hp: 2, score: 150, color: PALETTE.dasher },
  shooter: { radius: 19, hp: 3, score: 200, color: PALETTE.shooter },
  splitter: { radius: 23, hp: 3, score: 250, color: PALETTE.splitter },
  boss: { radius: 54, hp: 70, score: 3000, color: PALETTE.boss },
};

export function enemyColor(type) {
  return STATS[type].color;
}

export function enemyScore(type) {
  return STATS[type].score;
}

/** A fresh enemy of `type` at (x, y); later waves make chasers tougher and faster. */
export function createEnemy(type, x, y, wave, random) {
  const stats = STATS[type];
  let hp = stats.hp;
  if (type === ENEMY_CHASER && wave >= 6) hp = 2;
  if (type === ENEMY_BOSS) hp = 70 + Math.floor(wave / 5 - 1) * 45;
  return {
    type,
    x,
    y,
    vx: 0,
    vy: 0,
    radius: stats.radius,
    hp,
    maxHp: hp,
    angle: random() * Math.PI * 2,
    spin: (random() - 0.5) * 2,
    age: 0,
    spawnT: 0.35,
    hitFlash: 0,
    state: 'approach',
    stateT: 0,
    dashX: 0,
    dashY: 0,
    fireT: 1 + random() * 1.4,
    burstT: 2.4,
    summonT: 5,
    wobble: random() * Math.PI * 2,
  };
}

function clampToArena(enemy) {
  enemy.x = Math.min(ARENA.right - enemy.radius, Math.max(ARENA.left + enemy.radius, enemy.x));
  enemy.y = Math.min(ARENA.bottom - enemy.radius, Math.max(ARENA.top + enemy.radius, enemy.y));
}

function steerToward(enemy, targetX, targetY, speed, dt, turn = 1) {
  const dx = targetX - enemy.x;
  const dy = targetY - enemy.y;
  const distance = Math.hypot(dx, dy) || 1;
  const wantX = (dx / distance) * speed;
  const wantY = (dy / distance) * speed;
  const blend = Math.min(1, dt * 3.2 * turn);
  enemy.vx += (wantX - enemy.vx) * blend;
  enemy.vy += (wantY - enemy.vy) * blend;
}

/**
 * Advance one enemy. `hooks` supplies fireEnemyBullet(x, y, angle) and
 * summonEnemy(type, x, y) so this file never touches the world's arrays.
 */
export function updateEnemy(enemy, dt, player, wave, hooks) {
  enemy.age += dt;
  if (enemy.spawnT > 0) enemy.spawnT -= dt;
  if (enemy.hitFlash > 0) enemy.hitFlash -= dt;
  enemy.wobble += dt * 3;
  const toPlayerX = player.x - enemy.x;
  const toPlayerY = player.y - enemy.y;
  const distance = Math.hypot(toPlayerX, toPlayerY) || 1;
  const playerAngle = Math.atan2(toPlayerY, toPlayerX);

  if (enemy.type === ENEMY_CHASER || enemy.type === ENEMY_MINI) {
    const speed = enemy.type === ENEMY_MINI ? 215 : Math.min(205, 108 + wave * 7);
    steerToward(enemy, player.x, player.y, speed, dt);
    enemy.angle = Math.atan2(enemy.vy, enemy.vx);
  } else if (enemy.type === ENEMY_SPLITTER) {
    const wobbleX = Math.cos(enemy.wobble) * 26;
    const wobbleY = Math.sin(enemy.wobble * 1.3) * 26;
    steerToward(enemy, player.x + wobbleX, player.y + wobbleY, 82, dt);
    enemy.angle += enemy.spin * dt;
  } else if (enemy.type === ENEMY_DASHER) {
    enemy.stateT -= dt;
    if (enemy.state === 'approach') {
      steerToward(enemy, player.x, player.y, 118, dt);
      enemy.angle = playerAngle;
      if (distance < 330 && enemy.stateT <= 0) {
        enemy.state = 'telegraph';
        enemy.stateT = 0.55;
        enemy.dashX = toPlayerX / distance;
        enemy.dashY = toPlayerY / distance;
      }
    } else if (enemy.state === 'telegraph') {
      enemy.vx *= Math.max(0, 1 - dt * 8);
      enemy.vy *= Math.max(0, 1 - dt * 8);
      enemy.dashX = toPlayerX / distance;
      enemy.dashY = toPlayerY / distance;
      enemy.angle = Math.atan2(enemy.dashY, enemy.dashX);
      if (enemy.stateT <= 0) {
        enemy.state = 'dash';
        enemy.stateT = 0.34;
        enemy.vx = enemy.dashX * 560;
        enemy.vy = enemy.dashY * 560;
      }
    } else if (enemy.state === 'dash') {
      if (enemy.stateT <= 0) {
        enemy.state = 'approach';
        enemy.stateT = 0.9;
      }
    }
  } else if (enemy.type === ENEMY_SHOOTER) {
    const wanted = 265;
    const radial = distance > wanted + 30 ? 1 : distance < wanted - 30 ? -1 : 0;
    const strafe = Math.sin(enemy.wobble * 0.6) * 55;
    const wantX = (toPlayerX / distance) * radial * 105 + (-toPlayerY / distance) * strafe;
    const wantY = (toPlayerY / distance) * radial * 105 + (toPlayerX / distance) * strafe;
    const blend = Math.min(1, dt * 3);
    enemy.vx += (wantX - enemy.vx) * blend;
    enemy.vy += (wantY - enemy.vy) * blend;
    enemy.angle += enemy.spin * dt * 0.7;
    enemy.fireT -= dt;
    if (enemy.fireT <= 0 && enemy.spawnT <= 0) {
      enemy.fireT = Math.max(1.5, 2.3 - wave * 0.06);
      hooks.fireEnemyBullet(enemy.x, enemy.y, playerAngle);
    }
  } else if (enemy.type === ENEMY_BOSS) {
    const anchorX = 640 + Math.sin(enemy.age * 0.45) * 300;
    const anchorY = 250 + Math.sin(enemy.age * 0.9) * 70;
    steerToward(enemy, anchorX, anchorY, 95, dt, 0.7);
    enemy.angle += dt * 0.5;
    const enraged = enemy.hp <= enemy.maxHp / 2;
    enemy.burstT -= dt;
    if (enemy.burstT <= 0 && enemy.spawnT <= 0) {
      enemy.burstT = enraged ? 2.1 : 2.9;
      const shots = enraged ? 16 : 12;
      for (let i = 0; i < shots; i += 1) {
        hooks.fireEnemyBullet(enemy.x, enemy.y, (i / shots) * Math.PI * 2 + enemy.age);
      }
    }
    enemy.fireT -= dt;
    if (enemy.fireT <= 0 && enemy.spawnT <= 0) {
      enemy.fireT = enraged ? 1.2 : 1.7;
      hooks.fireEnemyBullet(enemy.x, enemy.y, playerAngle - 0.14);
      hooks.fireEnemyBullet(enemy.x, enemy.y, playerAngle);
      hooks.fireEnemyBullet(enemy.x, enemy.y, playerAngle + 0.14);
    }
    enemy.summonT -= dt;
    if (enemy.summonT <= 0 && enemy.spawnT <= 0) {
      enemy.summonT = 6;
      hooks.summonEnemy(ENEMY_CHASER, enemy.x - 70, enemy.y + 40);
      hooks.summonEnemy(ENEMY_CHASER, enemy.x + 70, enemy.y + 40);
    }
  }

  enemy.x += enemy.vx * dt;
  enemy.y += enemy.vy * dt;
  clampToArena(enemy);
}

export function enemyBulletVelocity(angle) {
  return { vx: Math.cos(angle) * ENEMY_BULLET.speed, vy: Math.sin(angle) * ENEMY_BULLET.speed };
}
