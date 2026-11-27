// Turkey Run: the loop, the screens, and the screenshot mode.
// The game runs on a fixed 1/60 s step so it plays the same everywhere.
// Open with ?shot=start|play|caught|escaped&seed=1 to stage one frame of a
// scene instead of playing: that is how the screenshots are taken.
import { FIELD, STEP, makeWorld, stepWorld } from './world.js';
import { SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN, render } from './render.js';
import { consumeInput, listenInput, makeInput } from './input.js';
import { makeSound, playCorn, playHit, playJump, playLose, playWin } from './audio.js';
import { describeShot, stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '1') || 1;

const input = makeInput();
const sound = makeSound();
let world = makeWorld(seed);
let screen = SCREEN_TITLE;
let best = Number(window.localStorage.getItem('turkey-run-best') || '0') || 0;
let lastTime = 0;
let accumulator = 0;

function startRun() {
  world = makeWorld((seed + Date.now()) % 2147483647);
  screen = SCREEN_PLAY;
  lastTime = performance.now();
  accumulator = 0;
}

function endRun(won) {
  screen = won ? SCREEN_WIN : SCREEN_OVER;
  if (world.score > best) {
    best = world.score;
    window.localStorage.setItem('turkey-run-best', String(best));
  }
  if (won) playWin(sound);
  else playLose(sound);
}

function handleEvents(events) {
  if (events === 0) return;
  if (events & 8) playCorn(sound);
  if (events & 4) playHit(sound);
}

listenInput(input, () => {
  if (screen === SCREEN_TITLE) {
    startRun();
    return;
  }
  if (screen === SCREEN_OVER || screen === SCREEN_WIN) {
    startRun();
    return;
  }
  if (screen === SCREEN_PLAY) playJump(sound);
});

function frame(now) {
  requestAnimationFrame(frame);
  if (screen === SCREEN_PLAY) {
    const elapsed = Math.min(0.1, (now - lastTime) / 1000);
    lastTime = now;
    accumulator += elapsed;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      if (input.pause) {
        screen = SCREEN_PAUSED;
        break;
      }
      if (input.mute) sound.muted = !sound.muted;
      const events = stepWorld(world, input);
      consumeInput(input);
      handleEvents(events);
      if (world.over) {
        endRun(world.escaped);
        break;
      }
    }
    consumeInput(input);
  } else if (screen === SCREEN_PAUSED) {
    if (input.pause) {
      screen = SCREEN_PLAY;
      lastTime = performance.now();
    }
    if (input.mute) sound.muted = !sound.muted;
    consumeInput(input);
  } else {
    if (input.restart || input.jump) startRun();
    if (input.mute) sound.muted = !sound.muted;
    consumeInput(input);
  }
  render(ctx, world, screen, best);
}

if (shotName !== null) {
  // Screenshot mode: stage the scene, draw one frame, and stop. The page
  // title carries the scene summary for the shot log.
  const help = document.getElementById('help');
  if (help) help.style.display = 'none';
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  best = staged.best;
  render(ctx, world, screen, best);
  document.title = `Turkey Run — ${shotName} — ${describeShot(world)}`;
} else {
  render(ctx, world, screen, best);
  requestAnimationFrame((now) => {
    lastTime = now;
    requestAnimationFrame(frame);
  });
}
