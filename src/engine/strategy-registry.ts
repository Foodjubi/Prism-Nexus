import { clusterDetector } from "./clusters.ts";
import { cascades, multipliers, payout, scatterBonus } from "./strategies.ts";
import type {
  WinDetectionStrategy,
  PayoutStrategy,
  BonusStrategy,
  CascadeStrategy,
  MultiplierStrategy,
} from "./types.ts";
export const winStrategies: Record<string, WinDetectionStrategy> = {
  cluster: clusterDetector,
};
export const payoutStrategies: Record<string, PayoutStrategy> = {
  basisPoints: payout,
};
export const bonusStrategies: Record<string, BonusStrategy> = {
  scatter: scatterBonus,
};
function add<T>(map: Record<string, T>, id: string, strategy: T) {
  if (!/^[a-zA-Z][a-zA-Z0-9-]{0,60}$/.test(id) || Object.hasOwn(map, id))
    throw Error("Stratégie invalide ou dupliquée : " + id);
  Object.defineProperty(map, id, { value: strategy, enumerable: true });
}
export const registerStrategy = {
  win: (id: string, s: WinDetectionStrategy) => add(winStrategies, id, s),
  payout: (id: string, s: PayoutStrategy) => add(payoutStrategies, id, s),
  bonus: (id: string, s: BonusStrategy) => add(bonusStrategies, id, s),
  cascade: (id: string, s: CascadeStrategy) => add(cascades, id, s),
  multiplier: (id: string, s: MultiplierStrategy) => add(multipliers, id, s),
};
