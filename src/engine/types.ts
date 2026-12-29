export type Grid = string[][];
export type Cell = { row: number; col: number };
export type SymbolKind = "gem" | "wild" | "scatter";
export interface SymbolDefinition {
  id: string;
  name: string;
  nameEn: string;
  kind: SymbolKind;
  weight: number;
  rarity: string;
  color: string;
  asset: string;
  payouts: Record<string, number>;
}
export interface GridConfig {
  rows: number;
  cols: number;
  minimum: number;
  diagonal: boolean;
}
export type CascadeStrategyId = string;
export type MultiplierStrategyId = string;
export interface BetConfig {
  minimum: string;
  presets: string[];
}
export interface DifficultyProfile {
  id: string;
  name: string;
  nameEn: string;
  grid: GridConfig;
  weights: Record<string, number>;
  payoutScaleBps: number;
  bet: BetConfig;
  volatility: string;
  volatilityEn: string;
}
export interface MultipliersConfig {
  levels: number[];
  strategy: MultiplierStrategyId;
  preserveFree: boolean;
  appearance: "first-hit" | "second-hit";
}
export interface BonusConfig {
  scatterCount: number;
  freeCount: number;
  retrigger: boolean;
  reactor: { enabled: boolean; fragments: number; reward: string };
}
export interface MachineTheme {
  accent: string;
  background: string;
  logo: string;
}
export interface MachineConfig {
  id: string;
  name: string;
  description: string;
  descriptionEn: string;
  symbols: SymbolDefinition[];
  difficulties: DifficultyProfile[];
  multipliers: MultipliersConfig;
  cascade: CascadeStrategyId;
  bonus: BonusConfig;
  theme: MachineTheme;
  unlockLevel: number;
  maxCascades: number;
  progressive?: boolean;
  scatterAwards?: Record<string,number>;
  strategies?: { win?: string; payout?: string; bonus?: string };
}
export interface RandomProvider {
  next(): number;
}
export interface Group {
  symbol: string;
  cells: Cell[];
}
export interface WinDetectionStrategy {
  find(grid: Grid, config: MachineConfig, profile: DifficultyProfile): Group[];
}
export interface CascadeStrategy {
  fill(grid: Grid, cells: Cell[], generate: () => string): Grid;
}
export interface MultiplierStrategy {
  combine(values: bigint[]): { num: bigint; den: bigint };
}
export interface PayoutStrategy {
  calculate(
    bet: bigint,
    symbol: SymbolDefinition,
    size: number,
    profile: DifficultyProfile,
    mult: { num: bigint; den: bigint },
  ): bigint;
}
export interface BonusStrategy {
  trigger(initial: Grid, config: MachineConfig, free: boolean): number;
}
export interface GroupResult extends Group {
  base: string;
  reward: string;
  multiplierNumerator: string;
  multiplierDenominator: string;
  multipliers: { cell: Cell; value: number }[];
}
export type GravityMove = { id: string; symbol: string; from: Cell; to: Cell; fresh: boolean };
export interface CascadeFrame {
  grid: Grid;
  levels: number[][];
  groups: GroupResult[];
  reward: string;
  moves?: GravityMove[];
  after?: Grid;
  multiplierAfter?: string;
}
export interface TurnResult {
  frames: CascadeFrame[];
  finalGrid: Grid;
  finalLevels: number[][];
  reward: string;
  freeAwarded: number;
  fragments: number;
  initialGrid?: Grid;
  scatters?: number;
  maxMultiplier?: string;
  nextMultiplier?: string;
  appearances?: Record<string,number>;
}
