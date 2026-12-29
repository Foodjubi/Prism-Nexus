import type { MachineConfig, DifficultyProfile } from "./types.ts";
import { MachineEngine } from "./machine-engine.ts";
import { seededRandom } from "./random.ts";
export function simulate(
  config: MachineConfig,
  profile: DifficultyProfile,
  count: number,
  seed = 42,
  bet = 10000n,
) {
  if (!Number.isSafeInteger(count) || count < 1 || count > 10000000)
    throw Error("Nombre de tours invalide");
  const engine = new MachineEngine(config, seededRandom(seed));
  let gross = 0n,
    paid = 0n,
    totalFree = 0,
    wins = 0,
    netWins = 0,
    netLoss = 0n,
    max = 0n,
    cascades = 0,
    bonuses = 0,
    groups = 0,
    multEvents = 0,
    mean = 0,
    m2 = 0,
    aborted = 0,
    reactorPoints = 0;
  const histogram: Record<string, number> = {
    "0": 0,
    "0–1×": 0,
    "1–5×": 0,
    "5–20×": 0,
    "20×+": 0,
  };
  for (let i = 0; i < count; i++) {
    try {
      let r = engine.spin(profile, bet),
        value = BigInt(r.reward),
        free = r.freeAwarded,
        carry = r.finalLevels,
        localCascades = r.frames.length,
        localFragments = r.fragments,
        localGroups = r.frames.reduce((a, f) => a + f.groups.length, 0),
        localMult = r.frames.filter((f) =>
          f.groups.some(
            (g) =>
              BigInt(g.multiplierNumerator) > BigInt(g.multiplierDenominator),
          ),
        ).length,
        localFree = 0;
      const hit = free > 0;
      while (free > 0) {
        if (localFree >= 10000) throw Error("Limite technique de bonus");
        r = engine.spin(profile, bet, true, carry);
        carry = r.finalLevels;
        free = free - 1 + r.freeAwarded;
        localFree++;
        value += BigInt(r.reward);
        localCascades += r.frames.length;
        localFragments += r.fragments;
        localGroups += r.frames.reduce((a, f) => a + f.groups.length, 0);
        localMult += r.frames.filter((f) =>
          f.groups.some(
            (g) =>
              BigInt(g.multiplierNumerator) > BigInt(g.multiplierDenominator),
          ),
        ).length;
      }
      totalFree += localFree;
      if (hit) bonuses++;
      reactorPoints += localFragments;
      // Reactor claims excluded from spin return: separate cosmetic/progression reward.
      const n = i + 1 - aborted;
      paid += bet;
      gross += value;
      cascades += localCascades;
      groups += localGroups;
      multEvents += localMult;
      if (value > 0n) wins++;
      if (value > bet) netWins++;
      if (value < bet) netLoss += bet - value;
      if (value > max) max = value;
      const ratio = Number(value) / Number(bet),
        delta = ratio - mean;
      mean += delta / n;
      m2 += delta * (ratio - mean);
      histogram[
        value === 0n
          ? "0"
          : value < bet
            ? "0–1×"
            : value < bet * 5n
              ? "1–5×"
              : value < bet * 20n
                ? "5–20×"
                : "20×+"
      ]++;
    } catch (e) {
      if (e instanceof Error && /Limite technique/.test(e.message)) aborted++;
      else throw e;
    }
  }
  const completed = count - aborted;
  return {
    machine: config.id,
    profile: profile.id,
    count,
    completed,
    aborted,
    seed,
    returnEstimate: paid ? Number((gross * 1000000n) / paid) / 10000 : null,
    winFrequency: completed ? wins / completed : null,
    netWinFrequency: completed ? netWins / completed : null,
    averageGain: completed ? (gross / BigInt(completed)).toString() : "0",
    averageLoss: completed ? (netLoss / BigInt(completed)).toString() : "0",
    volatility: completed > 1 ? Math.sqrt(m2 / (completed - 1)) : null,
    averageCascades: completed ? cascades / completed : null,
    bonusFrequency: completed ? bonuses / completed : null,
    freeSpins: totalFree,
    groups,
    multiplierFrames: multEvents,
    multiplierFrameFrequency: cascades ? multEvents / cascades : 0,
    maxObserved: max.toString(),
    histogram,
    reactorPoints,
    grossUnits: gross.toString(),
    stakeUnits: paid.toString(),
    notes:
      "Estimation Monte Carlo, tours payants agrégés avec leurs tours gratuits. Réacteur et roue exclus. Volatilité = écart-type du rendement brut par mise.",
  };
}
