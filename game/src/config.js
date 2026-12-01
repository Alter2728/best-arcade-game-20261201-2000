// Prism Swarm tuning: every number and colour in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule depends on
// the screen size. The arena sits below the HUD bar.

export const FIELD = { width: 1280, height: 720 };
export const ARENA = { left: 36, top: 96, right: 1244, bottom: 688 };
export const HUD_HEIGHT = 82;

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display rate. */
export const STEP = 1 / 60;

export const PLAYER = {
  radius: 16,
  speed: 355,
  fireInterval: 0.135,
  bulletSpeed: 760,
  bulletRadius: 4.5,
  invulnerable: 2.0,
  twinSeconds: 12,
  startLives: 3,
  maxLives: 5,
};

export const ENEMY_BULLET = { speed: 255, radius: 6 };

/** Combo: each kill refreshes the timer; every 6 combo adds +1 multiplier, capped at x8. */
export const COMBO = { window: 4.0, perMultiplier: 6, maxMultiplier: 8, closeRange: 165, closeBonus: 0.5 };

export const WAVE = { bannerSeconds: 1.7, clearBonusPerWave: 100 };

export const POWERUP = { radius: 15, lifetime: 12, dropChance: 0.13 };

export const PALETTE = {
  backdrop: '#070b16',
  arena: '#0d1526',
  grid: 'rgba(90,140,220,0.10)',
  border: '#2e6fd8',
  hudBar: 'rgba(6,10,22,0.92)',
  text: '#f2f6ff',
  muted: '#9db2d8',
  gold: '#ffd94d',
  player: '#37e0ff',
  playerCore: '#ffffff',
  bullet: '#ffe97a',
  enemyBullet: '#ff5d8f',
  chaser: '#ff3d9a',
  mini: '#b6f34d',
  dasher: '#ff9430',
  shooter: '#a06bff',
  splitter: '#2ee6a8',
  boss: '#ff4655',
  shield: '#37e0ff',
  twin: '#ffd94d',
  bomb: '#ff7a3d',
  life: '#ff5d8f',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_KEY = 'prism-swarm.best';
export const LIVES_TEXT = 'Playing. 3 lives.';
export const GAME_NAME = 'PRISM SWARM';
export const BOSS_NAME = 'PRISM WARDEN';
