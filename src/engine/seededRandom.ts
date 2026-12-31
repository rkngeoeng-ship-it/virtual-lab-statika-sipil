/**
 * Deterministic PRNG seeded by NIM + module/exam key so every student
 * receives unique, reproducible, and cleanly solvable statics parameters.
 */
export function hashString(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function createSeededRng(seedKey: string): () => number {
  let a = hashString(seedKey) || 123456789;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pickFrom<T>(rng: () => number, items: readonly T[]): T {
  const idx = Math.floor(rng() * items.length);
  return items[Math.min(idx, items.length - 1)];
}

export function randomStep(rng: () => number, min: number, max: number, step: number): number {
  const count = Math.floor((max - min) / step) + 1;
  const val = min + Math.floor(rng() * count) * step;
  return Number(val.toFixed(4));
}

export function round2(n: number): number {
  if (Math.abs(n) < 1e-9) return 0;
  return Math.round(n * 100) / 100;
}

export function round3(n: number): number {
  if (Math.abs(n) < 1e-9) return 0;
  return Math.round(n * 1000) / 1000;
}

export function checkNumericTolerance(
  userVal: number,
  expectedVal: number,
  relTol = 0.02,
  absTol = 0.15
): boolean {
  if (!Number.isFinite(userVal)) return false;
  const diff = Math.abs(userVal - expectedVal);
  return diff <= Math.max(absTol, Math.abs(expectedVal) * relTol);
}
