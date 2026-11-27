// The farm the turkey runs through: the turkey, the farmer behind it, the
// obstacles ahead, and the corn and pie it can grab. One fixed step (1/60 s)
// moves everything; the turkey itself stays near x = 300 while the world
// scrolls past, which is what makes the farmer feel like he is gaining.
import { makeRng, pickInt, pickOne } from './rng.js';

export const STEP = 1 / 60;
export const FIELD = { width: 1280, height: 720, groundY: 620 };
export const TURKEY_X = 300;
export const GOAL_METERS = 1500;
export const PX_PER_METER = 12;

export const KIND_FENCE = 'fence';
export const KIND_HAY = 'hay';
export const KIND_OVEN = 'oven';
export const KIND_BLADE = 'blade';
export const KIND_CORN = 'corn';
export const KIND_PIE = 'pie';

export const EVENT_OVER = 1;
export const EVENT_ESCAPED = 2;
export const EVENT_HIT = 4;
export const EVENT_CORN = 8;
export const EVENT_PIE = 16;

const GRAVITY = 2600;
const JUMP_VELOCITY = -980;
const DOUBLE_JUMP_VELOCITY = -860;
const SLIDE_SECONDS = 0.55;
const INVINCIBLE_SECONDS = 1.4;
const BASE_SPEED = 380;
const MAX_SPEED = 640;

const OBSTACLE_WIDTH = {
  [KIND_FENCE]: 46,
  [KIND_HAY]: 74,
  [KIND_OVEN]: 116,
  [KIND_BLADE]: 30,
};
const OBSTACLE_HEIGHT = {
  [KIND_FENCE]: 92,
  [KIND_HAY]: 68,
  [KIND_OVEN]: 132,
  [KIND_BLADE]: 150,
};

function makeTurkey() {
  return {
    x: TURKEY_X, y: FIELD.groundY - 72, width: 72, height: 72,
    vy: 0, grounded: true, jumps: 0, sliding: 0, invincible: 0,
    runPhase: 0, dead: false,
  };
}

/** A fresh world for one run, seeded so replays match. */
export function makeWorld(seed) {
  return {
    seed,
    rng: makeRng(seed),
    time: 0,
    distancePx: 0,
    speed: BASE_SPEED,
    score: 0,
    lives: 3,
    farmerGap: 260,
    bestCombo: 0,
    turkey: makeTurkey(),
    obstacles: [],
    pickups: [],
    nextSpawnPx: 900,
    gateX: null,
    over: false,
    escaped: false,
  };
}

function speedAt(distancePx) {
  const meters = distancePx / PX_PER_METER;
  return Math.min(MAX_SPEED, BASE_SPEED + Math.floor(meters / 100) * 26);
}

function spawnAhead(world) {
  const meters = world.distancePx / PX_PER_METER;
  const table = [KIND_FENCE, KIND_FENCE, KIND_HAY, KIND_HAY];
  if (meters > 120) table.push(KIND_OVEN);
  if (meters > 260) table.push(KIND_BLADE, KIND_OVEN);
  if (meters > 500) table.push(KIND_BLADE, KIND_BLADE);
  const kind = pickOne(world.rng, table);
  const x = FIELD.width + pickInt(world.rng, 40, 260);
  const obstacle = {
    kind, x, width: OBSTACLE_WIDTH[kind], height: OBSTACLE_HEIGHT[kind],
    active: true, passed: false, state: kind === KIND_BLADE ? 'hang' : 'solid',
    vy: 0, sway: world.rng() * Math.PI * 2,
  };
  if (kind === KIND_BLADE) {
    obstacle.y = 30;
    obstacle.height = 84;
  } else {
    obstacle.y = FIELD.groundY - obstacle.height;
  }
  world.obstacles.push(obstacle);
  // A little reward for clearing it: corn arcing over the obstacle.
  if (kind !== KIND_BLADE && world.rng() < 0.75) {
    const count = kind === KIND_OVEN ? 3 : 2;
    for (let i = 0; i < count; i += 1) {
      world.pickups.push({
        kind: KIND_CORN, x: x + 10 + i * 44, y: FIELD.groundY - 150 - (i === 1 ? 34 : 0),
        width: 34, height: 34, active: true, bob: world.rng() * Math.PI * 2,
      });
    }
  }
  if (world.rng() < 0.10) {
    world.pickups.push({
      kind: KIND_PIE, x: x + 320, y: FIELD.groundY - 120,
      width: 40, height: 40, active: true, bob: 0,
    });
  }
  const gap = Math.max(360, 640 - Math.floor(meters / 10)) + pickInt(world.rng, 0, 220);
  world.nextSpawnPx = world.distancePx + gap + x - FIELD.width;
}

