// A tiny seeded random source, so one seed always replays the same farm.
// Mulberry32: small, fast, and good enough for spawning fences and corn.
export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick an integer in [min, max] from the rng. */
export function pickInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

/** Pick one element of an array from the rng. */
export function pickOne(rng, items) {
  return items[Math.floor(rng() * items.length)];
}
