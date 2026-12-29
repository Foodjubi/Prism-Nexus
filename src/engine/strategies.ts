import type {
  CascadeStrategy,
  MultiplierStrategy,
  PayoutStrategy,
  BonusStrategy,
} from "./types.ts";
const replace: CascadeStrategy = {
  fill(grid, cells, generate) {
    const g = grid.map((r) => r.slice());
    for (const { row, col } of cells) g[row][col] = generate();
    return g;
  },
};
export const cascades: Record<string, CascadeStrategy> = {
  magic: replace,
  direct: replace,
  gravity: {
    fill(grid, cells, generate) {
      const g = grid.map((r) => r.slice());
      const removed = new Set(cells.map((c) => c.row + "," + c.col));
      for (let c = 0; c < g[0].length; c++) {
        const keep = g
          .map((r, i) => ({ s: r[c], i }))
          .filter((x) => !removed.has(x.i + "," + c))
          .map((x) => x.s);
        const added = Array.from({ length: g.length - keep.length }, generate);
        [...added, ...keep].forEach((v, i) => (g[i][c] = v));
      }
      return g;
    },
  },
};
export const multipliers: Record<string, MultiplierStrategy> = {
  product: {
    combine: (v) => ({ num: v.reduce((a, b) => a * b, 1n), den: 1n }),
  },
  sum: {
    combine: (v) => ({
      num: v.length ? v.reduce((a, b) => a + b, 0n) : 1n,
      den: 1n,
    }),
  },
  max: {
    combine: (v) => ({ num: v.reduce((a, b) => (a > b ? a : b), 1n), den: 1n }),
  },
  mean: {
    combine: (v) => ({
      num: v.length ? v.reduce((a, b) => a + b, 0n) : 1n,
      den: BigInt(v.length || 1),
    }),
  },
};
export const payout: PayoutStrategy = {
  calculate(bet, symbol, size, profile, mult) {
    const tiers = Object.keys(symbol.payouts)
      .map(Number)
      .filter((t) => t <= size);
    const bps = tiers.length ? symbol.payouts[String(Math.max(...tiers))] : 0;
    // Round down once, to hundredths of one token; no payout cap.
    return (
      (bet * BigInt(bps) * BigInt(profile.payoutScaleBps) * mult.num) /
      (100000000n * mult.den)
    );
  },
};
export const scatterBonus: BonusStrategy = {
  trigger(grid, config, free) {
    if (free && !config.bonus.retrigger) return 0;
    const scatter = new Set(
      config.symbols.filter((s) => s.kind === "scatter").map((s) => s.id),
    );
    return grid.flat().filter((s) => scatter.has(s)).length >=
      config.bonus.scatterCount
      ? config.bonus.freeCount
      : 0;
  },
};
