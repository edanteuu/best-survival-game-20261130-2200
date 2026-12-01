// Seeded randomness for ASHFALL v3: the same seed always grows the same
// island, which is what makes the screenshot scenes repeatable.

export function createRandom(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Deterministic pick from an array with a seeded random. */
export function pick(rand, arr) {
  return arr[Math.floor(rand() * arr.length)];
}

/** Seeded integer in [lo, hi], inclusive. */
export function randInt(rand, lo, hi) {
  return lo + Math.floor(rand() * (hi - lo + 1));
}
