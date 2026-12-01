// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps, and the renderer paints what is there. Screens: title (with an attract swarm
// drifting behind the panel), play, paused and game over. Restart is instant with R.
//
// ?seed=N fixes the swarm pattern. ?shot=cover|wave|boss|gameover (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets window.__shotReady.

import { createAudio } from './audio.js';
import { BEST_KEY, LIVES_TEXT, STEP } from './config.js';
import { ENEMY_CHASER, ENEMY_DASHER, ENEMY_SHOOTER } from './enemies.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createRandom } from './random.js';
import { SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, createRenderer } from './render.js';
import { stageShot } from './shots.js';
import { createWorld } from './world.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function playEvents(events) {
  for (const event of events) {
    if (event === 'shoot') audio.shoot();
    else if (event === 'explosion') audio.explosion(false);
    else if (event === 'explosion-big') audio.explosion(true);
    else if (event === 'hit') audio.hit();
    else if (event === 'shield-down') audio.shieldDown();
    else if (event === 'powerup') audio.powerup();
    else if (event === 'bomb') audio.bomb();
    else if (event === 'wave-clear') audio.waveClear();
    else if (event === 'boss-alarm') audio.bossAlarm();
    else if (event === 'game-over') audio.gameOver();
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, renderer.toField);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function stageAttract() {
    world.reset();
    world.state.attract = true;
    world.spawnEnemyAt(ENEMY_CHASER, 300, 240);
    world.spawnEnemyAt(ENEMY_CHASER, 980, 300);
    world.spawnEnemyAt(ENEMY_DASHER, 760, 520);
    world.spawnEnemyAt(ENEMY_SHOOTER, 220, 520);
    world.spawnEnemyAt(ENEMY_CHASER, 560, 200);
  }

  function startGame() {
    audio.unlock();
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce(LIVES_TEXT);
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    announce(`Game over. Score ${world.state.score}. Best ${best}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      audio.setMuted(!audio.isMuted());
      announce(audio.isMuted() ? 'Muted.' : 'Sound on.');
    }
    if (screen === SCREEN_TITLE && actions & ACTION_CONFIRM) startGame();
    else if (screen === SCREEN_OVER && actions & (ACTION_CONFIRM | ACTION_RESTART)) startGame();
    else if (screen === SCREEN_PLAY && actions & ACTION_RESTART) startGame();
    else if (screen === SCREEN_PLAY && actions & ACTION_PAUSE) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (screen === SCREEN_PAUSED && actions & (ACTION_PAUSE | ACTION_CONFIRM)) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    } else if (screen === SCREEN_PAUSED && actions & ACTION_RESTART) startGame();
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, { moveX: 0, moveY: 0, aimX: 640, aimY: 300, firing: false });
      return;
    }
    const events = world.step(STEP, input.read());
    playEvents(events);
    if (world.state.over) endGame();
    else if (events.includes('hit')) {
      announce(world.state.lives === 1 ? 'Hit. 1 life left.' : `Hit. ${world.state.lives} lives left.`);
    } else if (events.includes('wave-clear')) announce(`Wave ${world.state.wave}.`);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });
  canvas.addEventListener('pointerdown', () => audio.unlock());

  stageAttract();
  announce('Prism Swarm. Press Enter or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
