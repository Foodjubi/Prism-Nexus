import type { TurnRecord } from "./profile.ts";
export function statistics(turns: TurnRecord[]) {
  let stakes = 0n,
    gains = 0n,
    max = 0n,
    groups = 0,
    cascades = 0,
    largestCascade = 0,
    maxMultiplier = 1,
    bonus = 0,
    free = 0,
    wins = 0;
  for (const t of turns) {
    const g = BigInt(t.result.reward);
    stakes += BigInt(t.debit);
    gains += g;
    max = max > g ? max : g;
    if (g > 0n) wins++;
    if (t.free) free++;
    if (t.result.freeAwarded) bonus++;
    cascades += t.result.frames.length;
    largestCascade = Math.max(largestCascade, t.result.frames.length);
    for (const f of t.result.frames) {
      groups += f.groups.length;
      for (const group of f.groups)
        for (const m of group.multipliers)
          maxMultiplier = Math.max(maxMultiplier, m.value);
    }
  }
  return {
    count: turns.length,
    stakes,
    gains,
    net: gains - stakes,
    max,
    groups,
    cascades,
    largestCascade,
    maxMultiplier,
    bonus,
    free,
    winRate: turns.length ? wins / turns.length : 0,
  };
}
