import type { MachineConfig } from "./types.ts";
import { cascades, multipliers } from "./strategies.ts";
import {
  winStrategies,
  payoutStrategies,
  bonusStrategies,
} from "./strategy-registry.ts";
const int = (n: unknown, min: number, max: number) =>
  typeof n === "number" && Number.isSafeInteger(n) && n >= min && n <= max;
const money = (s: unknown) => typeof s === "string" && /^\d{1,100}$/.test(s);
const str = (s: unknown) =>
  typeof s === "string" && s.length > 0 && s.length <= 500;
const id = (s: unknown) =>
  typeof s === "string" && /^[a-z][a-z0-9-]{0,60}$/.test(s);
const need = (v: unknown, msg: string) => {
  if (!v) throw Error("Configuration : " + msg);
};
export function validateConfig(c: MachineConfig): MachineConfig {
  need(
    c && id(c.id) && str(c.name) && str(c.description) && str(c.descriptionEn),
    "identité",
  );
  need(
    Array.isArray(c.symbols) && c.symbols.length >= 2 && c.symbols.length <= 64,
    "symboles",
  );
  need(
    new Set(c.symbols.map((s) => s.id)).size === c.symbols.length,
    "identifiants de symboles dupliqués",
  );
  for (const s of c.symbols) {
    need(
      id(s.id) &&
        str(s.name) &&
        str(s.nameEn) &&
        str(s.rarity) &&
        /^#[0-9a-f]{6}$/i.test(s.color) &&
        id(s.asset) &&
        ["gem", "wild", "scatter"].includes(s.kind) &&
        int(s.weight, 0, 10000000),
      "symbole " + s.id,
    );
    need(
      s.payouts &&
        typeof s.payouts === "object" &&
        Object.entries(s.payouts).every(
          ([k, v]) =>
            /^[1-9]\d*$/.test(k) &&
            int(Number(k), 1, 400) &&
            int(v, 0, 1000000000),
        ),
      "table " + s.id,
    );
    if (s.kind === "gem")
      need(Object.keys(s.payouts).length > 0, "table de gain absente");
  }
  need(
    c.symbols.some((s) => s.kind === "gem" && s.weight > 0),
    "aucun joyau",
  );
  need(
    Array.isArray(c.difficulties) &&
      c.difficulties.length > 0 &&
      c.difficulties.length <= 20,
    "profils",
  );
  need(
    new Set(c.difficulties.map((p) => p.id)).size === c.difficulties.length,
    "profils dupliqués",
  );
  for (const p of c.difficulties) {
    const g = p.grid;
    need(
      id(p.id) &&
        str(p.name) &&
        str(p.nameEn) &&
        str(p.volatility) &&
        str(p.volatilityEn) &&
        g &&
        int(g.rows, 2, 20) &&
        int(g.cols, 2, 20) &&
        int(g.minimum, 2, g.rows * g.cols) &&
        typeof g.diagonal === "boolean",
      "grille/profil",
    );
    need(
      p.weights &&
        Object.entries(p.weights).every(
          ([k, v]) => c.symbols.some((s) => s.id === k) && int(v, 0, 10000000),
        ) &&
        c.symbols.some(
          (s) => s.kind === "gem" && (p.weights[s.id] ?? s.weight) > 0,
        ),
      "poids du profil",
    );
    need(
      int(p.payoutScaleBps, 1, 10000000) &&
        p.bet &&
        money(p.bet.minimum) &&
        BigInt(p.bet.minimum) > 0n &&
        Array.isArray(p.bet.presets) &&
        p.bet.presets.every(
          (x) => money(x) && BigInt(x) >= BigInt(p.bet.minimum),
        ),
      "mises/gains",
    );
  }
  need(
    c.multipliers &&
      Array.isArray(c.multipliers.levels) &&
      c.multipliers.levels.length > 0 &&
      c.multipliers.levels.length <= 100 &&
      c.multipliers.levels.every(
        (x, i, a) => int(x, 2, 1000000000) && (i === 0 || x > a[i - 1]),
      ) &&
      Object.hasOwn(multipliers, c.multipliers.strategy) &&
      typeof c.multipliers.preserveFree === "boolean" &&
      ["first-hit", "second-hit"].includes(c.multipliers.appearance),
    "multiplicateurs",
  );
  need(
    Object.hasOwn(cascades, c.cascade) &&
      int(c.maxCascades, 1, 10000) &&
      int(c.unlockLevel, 1, 100000),
    "cascade/déblocage",
  );
  need(
    c.bonus &&
      int(c.bonus.scatterCount, 1, 400) &&
      int(c.bonus.freeCount, 0, 100) &&
      typeof c.bonus.retrigger === "boolean" &&
      c.bonus.reactor &&
      typeof c.bonus.reactor.enabled === "boolean" &&
      int(c.bonus.reactor.fragments, 1, 100000000) &&
      money(c.bonus.reactor.reward),
    "bonus",
  );
  need(
    c.theme &&
      /^#[0-9a-f]{6}$/i.test(c.theme.accent) &&
      /^#[0-9a-f]{6}$/i.test(c.theme.background) &&
      str(c.theme.logo),
    "thème",
  );
  need(
    !c.strategies ||
      (Object.hasOwn(winStrategies, c.strategies.win ?? "cluster") &&
        Object.hasOwn(payoutStrategies, c.strategies.payout ?? "basisPoints") &&
        Object.hasOwn(bonusStrategies, c.strategies.bonus ?? "scatter")),
    "stratégies",
  );
  return c;
}
