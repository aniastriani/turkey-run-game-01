// Tiny WebAudio bleeps, made from oscillators, no sound files at all.
// Everything is quiet until the player first presses a key, as browsers ask.
export function makeSound() {
  const sound = { ctx: null, muted: false };
  return sound;
}

function ensure(sound) {
  if (sound.ctx === null) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    sound.ctx = new AudioContext();
  }
  if (sound.ctx.state === 'suspended') sound.ctx.resume();
  return sound.ctx;
}

function beep(sound, frequency, seconds, type, volume) {
  if (sound.muted) return;
  const ctx = ensure(sound);
  if (ctx === null) return;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, ctx.currentTime);
  gain.gain.setValueAtTime(volume, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
  oscillator.connect(gain);
  gain.connect(ctx.destination);
  oscillator.start();
  oscillator.stop(ctx.currentTime + seconds);
}

export function playJump(sound) {
  beep(sound, 420, 0.14, 'square', 0.08);
}

export function playCorn(sound) {
  beep(sound, 880, 0.1, 'sine', 0.1);
  setTimeout(() => beep(sound, 1320, 0.12, 'sine', 0.08), 60);
}

export function playHit(sound) {
  beep(sound, 140, 0.25, 'sawtooth', 0.14);
}

export function playWin(sound) {
  [523, 659, 784, 1046].forEach((frequency, index) => {
    setTimeout(() => beep(sound, frequency, 0.22, 'triangle', 0.12), index * 110);
  });
}

export function playLose(sound) {
  [392, 330, 262, 196].forEach((frequency, index) => {
    setTimeout(() => beep(sound, frequency, 0.25, 'triangle', 0.1), index * 130);
  });
}
