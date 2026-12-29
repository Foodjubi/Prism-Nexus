// Each symbol defines integer basis points in symbols.config.ts.
import { symbols } from "./symbols.config.ts";
export const payouts = Object.fromEntries(
  symbols.map((s) => [s.id, s.payouts]),
);
