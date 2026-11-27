// The screenshot scenes behind ?shot=start|play|caught|escaped. Each one
// plays the real rules forward from a fresh world, steered by an autopilot,
// so the frame is what a short game really looks like and the same seed
// always gives the same frame. The good pilot jumps everything in time; the
// careless one never jumps the oven, so it gets caught, as a hurried player is.
import { STEP, TURKEY_X, distanceMeters, makeWorld, stepWorld } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

const START_SECONDS = 4;
const PLAY_SECONDS = 20;
const END_LIMIT_SECONDS = 600;
const SAMPLE_HORIZON = 0.32;

/** The nearest solid obstacle ahead of the turkey, if any. */
function nextObstacle(world) {
  let nearest = null;
  for (const obstacle of world.obstacles) {
    if (!obstacle.active) continue;
    if (obstacle.x + obstacle.width < TURKEY_X) continue;
    if (nearest === null || obstacle.x < nearest.x) nearest = obstacle;
  }
  return nearest;
}

/**
 * The good pilot: jump when an obstacle is about to arrive, and double-jump
 * when still over one while coming down.
 */
export function autopilot(world) {
  const turkey = world.turkey;
  const obstacle = nextObstacle(world);
  if (obstacle === null) return { jump: false, slide: false };
  const gap = obstacle.x - (TURKEY_X + turkey.width);
  if (turkey.grounded && gap >= 0 && gap < world.speed * SAMPLE_HORIZON) {
    return { jump: true, slide: false };
  }
  if (!turkey.grounded && turkey.vy > 0 && turkey.jumps < 2) {
    const overIt = TURKEY_X + 40 > obstacle.x && TURKEY_X + 20 < obstacle.x + obstacle.width;
    const low = turkey.y + turkey.height > obstacle.y - 8;
    if (overIt && low) return { jump: true, slide: false };
  }
  return { jump: false, slide: false };
}

/** The careless pilot: jumps fences and hay, never the oven or a knife. */
function carelessPilot(world) {
  const turkey = world.turkey;
  const obstacle = nextObstacle(world);
  if (obstacle === null) return { jump: false, slide: false };
  if (obstacle.kind === 'oven' || obstacle.kind === 'blade') return { jump: false, slide: false };
  const gap = obstacle.x - (TURKEY_X + turkey.width);
  if (turkey.grounded && gap >= 0 && gap < world.speed * SAMPLE_HORIZON) {
    return { jump: true, slide: false };
  }
  return { jump: false, slide: false };
}

function runFor(world, seconds, pilot) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const events = stepWorld(world, pilot(world));
    if (world.over) return events;
  }
  return 0;
}

/**
 * Set `world` to the named scene (start, play, caught or escaped; any other
 * name is start) and return the screen to draw over it and the best score
 * to show.
 */
export function stageShot(name, world) {
  if (name !== 'play' && name !== 'caught' && name !== 'escaped') {
    runFor(world, START_SECONDS, autopilot);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    runFor(world, PLAY_SECONDS, autopilot);
    return { screen: world.over ? SCREEN_OVER : SCREEN_PLAY, best: world.score };
  }
  if (name === 'escaped') {
    runFor(world, END_LIMIT_SECONDS, autopilot);
    return { screen: world.escaped ? SCREEN_WIN : SCREEN_OVER, best: world.score };
  }
  runFor(world, END_LIMIT_SECONDS, carelessPilot);
  return { screen: SCREEN_OVER, best: world.score };
}

/** A one-line summary of a staged scene, for the shot log. */
export function describeShot(world) {
  return `${distanceMeters(world)} m, score ${world.score}, lives ${world.lives}`;
}
