// The player's prism ship: movement, aiming and firing. Velocity answers the keys in
// the same frame (a short smoothing only takes the edge off), so dodging feels exact.

import { ARENA, PLAYER } from './config.js';

export function createPlayer() {
  return {
    x: 640,
    y: 430,
    vx: 0,
    vy: 0,
    radius: PLAYER.radius,
    angle: -Math.PI / 2,
    fireT: 0,
    invulnerable: 0,
    shield: false,
    twinT: 0,
    alive: true,
    thrust: 0,
  };
}

export function resetPlayer(player) {
  player.x = 640;
  player.y = 430;
  player.vx = 0;
  player.vy = 0;
  player.angle = -Math.PI / 2;
  player.fireT = 0;
  player.invulnerable = 0;
  player.shield = false;
  player.twinT = 0;
  player.alive = true;
  player.thrust = 0;
}

/**
 * Advance the ship. `input` is { moveX, moveY, aimX, aimY, firing }.
 * `fireBullet(x, y, angle)` spawns one shot; returns true when a shot was fired.
 */
export function updatePlayer(player, dt, input, fireBullet) {
  if (!player.alive) return false;
  const blend = Math.min(1, dt * 14);
  player.vx += (input.moveX * PLAYER.speed - player.vx) * blend;
  player.vy += (input.moveY * PLAYER.speed - player.vy) * blend;
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  player.x = Math.min(ARENA.right - player.radius, Math.max(ARENA.left + player.radius, player.x));
  player.y = Math.min(ARENA.bottom - player.radius, Math.max(ARENA.top + player.radius, player.y));
  player.thrust = Math.hypot(player.vx, player.vy) / PLAYER.speed;

  const aimDx = input.aimX - player.x;
  const aimDy = input.aimY - player.y;
  if (aimDx * aimDx + aimDy * aimDy > 4) player.angle = Math.atan2(aimDy, aimDx);

  if (player.invulnerable > 0) player.invulnerable = Math.max(0, player.invulnerable - dt);
  if (player.twinT > 0) player.twinT = Math.max(0, player.twinT - dt);

  player.fireT -= dt;
  if (!input.firing || player.fireT > 0) return false;
  player.fireT = PLAYER.fireInterval;
  const noseX = player.x + Math.cos(player.angle) * (player.radius + 6);
  const noseY = player.y + Math.sin(player.angle) * (player.radius + 6);
  if (player.twinT > 0) {
    const sideX = -Math.sin(player.angle) * 9;
    const sideY = Math.cos(player.angle) * 9;
    fireBullet(noseX + sideX, noseY + sideY, player.angle);
    fireBullet(noseX - sideX, noseY - sideY, player.angle);
  } else {
    fireBullet(noseX, noseY, player.angle);
  }
  return true;
}
