// Keyboard and mouse, reduced to the few fresh presses the world needs.
// A press is consumed once, so holding Space does not keep jumping.
export function makeInput() {
  return { jump: false, slide: false, restart: false, pause: false, mute: false, anyKey: false };
}

const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW']);
const SLIDE_KEYS = new Set(['ArrowDown', 'KeyS']);
const RESTART_KEYS = new Set(['KeyR', 'Enter']);

export function listenInput(input, onPress) {
  function pressJump() {
    input.jump = true;
    input.anyKey = true;
    if (onPress) onPress();
  }
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (JUMP_KEYS.has(event.code)) {
      event.preventDefault();
      pressJump();
    } else if (SLIDE_KEYS.has(event.code)) {
      event.preventDefault();
      input.slide = true;
      input.anyKey = true;
    } else if (RESTART_KEYS.has(event.code)) {
      input.restart = true;
      input.anyKey = true;
    } else if (event.code === 'KeyP') {
      input.pause = true;
      input.anyKey = true;
    } else if (event.code === 'KeyM') {
      input.mute = true;
      input.anyKey = true;
    }
  });
  window.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    pressJump();
  });
}

/** Clear the one-shot presses after the world has read them. */
export function consumeInput(input) {
  input.jump = false;
  input.slide = false;
  input.restart = false;
  input.pause = false;
  input.mute = false;
  input.anyKey = false;
}
