import type {
  MachineConfig,
  DifficultyProfile,
  Grid,
  RandomProvider,
  TurnResult,
  GroupResult,
  CascadeFrame,
  WinDetectionStrategy,
  PayoutStrategy,
  BonusStrategy,
  CascadeStrategy,
  MultiplierStrategy,
} from "./types.ts";
import { weighted } from "./random.ts";
import { clusterDetector } from "./clusters.ts";
import { cascades, multipliers, payout, scatterBonus } from "./strategies.ts";
import {
  winStrategies,
  payoutStrategies,
  bonusStrategies,
} from "./strategy-registry.ts";
import { spinProgressive } from "./progressive.ts";
import { validateConfig } from "./validate.ts";
export class MachineEngine {
  constructor(
    public readonly config: MachineConfig,
    private readonly rng: RandomProvider,
    private readonly detection: WinDetectionStrategy = winStrategies[
      config.strategies?.win ?? "cluster"
    ],
    private readonly pay: PayoutStrategy = payoutStrategies[
      config.strategies?.payout ?? "basisPoints"
    ],
    private readonly bonus: BonusStrategy = bonusStrategies[
      config.strategies?.bonus ?? "scatter"
    ],
    private readonly fills: Record<string, CascadeStrategy> = cascades,
    private readonly combines: Record<string, MultiplierStrategy> = multipliers,
  ) {
    validateConfig(config);
  }
  spin(
    profile: DifficultyProfile,
    bet: bigint,
    free = false,
    carry?: number[][],
    initial?: Grid,
  ): TurnResult {
    if (!this.config.difficulties.includes(profile))
      throw Error("Profil inconnu");
    if (bet < BigInt(profile.bet.minimum))
      throw Error("Mise minimale non respectée");
    if (this.config.progressive) return spinProgressive(this.config,profile,bet,this.rng,initial,this.detection,this.pay,free);
    const c = this.config,
      { rows, cols } = profile.grid;
    const generate = () =>
      weighted(c.symbols, (s) => profile.weights[s.id] ?? s.weight, this.rng)
        .id;
    let grid = initial
      ? initial.map((r) => r.slice())
      : Array.from({ length: rows }, () =>
          Array.from({ length: cols }, generate),
        );
    if (
      grid.length !== rows ||
      grid.some(
        (r) =>
          r.length !== cols ||
          r.some((s) => !c.symbols.some((d) => d.id === s)),
      )
    )
      throw Error("Plateau invalide");
    let levels = Array.from({ length: rows }, (_, r) =>
      Array.from({ length: cols }, (_, col) =>
        free && c.multipliers.preserveFree
          ? Math.min(
              c.multipliers.levels.length,
              Math.max(-1, carry?.[r]?.[col] ?? 0),
            )
          : 0,
      ),
    );
    const freeAwarded = this.bonus.trigger(grid, c, free),
      frames: CascadeFrame[] = [];
    let reward = 0n,
      fragments = 0;
    while (true) {
      const groups = this.detection.find(grid, c, profile);
      if (!groups.length) break;
      if (frames.length >= c.maxCascades)
        throw Error(
          "Limite technique de cascades atteinte : tour annulé, aucun débit.",
        );
      const matches: GroupResult[] = groups.map((g) => {
        const values = g.cells.map((cell) => ({
          cell,
          value:
            levels[cell.row][cell.col] > 0
              ? c.multipliers.levels[levels[cell.row][cell.col] - 1]
              : 1,
        }));
        const m = this.combines[c.multipliers.strategy].combine(
          values.filter((v) => v.value > 1).map((v) => BigInt(v.value)),
        );
        const s = c.symbols.find((s) => s.id === g.symbol)!;
        return {
          ...g,
          base: this.pay
            .calculate(bet, s, g.cells.length, profile, { num: 1n, den: 1n })
            .toString(),
          reward: this.pay
            .calculate(bet, s, g.cells.length, profile, m)
            .toString(),
          multiplierNumerator: m.num.toString(),
          multiplierDenominator: m.den.toString(),
          multipliers: values,
        };
      });
      const paid = matches.reduce((a, g) => a + BigInt(g.reward), 0n);
      reward += paid;
      const cells = matches.flatMap((g) => g.cells);
      fragments += cells.length;
      frames.push({
        grid: grid.map((r) => r.slice()),
        levels: levels.map((r) => r.slice()),
        groups: matches,
        reward: paid.toString(),
      });
      for (const { row, col } of cells) {
        const prev = levels[row][col];
        levels[row][col] =
          prev === 0 && c.multipliers.appearance === "second-hit"
            ? -1
            : Math.min(c.multipliers.levels.length, Math.max(0, prev) + 1);
      }
      grid = this.fills[c.cascade].fill(grid, cells, generate);
    }
    return {
      frames,
      finalGrid: grid,
      finalLevels: levels,
      reward: reward.toString(),
      freeAwarded,
      fragments,
    };
  }
}
