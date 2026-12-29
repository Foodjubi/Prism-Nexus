import type { BonusConfig } from "../../engine/types.ts";
export const bonusConfig: BonusConfig = {
  scatterCount: 4,
  freeCount: 5,
  retrigger: false,
  reactor: { enabled: true, fragments: 250, reward: "2500000" },
};
