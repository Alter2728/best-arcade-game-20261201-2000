// Wave composition: which prisms arrive, in what order, and where they enter.
// The escalation is readable on purpose — one new kind at a time, then denser mixes,
// then a boss every fifth wave.

import { ARENA } from './config.js';
import { ENEMY_BOSS, ENEMY_CHASER, ENEMY_DASHER, ENEMY_SHOOTER, ENEMY_SPLITTER } from './enemies.js';
import { randomPick } from './random.js';

export function isBossWave(wave) {
  return wave % 5 === 0;
}

/** Seconds between spawns while a wave is still arriving. */
export function spawnInterval(wave) {
  return Math.max(0.32, 0.85 - wave * 0.045);
}

/** The ordered spawn queue for a wave: gentle kinds first, shuffled mixes later. */
export function buildWaveQueue(wave, random) {
  if (isBossWave(wave)) {
    return [ENEMY_BOSS, ENEMY_CHASER, ENEMY_CHASER, ENEMY_CHASER, ENEMY_CHASER];
  }
  const queue = [];
  const add = (type, count) => {
    for (let i = 0; i < count; i += 1) queue.push(type);
  };
  add(ENEMY_CHASER, 6 + wave * 2);
  if (wave >= 2) add(ENEMY_DASHER, 1 + Math.floor(wave / 2));
  if (wave >= 3) add(ENEMY_SHOOTER, Math.floor(wave / 2));
  if (wave >= 4) add(ENEMY_SPLITTER, Math.floor(wave / 2));
  // Keep the first three spawns as chasers so every wave opens readable, shuffle the rest.
  const head = queue.slice(0, 3);
  const tail = queue.slice(3);
  for (let i = tail.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [tail[i], tail[j]] = [tail[j], tail[i]];
  }
  return head.concat(tail);
}

/** A spawn point on the arena edge, never on top of the player. */
export function edgeSpawnPoint(random, player) {
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const side = randomPick(random, ['top', 'bottom', 'left', 'right']);
    let x = 0;
    let y = 0;
    if (side === 'top') {
      x = ARENA.left + random() * (ARENA.right - ARENA.left);
      y = ARENA.top + 24;
    } else if (side === 'bottom') {
      x = ARENA.left + random() * (ARENA.right - ARENA.left);
      y = ARENA.bottom - 24;
    } else if (side === 'left') {
      x = ARENA.left + 24;
      y = ARENA.top + random() * (ARENA.bottom - ARENA.top);
    } else {
      x = ARENA.right - 24;
      y = ARENA.top + random() * (ARENA.bottom - ARENA.top);
    }
    if (Math.hypot(x - player.x, y - player.y) > 230) return { x, y };
  }
  return { x: ARENA.left + 40, y: ARENA.top + 40 };
}
