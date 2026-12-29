import type { MachineConfig } from "../../engine/types.ts";
import { symbols } from "./symbols.config.ts";
import { difficulties } from "./difficulties.config.ts";
import { multiplierConfig } from "./multipliers.config.ts";
import { bonusConfig } from "./bonuses.config.ts";
import { theme } from "./theme.config.ts";
export const machine: MachineConfig = {
  id: "nebula-forge",
  name: "Nebula Forge",
  description:
    "Forge des minéraux stellaires : chute verticale et addition des multiplicateurs.",
  descriptionEn:
    "Forge stellar minerals: vertical gravity and summed multipliers.",
  symbols,
  difficulties,
  multipliers: multiplierConfig,
  cascade: "gravity",
  bonus: bonusConfig,
  theme,
  unlockLevel: 3,
  maxCascades: 500,
};
