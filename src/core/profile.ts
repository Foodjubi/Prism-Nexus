import {validateOffline,type OfflineConfig} from "../v51/config.ts";
import { assertV4, type V4State } from "../v4/state.ts";
import type {
  MachineConfig,
  TurnResult,
  DifficultyProfile,
  RandomProvider,
} from "../engine/types.ts";
import { MachineEngine } from "../engine/machine-engine.ts";
import { weighted } from "../engine/random.ts";
import {
  cosmetics,
  type EquippedSlots,
  type CosmeticSlot,
} from "./customization.ts";

export interface Settings {
  language: "fr" | "en";
  music: number;
  effects: number;
  vibrations: boolean;
  animation: "normal" | "fast" | "reduced";
  glow: boolean;
  colorblind: boolean;
  theme: "night" | "deep";
  pauseMinutes: number;
  track?: number;
  shuffle?: boolean;
  quality?: "high" | "standard";
  muted?: boolean;
  shopLayout?: "carousel" | "list";
  plinkoRows?: 12 | 16;
}
export interface Transaction {
  id: string;
  at: number;
  kind:
    "initial" | "bet" | "win" | "daily" | "cosmetic" | "progress" | "reactor";
  amount: string;
  balance: string;
  machine?: string;
  ref?: string;
}
export interface TurnRecord {
  id: string;
  at: number;
  machine: string;
  profile: string;
  stake: string;
  debit: string;
  result: TurnResult;
  free: boolean;
  balance: string;
}
export interface FreeState {
  remaining: number;
  stake: string;
  machine: string;
  profile: string;
  levels: number[][];
}
export interface DailyRecord {
  id: string;
  at: number;
  sector: string;
}
export interface Profile {
  offline?: OfflineConfig;
  v4?: V4State;
  version: 1;
  id: string;
  nickname: string;
  avatar: string;
  created: number;
  balance: string;
  xp: number;
  inventory: string[];
  equipped: string;
  equippedSlots?: EquippedSlots;
  discovered?: string[];
  claimedObjectives?: string[];
  achievements: string[];
  settings: Settings;
  transactions: Transaction[];
  turns: TurnRecord[];
  daily: DailyRecord[];
  free: FreeState | null;
  fragments: Record<string, number>;
  claimedReactors: number;
  secondsPlayed: number;
}
export type DailySector = {
  id: string;
  label: string;
  labelEn: string;
  weight: number;
  reward: string;
  cosmetic?: string;
};
const cash = [
  5000, 7500, 10000, 15000, 20000, 25000, 40000, 50000, 75000, 100000, 150000,
  250000, 500000, 1000000,
];
export const sectors: DailySector[] = [
  ...cash.map((v, i) => ({
    id: "token-" + i,
    label: v.toLocaleString("fr-FR") + " J",
    labelEn: v.toLocaleString("en-US") + " T",
    weight: [28, 22, 18, 14, 12, 10, 8, 7, 5, 4, 3, 2, 1, 1][i],
    reward: (BigInt(v) * 100n).toString(),
  })),
  {
    id: "aura",
    label: "Aura",
    labelEn: "Aura",
    weight: 4,
    reward: "0",
    cosmetic: "aura",
  },
  {
    id: "nova",
    label: "Nova",
    labelEn: "Nova",
    weight: 2,
    reward: "0",
    cosmetic: "nova",
  },
];
export { cosmetics } from "./customization.ts";
export const defaultSettings: Settings = {
  language: "fr",
  music: 0.35,
  effects: 0.5,
  vibrations: false,
  animation: "normal",
  glow: true,
  colorblind: false,
  theme: "night",
  pauseMinutes: 0,
  track: 0, shuffle:false, quality:"high", muted:false,
};
export const level = (p: Profile) => 1 + Math.floor(p.xp / 100);
export const DAILY_MS = 86400000;
export const dailyRemaining = (p: Profile, now: number) =>
  Math.max(0, (p.daily.at(-1)?.at ?? now - DAILY_MS) + DAILY_MS - now);
