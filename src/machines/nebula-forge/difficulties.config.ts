import type { DifficultyProfile } from "../../engine/types.ts";
import { difficulties as base } from "../crystal-rush/difficulties.config.ts";
export const difficulties: DifficultyProfile[] = base.map((p, i) => ({
  ...p,
  grid: { rows: 5, cols: 5, minimum: 5, diagonal: i === 0 },
  weights: { ...p.weights },
  payoutScaleBps: [25000, 45000, 90000, 150000][i],
}));
