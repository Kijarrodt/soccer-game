// Golden Boot Cup: the loop, the screens, and the ?shot= scenes for screenshots.
// The match runs on a fixed 60 Hz step; rendering scales the 1280x720 field to the window.
import { BEST_KEY, FIELD, STEP } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, drawGame } from './render.js';
import { createWorld, EVENT_FULL_TIME, EVENT_GOAL_AWAY, EVENT_GOAL_HOME, EVENT_SAVE, startMatch, stepWorld } from './world.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') ?? '20261207') || 20261207;

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - FIELD.width * scale) / 2, (canvas.height - FIELD.height * scale) / 2);
}

function readBest() {
  try {
    return window.localStorage.getItem(BEST_KEY);
  } catch {
    return null;
  }
}

function saveBest(text) {
  try {
    window.localStorage.setItem(BEST_KEY, text);
  } catch {
    // Private mode: the game plays on without a saved best.
  }
}

function announce(text) {
  if (status) status.textContent = text;
}

if (shot) {
  // One staged frame for a screenshot: no loop, no input, no audio.
  const { world, screen } = stageShot(shot, seed);
  fitCanvas();
  drawGame(ctx, world, screen, 4.2, { best: readBest() });
  window.__shotReady = true;
} else {
  const input = createInput();
  const audio = createAudio();
  const world = createWorld((Date.now() % 2147483647) || 1);
  let screen = SCREEN_TITLE;
  let paused = false;
  let time = 0;
  let accumulator = 0;
  let last = performance.now();
  let muted = false;

  window.addEventListener('resize', fitCanvas);
  window.addEventListener('mousedown', () => audio.unlock());
  window.addEventListener('keydown', () => audio.unlock());
  fitCanvas();
  announce('Golden Boot Cup. Press Enter to kick off.');

  function frame(now) {
    const elapsed = Math.min(0.1, (now - last) / 1000);
    last = now;
    time += elapsed;
    const keys = input.read();
    if (keys.start && screen === SCREEN_TITLE) {
      startMatch(world);
      screen = SCREEN_PLAY;
      audio.whistle(false);
      announce('Kickoff! Falcons versus Sharks.');
    }
    if (keys.restart && (screen === SCREEN_OVER || paused)) {
      const fresh = createWorld((Date.now() % 2147483647) || 1);
      world.players = fresh.players;
      world.ball = fresh.ball;
      world.score = fresh.score;
      world.clock = 0;
      world.log = fresh.log;
      world.stats = fresh.stats;
      world.confetti = [];
      world.trail = [];
      world.phase = 'title';
      world.crowd = 0.25;
      startMatch(world);
      screen = SCREEN_PLAY;
      paused = false;
      audio.whistle(false);
    }
    if (keys.clicked && screen === SCREEN_TITLE) {
      startMatch(world);
      screen = SCREEN_PLAY;
      audio.unlock();
      audio.whistle(false);
    }
    if (keys.clicked && screen === SCREEN_OVER) {
      const fresh = createWorld((Date.now() % 2147483647) || 1);
      world.players = fresh.players;
      world.ball = fresh.ball;
      world.score = fresh.score;
      world.clock = 0;
      world.log = fresh.log;
      world.stats = fresh.stats;
      world.confetti = [];
      world.trail = [];
      world.phase = 'title';
      startMatch(world);
      screen = SCREEN_PLAY;
      paused = false;
      audio.whistle(false);
    }
    if (keys.pause && screen === SCREEN_PLAY) paused = !paused;
    if (keys.start && paused) paused = false;

    if (screen === SCREEN_PLAY && !paused) {
      accumulator += elapsed;
      while (accumulator >= STEP) {
        accumulator -= STEP;
        const events = stepWorld(world, keys, STEP);
        if (events & EVENT_GOAL_HOME) {
          audio.goal();
          announce(`Goal! Falcons ${world.score.home}, Sharks ${world.score.away}.`);
        } else if (events & EVENT_GOAL_AWAY) {
          audio.goal();
          announce(`Goal! Sharks score. Falcons ${world.score.home}, Sharks ${world.score.away}.`);
        }
        if (events & EVENT_SAVE) audio.kick();
        if (events & EVENT_FULL_TIME) {
          screen = SCREEN_OVER;
          audio.whistle(true);
          const result = world.score.home === world.score.away
            ? `Draw ${world.score.home}–${world.score.away}`
            : world.score.home > world.score.away
              ? `Falcons win ${world.score.home}–${world.score.away}`
              : `Sharks win ${world.score.away}–${world.score.home}`;
          saveBest(result);
          announce(`Full time. ${result}.`);
        }
        if (keys.shoot || keys.pass) audio.kick();
      }
    }
    drawGame(ctx, world, screen, time, { paused, best: readBest() });
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