function hitBoxesOverlap(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

function turkeyBox(turkey) {
  if (turkey.sliding > 0) {
    return { x: turkey.x + 6, y: turkey.y + 34, width: turkey.width - 8, height: turkey.height - 34 };
  }
  return { x: turkey.x + 10, y: turkey.y + 6, width: turkey.width - 18, height: turkey.height - 6 };
}

function bladeBox(obstacle) {
  // A carving knife that hangs from a branch, drops when the turkey nears,
  // and sticks in the ground as a spike to jump. Only the stuck blade, and
  // the falling blade itself, can hurt.
  if (obstacle.state === 'hang') return null;
  if (obstacle.state === 'fall') {
    return { x: obstacle.x, y: obstacle.y, width: obstacle.width, height: 84 };
  }
  return { x: obstacle.x + 4, y: FIELD.groundY - 88, width: obstacle.width - 8, height: 88 };
}

function hurtTurkey(world) {
  const turkey = world.turkey;
  if (turkey.invincible > 0 || world.over) return 0;
  world.lives -= 1;
  world.farmerGap = Math.max(30, world.farmerGap - 95);
  turkey.invincible = INVINCIBLE_SECONDS;
  if (world.lives <= 0) {
    world.over = true;
    turkey.dead = true;
    return EVENT_OVER | EVENT_HIT;
  }
  return EVENT_HIT;
}

/**
 * Move the world one step. `move` is -1, 0 or 1 for slide intent (the turkey
 * runs on its own; the player jumps, slides, or does nothing) and `jump` /
 * `slide` are the player's fresh inputs this step. Returns an event bitmask.
 */
export function stepWorld(world, input) {
  if (world.over) return 0;
  const turkey = world.turkey;
  let events = 0;
  world.time += STEP;

  // Player input.
  if (input.jump && turkey.jumps < 2 && !turkey.dead) {
    turkey.vy = turkey.jumps === 0 ? JUMP_VELOCITY : DOUBLE_JUMP_VELOCITY;
    turkey.jumps += 1;
    turkey.grounded = false;
    turkey.sliding = 0;
  }
  if (input.slide && turkey.grounded) turkey.sliding = SLIDE_SECONDS;

  // Vertical motion.
  turkey.vy += GRAVITY * STEP;
  turkey.y += turkey.vy * STEP;
  if (turkey.y >= FIELD.groundY - turkey.height) {
    turkey.y = FIELD.groundY - turkey.height;
    turkey.vy = 0;
    turkey.grounded = true;
    turkey.jumps = 0;
  }
  if (turkey.sliding > 0) turkey.sliding -= STEP;
  if (turkey.invincible > 0) turkey.invincible -= STEP;
  turkey.runPhase += STEP * (world.speed / 40);

  // Forward motion and the farmer.
  world.speed = speedAt(world.distancePx);
  world.distancePx += world.speed * STEP;
  world.score += Math.floor(world.speed * STEP / PX_PER_METER);
  const meters = world.distancePx / PX_PER_METER;
  world.farmerGap = Math.min(300, world.farmerGap + 6 * STEP);
  if (world.gateX === null && meters >= GOAL_METERS - 90) {
    world.gateX = FIELD.width + 200;
  }

  // Spawn and scroll obstacles and pickups.
  if (world.gateX === null && world.distancePx >= world.nextSpawnPx) spawnAhead(world);
  const dx = world.speed * STEP;
  for (const obstacle of world.obstacles) {
    obstacle.x -= dx;
    if (obstacle.kind === KIND_BLADE) {
      if (obstacle.state === 'hang' && obstacle.x - TURKEY_X < 460) {
        obstacle.state = 'fall';
        obstacle.vy = 0;
      } else if (obstacle.state === 'fall') {
        obstacle.vy += GRAVITY * STEP * 1.6;
        obstacle.y += obstacle.vy * STEP;
        if (obstacle.y >= FIELD.groundY - 88) {
          obstacle.y = FIELD.groundY - 88;
          obstacle.state = 'stuck';
        }
      }
    }
    if (!obstacle.passed && obstacle.x + obstacle.width < TURKEY_X) {
      obstacle.passed = true;
      world.score += 25;
    }
  }
  for (const pickup of world.pickups) {
    pickup.x -= dx;
    pickup.bob += STEP * 3;
  }
  if (world.gateX !== null) world.gateX -= dx;

  // Pickups.
  const box = turkeyBox(turkey);
  for (const pickup of world.pickups) {
    if (!pickup.active) continue;
    if (hitBoxesOverlap(box, pickup)) {
      pickup.active = false;
      if (pickup.kind === KIND_CORN) {
        world.score += 50;
        world.farmerGap = Math.min(300, world.farmerGap + 5);
        events |= EVENT_CORN;
      } else {
        world.score += 150;
        world.lives = Math.min(3, world.lives + 1);
        events |= EVENT_PIE;
      }
    }
  }

  // Obstacle hits.
  for (const obstacle of world.obstacles) {
    if (!obstacle.active || obstacle.x > FIELD.width + 80 || obstacle.x + obstacle.width < -40) continue;
    if (obstacle.kind === KIND_BLADE) {
      const blade = bladeBox(obstacle);
      if (blade !== null && hitBoxesOverlap(box, blade)) {
        events |= hurtTurkey(world);
        obstacle.active = false;
      }
    } else if (hitBoxesOverlap(box, obstacle)) {
      events |= hurtTurkey(world);
      // A stumble costs a little ground so one mistake does not end the run.
      obstacle.active = false;
      world.distancePx = Math.max(0, world.distancePx - 12);
    }
  }
  world.obstacles = world.obstacles.filter((o) => o.x + o.width > -60);
  world.pickups = world.pickups.filter((p) => p.active && p.x > -60);

  // The gate: crossing it means the turkey made the forest.
  if (world.gateX !== null && world.gateX <= TURKEY_X + turkey.width) {
    world.over = true;
    world.escaped = true;
    events |= EVENT_OVER | EVENT_ESCAPED;
  }
  // The farmer catches up when the gap closes.
  if (world.farmerGap <= 30 && !world.over) {
    world.over = true;
    turkey.dead = true;
    events |= EVENT_OVER;
  }
  return events;
}

/** Distance in whole meters, for the HUD and the score. */
export function distanceMeters(world) {
  return Math.floor(world.distancePx / PX_PER_METER);
}
