import type { MultipliersConfig } from "../../engine/types.ts";
export const multiplierConfig: MultipliersConfig = {
  levels: [2, 4, 8, 16, 32, 64, 128, 256, 512, 1024],
  strategy: "product",
  appearance: "first-hit",
  preserveFree: true,
};
