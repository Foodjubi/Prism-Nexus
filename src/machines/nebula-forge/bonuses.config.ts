import type { BonusConfig } from "../../engine/types.ts";
export const bonusConfig: BonusConfig = {
  scatterCount: 3,
  freeCount: 5,
  retrigger: false,
  reactor: { enabled: false, fragments: 250, reward: "2500000" },
};
