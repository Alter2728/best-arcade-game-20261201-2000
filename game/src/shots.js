// The screenshot scenes behind ?shot=cover|wave|boss|gameover. Each scene builds a real
// game state with the world's own spawners, then plays it forward with a simple
// autopilot (aim at the nearest prism, keep some distance, dodge incoming shots), so
// every frame is the actual game mid-action and the same seed gives the same frame.

import { STEP } from './config.js';
import { ENEMY_BOSS, ENEMY_CHASER, ENEMY_DASHER, ENEMY_MINI, ENEMY_SHOOTER, ENEMY_SPLITTER } from './enemies.js';
import { SCREEN_OVER, SCREEN_PLAY } from './render.js';
import { POWERUP_BOMB, POWERUP_SHIELD, POWERUP_TWIN } from './world.js';

function nearestEnemy(state) {
  let best = null;
  let bestDist = Infinity;
  for (const enemy of state.enemies) {
    const dist = Math.hypot(enemy.x - state.player.x, enemy.y - state.player.y);
    if (dist < bestDist) {
      bestDist = dist;
      best = enemy;
    }
  }
  return best;
}

function autopilotInput(state) {
  const player = state.player;
  const target = nearestEnemy(state);
  let moveX = 0;
  let moveY = 0;
  if (target !== null) {
    const dx = player.x - target.x;
    const dy = player.y - target.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist < 190) {
      moveX += (dx / dist) * 1.4;
      moveY += (dy / dist) * 1.4;
    }
    moveX += (-dy / dist) * 0.55;
    moveY += (dx / dist) * 0.55;
  }
  for (const bullet of state.enemyBullets) {
    const dx = player.x - bullet.x;
    const dy = player.y - bullet.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 110 && dist > 0) {
      moveX += (-bullet.vy / 255) * 1.2;
      moveY += (bullet.vx / 255) * 1.2;
    }
  }
  moveX += (640 - player.x) / 900;
  moveY += (420 - player.y) / 900;
  const length = Math.hypot(moveX, moveY) || 1;
  const aimX = target === null ? player.x + 120 : target.x + target.vx * 0.08;
  const aimY = target === null ? player.y : target.y + target.vy * 0.08;
  return { moveX: moveX / length, moveY: moveY / length, aimX, aimY, firing: true };
}

function playForward(world, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) world.step(STEP, autopilotInput(world.state));
}

function setRun(world, wave, score, lives, combo) {
  const state = world.state;
  world.reset();
  world.startAtWave(wave);
  state.score = score;
  state.lives = lives;
  state.combo = combo;
  state.comboT = 3.4;
  state.multiplier = Math.min(8, 1 + Math.floor(combo / 6));
  state.maxMultiplier = state.multiplier;
}

function stageCover(world) {
  setRun(world, 4, 18450, 3, 24);
  const state = world.state;
  state.player.x = 520;
  state.player.y = 440;
  world.spawnEnemyAt(ENEMY_CHASER, 300, 220);
  world.spawnEnemyAt(ENEMY_CHASER, 380, 300);
  world.spawnEnemyAt(ENEMY_CHASER, 760, 240);
  world.spawnEnemyAt(ENEMY_CHASER, 900, 360);
  world.spawnEnemyAt(ENEMY_CHASER, 240, 520);
  world.spawnEnemyAt(ENEMY_CHASER, 1020, 540);
  world.spawnEnemyAt(ENEMY_DASHER, 840, 180);
  world.spawnEnemyAt(ENEMY_DASHER, 210, 340);
  world.spawnEnemyAt(ENEMY_SHOOTER, 980, 220);
  world.spawnEnemyAt(ENEMY_SHOOTER, 180, 180);
  world.spawnEnemyAt(ENEMY_SPLITTER, 700, 540);
  world.spawnEnemyAt(ENEMY_CHASER, 480, 180);
  world.spawnEnemyAt(ENEMY_CHASER, 1100, 420);
  world.spawnEnemyAt(ENEMY_CHASER, 640, 620);
  world.spawnEnemyAt(ENEMY_MINI, 560, 260);
  world.spawnEnemyAt(ENEMY_MINI, 860, 470);
  world.spawnEnemyAt(ENEMY_DASHER, 420, 620);
  world.spawnPowerupAt(POWERUP_TWIN, 610, 380);
  playForward(world, 0.75);
  state.particles.burst(700, 430, '#2ee6a8', 22, 280);
  state.particles.floatText(700, 400, '+1250', '#ffd94d', 24);
  return { screen: SCREEN_PLAY, best: 18450 };
}

