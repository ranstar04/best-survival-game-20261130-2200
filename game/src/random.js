// Seeded randomness for Emberfall: one mulberry32 stream per world, so a
// seed always grows the same vale and the screenshot scenes are repeatable.
export function makeRng(seed) {
  // Normalise the seed: a NaN or fractional seed from a URL still grows a
  // deterministic world instead of silently falling back to zero.
  let a = (Math.floor(Number(seed)) || 1) >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function range(rng, lo, hi) {
  return lo + rng() * (hi - lo);
}

export function int(rng, lo, hi) {
  return Math.floor(range(rng, lo, hi + 1));
}

// Pick one element, weighted by the given weights.
export function pickWeighted(rng, entries) {
  let total = 0;
  for (const [, w] of entries) total += w;
  let roll = rng() * total;
  for (const [value, w] of entries) {
    roll -= w;
    if (roll <= 0) return value;
  }
  return entries[entries.length - 1][0];
}
