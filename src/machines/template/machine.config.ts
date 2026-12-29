import type { MachineConfig } from "../../engine/types.ts";
import { symbols } from "./symbols.config.ts";
import { difficulties } from "./difficulties.config.ts";
import { multiplierConfig } from "./multipliers.config.ts";
import { bonusConfig } from "./bonuses.config.ts";
import { theme } from "./theme.config.ts";
export const machine: MachineConfig = {
  id: "crystal-rush",
  name: "Crystal Rush",
  description: "Explorez un champ de cristaux énergétiques et leurs cascades.",
  descriptionEn:
    "Explore a field of energetic crystals and cascading clusters.",
  symbols,
  difficulties,
  multipliers: multiplierConfig,
  cascade: "magic",
  bonus: bonusConfig,
  theme,
  unlockLevel: 1,
  maxCascades: 500,
};
