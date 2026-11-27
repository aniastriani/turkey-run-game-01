// Every pixel of Turkey Run, drawn with plain canvas shapes: a sunset farm,
// the turkey, the farmer on its tail, the oven, the knives, and the screens
// around the run. Nothing here loads an image or a font from the network.
import {
  FIELD, KIND_BLADE, KIND_CORN, KIND_FENCE, KIND_HAY, KIND_OVEN, KIND_PIE,
  TURKEY_X, distanceMeters,
} from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';
export const SCREEN_PAUSED = 'paused';

const SKY_TOP = '#2e1a4d';
const SKY_MID = '#b3402e';
const SKY_LOW = '#f2a541';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, world) {
  const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
  gradient.addColorStop(0, SKY_TOP);
  gradient.addColorStop(0.55, SKY_MID);
  gradient.addColorStop(1, SKY_LOW);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
  // Low sun, sinking behind the barn.
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(1010, 470, 62, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 217, 138, 0.25)';
  ctx.beginPath();
  ctx.arc(1010, 470, 92, 0, Math.PI * 2);
  ctx.fill();
  // Drifting clouds.
  ctx.fillStyle = 'rgba(255, 214, 170, 0.5)';
  const drift = (world.distancePx * 0.12) % 1400;
  for (const base of [140, 640, 1120]) {
    const x = ((base - drift) % 1400 + 1400) % 1400 - 60;
    ctx.beginPath();
    ctx.ellipse(x, 120, 90, 22, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 60, 132, 60, 18, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFarmBackdrop(ctx, world) {
  // A red barn, a silo and a line of trees, scrolling slower than the run.
  const offset = (world.distancePx * 0.35) % 1280;
  ctx.fillStyle = '#5d2a24';
  for (let i = -1; i < 2; i += 1) {
    const bx = i * 1280 - offset + 180;
    ctx.fillRect(bx, 430, 220, 190);
    ctx.beginPath();
    ctx.moveTo(bx - 14, 432);
    ctx.lineTo(bx + 110, 350);
    ctx.lineTo(bx + 234, 432);
    ctx.closePath();
    ctx.fillStyle = '#7a352c';
    ctx.fill();
    ctx.fillStyle = '#5d2a24';
    ctx.fillRect(bx + 820, 380, 90, 240);
    ctx.beginPath();
    ctx.arc(bx + 865, 380, 45, Math.PI, 0);
    ctx.fill();
    // Trees.
    ctx.fillStyle = '#2c4a22';
    for (const tx of [bx + 480, bx + 560, bx + 660]) {
      ctx.beginPath();
      ctx.arc(tx, 540, 52, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(tx - 6, 560, 12, 60);
    }
    ctx.fillStyle = '#5d2a24';
  }
}

function drawGround(ctx, world) {
  ctx.fillStyle = '#4a2f1d';
  ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
  ctx.fillStyle = '#5d8a3c';
  ctx.fillRect(0, FIELD.groundY, FIELD.width, 14);
  // Grass tufts and pebbles scrolling with the world.
  const offset = world.distancePx % 90;
  ctx.fillStyle = '#6fa04a';
  for (let x = -offset; x < FIELD.width; x += 90) {
    ctx.beginPath();
    ctx.moveTo(x, FIELD.groundY + 14);
    ctx.lineTo(x + 5, FIELD.groundY + 2);
    ctx.lineTo(x + 10, FIELD.groundY + 14);
    ctx.fill();
  }
  ctx.fillStyle = '#3a2415';
  for (let x = 40 - offset; x < FIELD.width; x += 170) {
    ctx.beginPath();
    ctx.ellipse(x, FIELD.groundY + 52, 14, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // A worn dirt path under the turkey's feet.
  ctx.fillStyle = 'rgba(214, 164, 102, 0.35)';
  ctx.fillRect(0, FIELD.groundY + 66, FIELD.width, 22);
}

function drawTurkey(ctx, turkey, time) {
  const { x, y, width, height } = turkey;
  const blink = turkey.invincible > 0 && Math.floor(time * 12) % 2 === 0;
  if (blink) ctx.globalAlpha = 0.35;
  const legSwing = turkey.grounded ? Math.sin(turkey.runPhase) * 10 : 6;
  const bodyY = y + 22;
  ctx.save();
  ctx.translate(x, y);
  if (turkey.sliding > 0) {
    // A low slide: body flattened, tail up.
    ctx.rotate(-0.18);
  } else if (!turkey.grounded) {
    ctx.rotate(0.12);
  }
  // Tail feathers, fanned.
  ctx.fillStyle = '#8a5a2b';
  for (let i = -2; i <= 2; i += 1) {
    ctx.save();
    ctx.translate(16, 34);
    ctx.rotate(i * 0.42);
    ctx.beginPath();
    ctx.ellipse(-16, 0, 26, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#c98a3f';
  for (let i = -2; i <= 2; i += 1) {
    ctx.save();
    ctx.translate(16, 34);
    ctx.rotate(i * 0.42);
    ctx.beginPath();
    ctx.ellipse(-14, 0, 18, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Legs.
  ctx.strokeStyle = '#e8a33d';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(34, 62);
  ctx.lineTo(34 + legSwing, 72);
  ctx.moveTo(48, 62);
  ctx.lineTo(48 - legSwing, 72);
  ctx.stroke();
  // Body.
  ctx.fillStyle = '#a06a33';
  ctx.beginPath();
  ctx.ellipse(38, 40, 30, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c98a3f';
  ctx.beginPath();
  ctx.ellipse(38, 44, 22, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wing.
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath();
  ctx.ellipse(34, 40, 16, 11, -0.3, 0, Math.PI * 2);
  ctx.fill();
  // Neck and head.
  ctx.fillStyle = '#a06a33';
  ctx.beginPath();
  ctx.ellipse(62, 18, 8, 16, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c98a3f';
  ctx.beginPath();
  ctx.arc(64, 4, 11, 0, Math.PI * 2);
  ctx.fill();
  // Beak, wattle and eye.
  ctx.fillStyle = '#e8912d';
  ctx.beginPath();
  ctx.moveTo(72, 2);
  ctx.lineTo(84, 6);
  ctx.lineTo(72, 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d43d2a';
  ctx.beginPath();
  ctx.ellipse(70, 14, 4, 7, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1d1d1d';
  ctx.beginPath();
  ctx.arc(66, 1, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawFarmer(ctx, world, screen) {
  // The farmer runs in from the left, closer when the gap is small.
  const gap = world.farmerGap;
  const x = TURKEY_X - gap - 40;
  if (x < -140) return;
  const bob = Math.abs(Math.sin(world.time * 9)) * 6;
  const y = FIELD.groundY - 108 - bob;
  ctx.save();
  ctx.translate(x, y);
  const legSwing = Math.sin(world.time * 9) * 12;
  // Legs and boots.
  ctx.strokeStyle = '#2f3a56';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(20, 74);
  ctx.lineTo(20 + legSwing, 104);
  ctx.moveTo(38, 74);
  ctx.lineTo(38 - legSwing, 104);
  ctx.stroke();
  // Overalls and shirt.
  ctx.fillStyle = '#3d6b8e';
  roundRect(ctx, 12, 40, 44, 38, 6);
  ctx.fill();
  ctx.fillStyle = '#c94f32';
  ctx.fillRect(8, 30, 52, 16);
  // Arms reaching for the turkey.
  ctx.strokeStyle = '#c94f32';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(52, 36);
  ctx.lineTo(74, 26 + Math.sin(world.time * 9) * 4);
  ctx.moveTo(52, 46);
  ctx.lineTo(72, 44);
  ctx.stroke();
  // Head, hat and beard.
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(34, 18, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath();
  ctx.ellipse(34, 8, 24, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(20, -8, 28, 12);
  ctx.fillStyle = '#e8e8e8';
  ctx.beginPath();
  ctx.ellipse(34, 30, 10, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1d1d1d';
  ctx.beginPath();
  ctx.arc(40, 16, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // "HE'S COMING" warning when he is close, only while playing.
  if (screen === SCREEN_PLAY && gap < 130) {
    ctx.fillStyle = '#ff5a3c';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('THE FARMER IS RIGHT BEHIND YOU!', 24, 120);
  }
}

function drawFence(ctx, obstacle) {
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(obstacle.x, obstacle.y, 8, obstacle.height);
  ctx.fillRect(obstacle.x + obstacle.width - 8, obstacle.y, 8, obstacle.height);
  ctx.fillRect(obstacle.x, obstacle.y + 14, obstacle.width, 10);
  ctx.fillRect(obstacle.x, obstacle.y + 48, obstacle.width, 10);
  ctx.fillStyle = '#8f6238';
  ctx.fillRect(obstacle.x, obstacle.y + 14, obstacle.width, 4);
}

function drawHay(ctx, obstacle) {
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.arc(obstacle.x + obstacle.width / 2, obstacle.y + obstacle.height / 2, 36, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b07f2a';
  ctx.lineWidth = 3;
  for (const r of [26, 16]) {
    ctx.beginPath();
    ctx.arc(obstacle.x + obstacle.width / 2, obstacle.y + obstacle.height / 2, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = '#e8c268';
  ctx.beginPath();
  ctx.moveTo(obstacle.x + 8, obstacle.y + 20);
  ctx.lineTo(obstacle.x + 30, obstacle.y + 8);
  ctx.moveTo(obstacle.x + 44, obstacle.y + 52);
  ctx.lineTo(obstacle.x + 62, obstacle.y + 40);
  ctx.stroke();
}

function drawOven(ctx, obstacle, time) {
  const flicker = 0.75 + Math.sin(time * 7 + obstacle.x) * 0.25;
  // Body.
  ctx.fillStyle = '#23232b';
  roundRect(ctx, obstacle.x, obstacle.y, obstacle.width, obstacle.height, 8);
  ctx.fill();
  ctx.fillStyle = '#3a3a44';
  ctx.fillRect(obstacle.x + 8, obstacle.y + 8, obstacle.width - 16, 18);
  // Glowing door and the fire inside.
  ctx.fillStyle = `rgba(255, ${Math.floor(110 + 60 * flicker)}, 30, ${0.85})`;
  roundRect(ctx, obstacle.x + 14, obstacle.y + 44, obstacle.width - 28, 62, 6);
  ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.moveTo(obstacle.x + 24, obstacle.y + 100);
  ctx.lineTo(obstacle.x + 34, obstacle.y + 62);
  ctx.lineTo(obstacle.x + 44, obstacle.y + 100);
  ctx.lineTo(obstacle.x + 58, obstacle.y + 58);
  ctx.lineTo(obstacle.x + 70, obstacle.y + 100);
  ctx.lineTo(obstacle.x + 84, obstacle.y + 66);
  ctx.lineTo(obstacle.x + 94, obstacle.y + 100);
  ctx.closePath();
  ctx.fill();
  // Chimney and smoke.
  ctx.fillStyle = '#23232b';
  ctx.fillRect(obstacle.x + obstacle.width - 34, obstacle.y - 26, 20, 26);
  ctx.fillStyle = 'rgba(220, 220, 220, 0.5)';
  for (let i = 0; i < 3; i += 1) {
    const rise = ((time * 24 + i * 26) % 78);
    ctx.beginPath();
    ctx.arc(obstacle.x + obstacle.width - 24 + Math.sin(time * 2 + i) * 8, obstacle.y - 30 - rise, 9 - rise * 0.06, 0, Math.PI * 2);
    ctx.fill();
  }
  // Heat warning.
  ctx.fillStyle = '#ff8a3c';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HOT!', obstacle.x + obstacle.width / 2, obstacle.y - 34);
}

function drawBlade(ctx, obstacle, time) {
  if (obstacle.state === 'hang') {
    const sway = Math.sin(time * 2 + obstacle.sway) * 6;
    const pivotX = obstacle.x + obstacle.width / 2;
    ctx.strokeStyle = '#8a6a3b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(pivotX, 0);
    ctx.lineTo(pivotX + sway, 34);
    ctx.stroke();
    drawKnife(ctx, pivotX + sway - 12, 30, 0.15);
    // Danger shadow on the ground.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath();
    ctx.ellipse(pivotX, FIELD.groundY + 8, 26, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    drawKnife(ctx, obstacle.x - 4, obstacle.y - 6, 0);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.beginPath();
    ctx.ellipse(obstacle.x + obstacle.width / 2, FIELD.groundY + 8, 24, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawKnife(ctx, x, y, tilt) {
  ctx.save();
  ctx.translate(x + 14, y + 40);
  ctx.rotate(tilt);
  ctx.fillStyle = '#c8ccd4';
  ctx.beginPath();
  ctx.moveTo(-4, -38);
  ctx.lineTo(10, -34);
  ctx.lineTo(2, 18);
  ctx.lineTo(-10, 18);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3a2a1a';
  roundRect(ctx, -11, 16, 22, 26, 4);
  ctx.fill();
  ctx.fillStyle = '#d8dce4';
  ctx.fillRect(-2, -36, 3, 50);
  ctx.restore();
}

function drawCorn(ctx, pickup) {
  const bob = Math.sin(pickup.bob) * 4;
  const x = pickup.x;
  const y = pickup.y + bob;
  ctx.fillStyle = '#7fae4a';
  ctx.beginPath();
  ctx.ellipse(x + 4, y + 26, 8, 12, -0.5, 0, Math.PI * 2);
  ctx.ellipse(x + 28, y + 26, 8, 12, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c230';
  roundRect(ctx, x, y, 34, 26, 12);
  ctx.fill();
  ctx.fillStyle = '#d9a41c';
  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 4; col += 1) {
      ctx.beginPath();
      ctx.arc(x + 7 + col * 7, y + 6 + row * 7, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawPie(ctx, pickup) {
  const bob = Math.sin(pickup.bob) * 4;
  const x = pickup.x;
  const y = pickup.y + bob;
  ctx.fillStyle = '#e8e8e8';
  ctx.beginPath();
  ctx.ellipse(x + 20, y + 30, 22, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c96a2e';
  ctx.beginPath();
  ctx.moveTo(x + 2, y + 28);
  ctx.lineTo(x + 20, y + 2);
  ctx.lineTo(x + 38, y + 28);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8912d';
  ctx.beginPath();
  ctx.moveTo(x + 6, y + 26);
  ctx.lineTo(x + 20, y + 6);
  ctx.lineTo(x + 34, y + 26);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a34d1c';
  ctx.beginPath();
  ctx.arc(x + 20, y + 14, 3, 0, Math.PI * 2);
  ctx.fill();
}

function drawGate(ctx, world, screen) {
  if (world.gateX === null) return;
  const x = world.gateX;
  ctx.fillStyle = '#2c4a22';
  ctx.fillRect(x, FIELD.groundY - 190, 16, 190);
  ctx.fillRect(x + 150, FIELD.groundY - 190, 16, 190);
  ctx.fillStyle = '#7fae4a';
  ctx.beginPath();
  ctx.arc(x + 8, FIELD.groundY - 196, 34, 0, Math.PI * 2);
  ctx.arc(x + 158, FIELD.groundY - 196, 34, 0, Math.PI * 2);
  ctx.fill();
  if (screen !== SCREEN_PLAY) return;
  ctx.fillStyle = '#f2e6c8';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FOREST', x + 83, FIELD.groundY - 210);
  ctx.fillStyle = '#8a5a2b';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('FREEDOM →', x + 83, FIELD.groundY - 186);
}

function drawHearts(ctx, lives) {
  for (let i = 0; i < 3; i += 1) {
    const x = 1120 + i * 44;
    const y = 44;
    ctx.fillStyle = i < lives ? '#ff4d6d' : 'rgba(255, 255, 255, 0.25)';
    ctx.beginPath();
    ctx.moveTo(x, y + 10);
    ctx.bezierCurveTo(x - 14, y - 4, x - 6, y - 16, x, y - 6);
    ctx.bezierCurveTo(x + 6, y - 16, x + 14, y - 4, x, y + 10);
    ctx.fill();
  }
}

function drawHud(ctx, world) {
  ctx.fillStyle = 'rgba(20, 10, 30, 0.55)';
  roundRect(ctx, 16, 14, 560, 64, 12);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`SCORE ${world.score}`, 34, 42);
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`${distanceMeters(world)} m`, 34, 66);
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText(`SPEED ${Math.round(world.speed / 10)}`, 250, 42);
  ctx.fillText(`GOAL 1500 m`, 250, 66);
  // Progress to the forest.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  roundRect(ctx, 420, 30, 140, 10, 5);
  ctx.fill();
  ctx.fillStyle = '#7fae4a';
  const progress = Math.min(1, distanceMeters(world) / 1500);
  roundRect(ctx, 420, 30, Math.max(10, 140 * progress), 10, 5);
  ctx.fill();
  drawHearts(ctx, world.lives);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('LIVES', 1108, 50);
}

function drawTitle(ctx, world, best) {
  ctx.fillStyle = 'rgba(20, 8, 30, 0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 84px sans-serif';
  ctx.fillText('TURKEY RUN', FIELD.width / 2, 190);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('Escape Thanksgiving dinner!', FIELD.width / 2, 248);
  ctx.font = '20px sans-serif';
  ctx.fillStyle = '#ffe9c4';
  ctx.fillText('Outrun the farmer. Jump the fences, the hay and the oven.', FIELD.width / 2, 300);
  ctx.fillText('Dodge the falling carving knives. Grab corn, reach the forest at 1500 m.', FIELD.width / 2, 330);
  ctx.fillStyle = '#ff8a3c';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('▶  PRESS SPACE OR CLICK TO RUN', FIELD.width / 2, 420);
  ctx.fillStyle = '#ffffff';
  ctx.font = '19px sans-serif';
  ctx.fillText('SPACE / ↑ — jump (twice in the air)      ↓ / S — slide      P — pause      M — sound', FIELD.width / 2, 470);
  if (best > 0) {
    ctx.fillStyle = '#ffd98a';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(`Best score: ${best}`, FIELD.width / 2, 520);
  }
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.font = '16px sans-serif';
  ctx.fillText('A turkey, a farmer, one oven too many.', FIELD.width / 2, 680);
}

function drawEnd(ctx, world, won) {
  ctx.fillStyle = won ? 'rgba(20, 50, 20, 0.55)' : 'rgba(40, 8, 10, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#9be15d' : '#ff5a3c';
  ctx.font = 'bold 76px sans-serif';
  ctx.fillText(won ? 'ESCAPED!' : 'CAUGHT!', FIELD.width / 2, 230);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(
    won ? 'The turkey made the forest. No dinner today.' : 'The farmer got his Thanksgiving dinner.',
    FIELD.width / 2, 290,
  );
  ctx.font = 'bold 28px sans-serif';
  ctx.fillStyle = '#ffd98a';
  ctx.fillText(`Score ${world.score}   •   Distance ${distanceMeters(world)} m`, FIELD.width / 2, 360);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('Press R or click to run again', FIELD.width / 2, 440);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(20, 8, 30, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 60px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PAUSED', FIELD.width / 2, 350);
  ctx.font = '22px sans-serif';
  ctx.fillText('Press P to keep running', FIELD.width / 2, 400);
}

/** Draw one frame of the world, then the screen that sits over it. */
export function render(ctx, world, screen, best) {
  drawSky(ctx, world);
  drawFarmBackdrop(ctx, world);
  drawGround(ctx, world);
  drawGate(ctx, world, screen);
  for (const pickup of world.pickups) {
    if (!pickup.active) continue;
    if (pickup.kind === KIND_CORN) drawCorn(ctx, pickup);
    if (pickup.kind === KIND_PIE) drawPie(ctx, pickup);
  }
  for (const obstacle of world.obstacles) {
    if (obstacle.kind === KIND_FENCE) drawFence(ctx, obstacle);
    if (obstacle.kind === KIND_HAY) drawHay(ctx, obstacle);
    if (obstacle.kind === KIND_OVEN) drawOven(ctx, obstacle, world.time);
    if (obstacle.kind === KIND_BLADE) drawBlade(ctx, obstacle, world.time);
  }
  drawFarmer(ctx, world, screen);
  drawTurkey(ctx, world.turkey, world.time);
  if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(ctx, world);
  if (screen === SCREEN_TITLE) drawTitle(ctx, world, best);
  if (screen === SCREEN_OVER) drawEnd(ctx, world, false);
  if (screen === SCREEN_WIN) drawEnd(ctx, world, true);
  if (screen === SCREEN_PAUSED) drawPaused(ctx);
}
