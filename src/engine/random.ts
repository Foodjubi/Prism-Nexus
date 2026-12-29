import type { RandomProvider } from "./types.ts";
export function seededRandom(seed: number): RandomProvider {
  let x = seed >>> 0;
  return {
    next() {
      x = (x + 0x6d2b79f5) >>> 0;
      let t = x;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
  };
}
export function weighted<T>(
  items: readonly T[],
  weight: (item: T) => number,
  rng: RandomProvider,
): T {
  const total = items.reduce((a, x) => a + weight(x), 0);
  if (!Number.isFinite(total) || total <= 0) throw Error("Poids invalides");
  const n = rng.next();
  if (!Number.isFinite(n) || n < 0 || n >= 1)
    throw Error("Source aléatoire invalide");
  let v = n * total;
  for (const x of items) {
    v -= weight(x);
    if (v < 0) return x;
  }
  throw Error("Tirage pondéré invalide");
}
