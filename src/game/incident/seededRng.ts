// Deterministic seeded RNG (mulberry32) — a given seed reproduces the same sequence, so a generated incident can
// be replayed exactly from its seed. Tiny, allocation-free, no deps.
export type Rng = () => number; // returns [0, 1)

export function makeRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Inclusive integer in [min, max].
export function randInt(rng: Rng, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

export function pick<T>(rng: Rng, arr: readonly T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

// A fresh 32-bit seed for a new generation.
export function randSeed(): number {
  return (Math.floor(Math.random() * 0xffffffff)) >>> 0;
}