function stageWave(world) {
  setRun(world, 7, 42750, 2, 30);
  const state = world.state;
  state.player.x = 600;
  state.player.y = 420;
  state.player.twinT = 9;
  state.player.shield = true;
  const spots = [
    [ENEMY_CHASER, 260, 200], [ENEMY_CHASER, 360, 260], [ENEMY_CHASER, 820, 210],
    [ENEMY_CHASER, 940, 320], [ENEMY_CHASER, 220, 470], [ENEMY_CHASER, 1040, 500],
    [ENEMY_CHASER, 520, 180], [ENEMY_CHASER, 740, 600], [ENEMY_DASHER, 900, 170],
    [ENEMY_DASHER, 300, 600], [ENEMY_DASHER, 1080, 300], [ENEMY_SHOOTER, 1020, 200],
    [ENEMY_SHOOTER, 170, 260], [ENEMY_SPLITTER, 780, 520], [ENEMY_SPLITTER, 420, 560],
    [ENEMY_MINI, 660, 300], [ENEMY_MINI, 560, 560],
  ];
  for (const [type, x, y] of spots) world.spawnEnemyAt(type, x, y);
  world.spawnPowerupAt(POWERUP_BOMB, 700, 360);
  world.spawnPowerupAt(POWERUP_SHIELD, 480, 300);
  playForward(world, 1.0);
  state.particles.burst(820, 430, '#ff3d9a', 20, 260);
  state.particles.floatText(820, 402, 'CLOSE +900', '#ffd94d', 24);
  return { screen: SCREEN_PLAY, best: 42750 };
}

function stageBoss(world) {
  setRun(world, 5, 26800, 3, 12);
  const state = world.state;
  state.player.x = 560;
  state.player.y = 520;
  state.player.shield = true;
  const boss = world.spawnEnemyAt(ENEMY_BOSS, 640, 250);
  if (boss !== null) boss.hp = Math.round(boss.maxHp * 0.55);
  world.spawnEnemyAt(ENEMY_CHASER, 300, 300);
  world.spawnEnemyAt(ENEMY_CHASER, 980, 320);
  world.spawnEnemyAt(ENEMY_CHASER, 420, 200);
  world.spawnEnemyAt(ENEMY_SHOOTER, 1050, 220);
  playForward(world, 2.7);
  // Reframe for the shot: bring the ship back into the fight, refresh the escort, and
  // let the radial ring hang in the air around the warden.
  state.player.x = 470;
  state.player.y = 500;
  state.player.vx = 0;
  state.player.vy = 0;
  world.spawnEnemyAt(ENEMY_CHASER, 300, 360);
  world.spawnEnemyAt(ENEMY_CHASER, 1020, 460);
  world.spawnEnemyAt(ENEMY_DASHER, 880, 560);
  playForward(world, 0.4);
  const warden = state.enemies.find((enemy) => enemy.type === ENEMY_BOSS);
  if (warden) warden.hitFlash = 0;
  return { screen: SCREEN_PLAY, best: 26800 };
}

function stageGameOver(world) {
  setRun(world, 7, 48320, 0, 0);
  const state = world.state;
  state.kills = 96;
  state.maxMultiplier = 8;
  state.multiplier = 1;
  state.player.alive = false;
  state.over = true;
  world.spawnEnemyAt(ENEMY_CHASER, 340, 260);
  world.spawnEnemyAt(ENEMY_CHASER, 920, 300);
  world.spawnEnemyAt(ENEMY_DASHER, 780, 520);
  world.spawnEnemyAt(ENEMY_SHOOTER, 240, 500);
  state.particles.burst(state.player.x, state.player.y, '#37e0ff', 30, 300);
  const idle = { moveX: 0, moveY: 0, aimX: 640, aimY: 300, firing: false };
  for (let i = 0; i < 20; i += 1) world.step(STEP, idle);
  return { screen: SCREEN_OVER, best: 48320 };
}

/** Set `world` to the named scene and return the screen to draw over it. */
export function stageShot(name, world) {
  if (name === 'wave') return stageWave(world);
  if (name === 'boss') return stageBoss(world);
  if (name === 'gameover') return stageGameOver(world);
  return stageCover(world);
}