export const duplicate = <T>(p: T): T => JSON.parse(JSON.stringify(p)) as T;
export function transaction(
  p: Profile,
  kind: Transaction["kind"],
  amount: bigint,
  at: number,
  id: string,
  machine?: string,
  ref?: string,
) {
  if (p.transactions.some((t) => t.id === id))
    throw Error("Transaction dupliquée");
  const balance = BigInt(p.balance) + amount;
  if (balance < 0n) throw Error("Solde insuffisant");
  p.balance = balance.toString();
  p.transactions.push({
    id,
    at,
    kind,
    amount: amount.toString(),
    balance: p.balance,
    machine,
    ref,
  });
}
export function createProfile(
  nickname: string,
  id: string,
  now = Date.now(),
): Profile {
  const p: Profile = {
    version: 1,
    id,
    nickname: nickname.trim(),
    avatar: "pilot",
    created: now,
    balance: "0",
    xp: 0,
    inventory: [],
    equipped: "",
    equippedSlots: {},
    discovered: [],
    claimedObjectives: [],
    achievements: [],
    settings: { ...defaultSettings },
    transactions: [],
    turns: [],
    daily: [],
    free: null,
    fragments: {},
    claimedReactors: 0,
    secondsPlayed: 0,
  };
  if (!p.nickname || p.nickname.length > 24)
    throw Error("Pseudo : 1 à 24 caractères");
  transaction(p, "initial", 100000000n, now, id + "-initial");
  return p;
}
export function playTurn(
  p: Profile,
  m: MachineConfig,
  profile: DifficultyProfile,
  bet: bigint,
  rng: RandomProvider,
  id: string,
  now = Date.now(),
): { profile: Profile; turn: TurnRecord } {
  if (p.turns.some((t) => t.id === id)) throw Error("Tour déjà enregistré");
  if (level(p) < m.unlockLevel) throw Error("Machine verrouillée");
  const next = duplicate(p),
    free = !!next.free;
  if (
    free &&
    (next.free!.machine !== m.id || next.free!.profile !== profile.id)
  )
    throw Error("Terminez les tours gratuits de cette machine");
  const stake = free ? BigInt(next.free!.stake) : bet;
  if (stake < BigInt(profile.bet.minimum))
    throw Error("Mise minimale non respectée");
  if (!free && stake > BigInt(next.balance)) throw Error("Solde insuffisant");
  const result = new MachineEngine(m, rng).spin(
    profile,
    stake,
    free,
    next.free?.levels,
  );
  if (!free) transaction(next, "bet", -stake, now, id + "-bet", m.id, id);
  transaction(next, "win", BigInt(result.reward), now, id + "-win", m.id, id);
  const remaining =
    (next.free?.remaining ?? 0) - (free ? 1 : 0) + result.freeAwarded;
  next.free =
    remaining > 0
      ? {
          remaining,
          stake: stake.toString(),
          machine: m.id,
          profile: profile.id,
          levels: result.finalLevels,
        }
      : null;
  if (m.bonus.reactor.enabled)
    next.fragments[m.id] = (next.fragments[m.id] ?? 0) + result.fragments;
  const oldLevel = level(next);
  next.xp += 10;
  if (!m.progressive && level(next) > oldLevel)
    transaction(next, "progress", 500000n, now, id + "-level");
  if (!next.achievements.includes("first-turn"))
    next.achievements.push("first-turn");
  if (result.frames.length >= 3 && !next.achievements.includes("cascade-3"))
    next.achievements.push("cascade-3");
  const turn: TurnRecord = {
    id,
    at: now,
    machine: m.id,
    profile: profile.id,
    stake: stake.toString(),
    debit: free ? "0" : stake.toString(),
    result,
    free,
    balance: next.balance,
  };
  next.turns.push(turn);
  next.discovered = Array.from(new Set([...(next.discovered ?? []), m.id]));
  return { profile: next, turn };
}
export function spinDaily(
  p: Profile,
  rng: RandomProvider,
  id: string,
  now = Date.now(),
) {
  if (dailyRemaining(p, now) > 0 || p.daily.some((d) => d.id === id))
    throw Error("Roue indisponible");
  const s = weighted(sectors, (a) => a.weight, rng),
    next = duplicate(p);
  if (s.cosmetic) {
    if (!next.inventory.includes(s.cosmetic)) next.inventory.push(s.cosmetic);
    else transaction(next, "daily", 500000n, now, id + "-daily");
  } else transaction(next, "daily", BigInt(s.reward), now, id + "-daily");
  next.daily.push({ id, at: now, sector: s.id });
  return { profile: next, sector: s };
}
export function buyCosmetic(
  p: Profile,
  id: string,
  txid: string,
  now = Date.now(),
): Profile {
  const c = cosmetics.find((x) => x.id === id);
  if (!c || p.inventory.includes(id)) throw Error("Cosmétique indisponible");
  const next = duplicate(p);
  transaction(next, "cosmetic", -BigInt(p.v4?.arcade?.config.cosmeticPrices?.[id]??c.price), now, txid);
  next.inventory.push(id);
  return next;
}
export function equipCosmetic(p: Profile, id: string): Profile {
  const c = cosmetics.find((x) => x.id === id);
  if (!c || !p.inventory.includes(id)) throw Error("Cosmétique non possédé");
  const next = duplicate(p);
  next.equippedSlots = { ...next.equippedSlots, [c.slot]: id };
  if (c.slot === "avatar") next.equipped = id;
  return next;
}
export function unequipCosmetic(p: Profile, slot: CosmeticSlot): Profile {
  const next = duplicate(p);
  next.equippedSlots = { ...next.equippedSlots };
  delete next.equippedSlots[slot];
  if (slot === "avatar") next.equipped = "";
  return next;
}
export type Objective = {
  id: string;
  name: string;
  nameEn: string;
  description: string;
  descriptionEn: string;
  current: number;
  target: number;
  reward: string;
  free?: boolean;
};
export function objectives(p: Profile, now = Date.now()): Objective[] {
  const month = new Date(now).toISOString().slice(0, 7);
  return [
    {
      id: "discover-arcade",
      name: "Premier contact",
      nameEn: "First contact",
      description: "Découvrir un portail depuis la carte",
      descriptionEn: "Discover a portal on the map",
      current: new Set(p.discovered ?? []).size,
      target: 1,
      reward: "250000",
    },
    {
      id: "collector",
      name: "Collectionneur",
      nameEn: "Collector",
      description: "Posséder trois cosmétiques",
      descriptionEn: "Own three cosmetics",
      current: p.inventory.length,
      target: 3,
      reward: "500000",
    },
    {
      id: "explorer",
      name: "Explorateur des mondes",
      nameEn: "World explorer",
      description: "Découvrir deux portails",
      descriptionEn: "Discover two portals",
      current: new Set(p.discovered ?? []).size,
      target: 2,
      reward: "750000",
      free: true,
    },
    {
      id: "reactor-first",
      name: "Ingénieur prismatique",
      nameEn: "Prismatic engineer",
      description: "Résoudre le circuit du réacteur",
      descriptionEn: "Solve a reactor circuit",
      current: p.claimedReactors,
      target: 1,
      reward: "1000000",
    },
    {
      id: "season-" + month,
      name: "Expédition stellaire",
      nameEn: "Stellar expedition",
      description:
        "Découvrir un portail durant le mois (historique de tour local)",
      descriptionEn: "Explore a portal this month (local turn history)",
      current: new Set(
        p.turns
          .filter((t) => new Date(t.at).toISOString().slice(0, 7) === month)
          .map((t) => t.machine),
      ).size,
      target: 1,
      reward: "300000",
    },
  ];
}
export function discoverMachine(p: Profile, m: MachineConfig): Profile {
  if (level(p) < m.unlockLevel) throw Error("Machine verrouillée");
  const next = duplicate(p);
  next.discovered = Array.from(new Set([...(next.discovered ?? []), m.id]));
  return next;
}
export function claimObjective(
  p: Profile,
  objective: string,
  m: MachineConfig,
  id: string,
  now = Date.now(),
): Profile {
  const o = objectives(p, now).find((x) => x.id === objective);
  if (!o || o.current < o.target || (p.claimedObjectives ?? []).includes(o.id))
    throw Error("Objectif indisponible");
  if (o.free && p.free) throw Error("Terminez vos tours gratuits existants");
  const next = duplicate(p);
  next.claimedObjectives = [...(next.claimedObjectives ?? []), o.id];
  transaction(next, "progress", BigInt(o.reward), now, id, m.id, o.id);
  if (o.free) {
    const d = m.difficulties[0];
    next.free = {
      remaining: m.bonus.freeCount,
      stake: d.bet.minimum,
      machine: m.id,
      profile: d.id,
      levels: Array.from({ length: d.grid.rows }, () =>
        Array(d.grid.cols).fill(0),
      ),
    };
    if (!next.free.remaining) next.free = null;
  }
  return next;
}
export function reactorPattern(p: Profile, m: MachineConfig): number[] {
  const h =
    Array.from(m.id).reduce((a, c) => a + c.charCodeAt(0), 0) +
    p.claimedReactors * 31;
  return [
    h % 4,
    Math.floor(h / 3) % 4,
    Math.floor(h / 7) % 4,
    Math.floor(h / 11) % 4,
  ];
}
export function completeReactor(
  p: Profile,
  m: MachineConfig,
  rotations: number[],
  id: string,
  now = Date.now(),
): Profile {
  const target = reactorPattern(p, m);
  if (
    rotations.length !== target.length ||
    rotations.some((r, i) => r !== target[i])
  )
    throw Error("Circuit non aligné");
  return claimReactor(p, m, id, now);
}
export function claimReactor(
  p: Profile,
  m: MachineConfig,
  id: string,
  now = Date.now(),
): Profile {
  const b = m.bonus.reactor;
  if (!b.enabled || (p.fragments[m.id] ?? 0) < b.fragments)
    throw Error("Réacteur non chargé");
  const next = duplicate(p);
  next.fragments[m.id] -= b.fragments;
  next.claimedReactors++;
  transaction(next, "reactor", BigInt(b.reward), now, id, m.id);
  return next;
}
export function grantPracticeCredits(p: Profile,id: string,now=Date.now()): Profile {
  if (BigInt(p.balance)>=100n || p.free) throw Error("Recharge disponible uniquement si le solde est inférieur à 1 crédit.");
  const n=duplicate(p); transaction(n,"progress",1000000n,now,id); return n;
}
export function assertProfile(p: Profile): Profile {
  const invariant = (v: unknown) => {
    if (!v) throw Error("Sauvegarde invalide");
  };
  const isInt = (v: unknown) =>
    typeof v === "number" && Number.isSafeInteger(v) && v >= 0;
  const encoded = (v: unknown) =>
    typeof v === "string" && /^-?\d+$/.test(v);
  invariant(
    p &&
      p.version === 1 &&
      typeof p.id === "string" &&
      typeof p.nickname === "string" &&
      p.nickname.trim().length > 0 &&
      p.nickname.length <= 24 &&
      isInt(p.created) &&
      isInt(p.xp) &&
      encoded(p.balance) &&
      BigInt(p.balance) >= 0n &&
      ["pilot", "orb", "nova"].includes(p.avatar),
  );
  if(p.offline)validateOffline(p.offline);
  invariant(p.settings.plinkoRows===undefined||p.settings.plinkoRows===12||p.settings.plinkoRows===16);
  invariant(p.settings.shopLayout===undefined||p.settings.shopLayout==="carousel"||p.settings.shopLayout==="list");
  invariant(
    Array.isArray(p.inventory) &&
      p.inventory.every((i) => cosmetics.some((c) => c.id === i)) &&
      Array.isArray(p.achievements) &&
      p.achievements.every((x) => typeof x === "string") &&
      Array.isArray(p.transactions) &&
      Array.isArray(p.turns) &&
      Array.isArray(p.daily) &&
      p.fragments &&
      Object.values(p.fragments).every(isInt) &&
      isInt(p.secondsPlayed) &&
      isInt(p.claimedReactors),
  );
  invariant(p.equipped === "" || p.inventory.includes(p.equipped));
  if (p.equippedSlots)
    invariant(
      Object.entries(p.equippedSlots).every(
        ([slot, id]) =>
          p.inventory.includes(id!) &&
          cosmetics.some((c) => c.id === id && c.slot === slot),
      ),
    );
  if (p.discovered)
    invariant(
      Array.isArray(p.discovered) &&
        p.discovered.every((x) => typeof x === "string"),
    );
  if (p.claimedObjectives)
    invariant(
      Array.isArray(p.claimedObjectives) &&
        new Set(p.claimedObjectives).size === p.claimedObjectives.length &&
        p.claimedObjectives.every((x) => typeof x === "string"),
    );
  let balance = 0n;
  const ids = new Set<string>();
  const txById = new Map<string, Transaction>();
  for (const t of p.transactions) {
    invariant(
      typeof t.id === "string" &&
        !ids.has(t.id) &&
        encoded(t.amount) &&
        encoded(t.balance) &&
        isInt(t.at) &&
        [
          "initial",
          "bet",
          "win",
          "daily",
          "cosmetic",
          "progress",
          "reactor",
        ].includes(t.kind),
    );
    ids.add(t.id);
    txById.set(t.id, t);
    balance += BigInt(t.amount);
    invariant(balance >= 0n && balance === BigInt(t.balance));
  }
  invariant(
    balance === BigInt(p.balance) && p.transactions[0]?.kind === "initial",
  );
  const turns = new Set<string>();
  for (const t of p.turns) {
    invariant(
      typeof t.id === "string" &&
        !turns.has(t.id) &&
        isInt(t.at) &&
        typeof t.machine === "string" &&
        typeof t.profile === "string" &&
        encoded(t.stake) &&
        encoded(t.debit) &&
        BigInt(t.stake) > 0n &&
        BigInt(t.debit) >= 0n &&
        typeof t.free === "boolean" &&
        encoded(t.balance) &&
        t.result &&
        encoded(t.result.reward) &&
        BigInt(t.result.reward) >= 0n &&
        Array.isArray(t.result.frames) &&
        Array.isArray(t.result.finalGrid) &&
        Array.isArray(t.result.finalLevels) &&
        isInt(t.result.freeAwarded) &&
        isInt(t.result.fragments),
    );
    if (t.machine === "prism-nexus-v3") {
      const r=t.result;
      const validGrid=(g:unknown)=>Array.isArray(g)&&g.length===7&&g.every(row=>Array.isArray(row)&&row.length===7&&row.every(id=>["ruby","sapphire","emerald","amethyst","topaz","diamond","opal","alexandrite","scatter"].includes(id)));
      invariant(validGrid(r.initialGrid)&&validGrid(r.finalGrid)&&isInt(r.scatters)&&r.scatters!<=49&&encoded(r.maxMultiplier)&&encoded(r.nextMultiplier)&&BigInt(r.maxMultiplier!)>=1n&&BigInt(r.nextMultiplier!)>=1n&&r.appearances&&Object.values(r.appearances).every(isInt));
      invariant(r.scatters===r.finalGrid.flat().filter(id=>id==="scatter").length);
      let expected=1n;
      for(const f of r.frames) {
        invariant(validGrid(f.grid)&&validGrid(f.after)&&Array.isArray(f.moves)&&f.moves.length===49);
        for(const g of f.groups) {invariant(g.multiplierNumerator===String(expected)&&g.multiplierDenominator==="1");expected*=2n;}
        invariant(f.multiplierAfter===String(expected));
      }
      invariant(r.nextMultiplier===String(expected)&&r.maxMultiplier===String(expected>1n?expected/2n:1n));
    }
    turns.add(t.id);
    const win = txById.get(t.id + "-win"),
      bet = txById.get(t.id + "-bet");
    invariant(
      win?.amount === t.result.reward &&
        (t.free
          ? !bet && t.debit === "0"
          : bet?.amount === (-BigInt(t.stake)).toString() &&
            t.debit === t.stake),
    );
    let sum = 0n;
    for (const f of t.result.frames) {
      invariant(
        Array.isArray(f.grid) &&
          Array.isArray(f.levels) &&
          Array.isArray(f.groups) &&
          encoded(f.reward),
      );
      let fs = 0n;
      for (const g of f.groups) {
        invariant(
          encoded(g.reward) &&
            Array.isArray(g.cells) &&
            Array.isArray(g.multipliers) &&
            encoded(g.multiplierNumerator) &&
            encoded(g.multiplierDenominator),
        );
        fs += BigInt(g.reward);
      }
      invariant(fs === BigInt(f.reward));
      sum += fs;
    }
    invariant(sum === BigInt(t.result.reward));
  }
  let previous = -Infinity;
  const dailyIds = new Set<string>();
  for (const d of p.daily) {
    invariant(
      typeof d.id === "string" &&
        !dailyIds.has(d.id) &&
        isInt(d.at) &&
        d.at - previous >= DAILY_MS &&
        sectors.some((s) => s.id === d.sector),
    );
    dailyIds.add(d.id);
    previous = d.at;
  }
  if (p.free)
    invariant(
      isInt(p.free.remaining) &&
        p.free.remaining > 0 &&
        encoded(p.free.stake) &&
        BigInt(p.free.stake) > 0n &&
        typeof p.free.machine === "string" &&
        typeof p.free.profile === "string" &&
        Array.isArray(p.free.levels) &&
        p.free.levels.every(
          (r) =>
            Array.isArray(r) &&
            r.every((x) => Number.isSafeInteger(x) && x >= -1),
        ),
    );
  const s = p.settings;
  invariant(
    s &&
      ["fr", "en"].includes(s.language) &&
      ["night", "deep"].includes(s.theme) &&
      ["normal", "fast", "reduced"].includes(s.animation) &&
      [s.music, s.effects].every(
        (x) => Number.isFinite(x) && x >= 0 && x <= 1,
      ) &&
      [s.glow, s.colorblind, s.vibrations].every(
        (x) => typeof x === "boolean",
      ) &&
      isInt(s.pauseMinutes) &&
      s.pauseMinutes <= 180 &&
      (s.track === undefined || isInt(s.track)) &&
      (s.shuffle === undefined || typeof s.shuffle === "boolean") &&
      (s.muted === undefined || typeof s.muted === "boolean") &&
      (s.quality === undefined || ["high","standard"].includes(s.quality)),
  );
  if (p.v4) assertV4(p);
  return p;
}
