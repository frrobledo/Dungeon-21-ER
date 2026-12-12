import type { Relic } from "./relics";
import type { Item } from "../content/items";
import type { CombatState } from "./combat";
import type { Player } from "./inventory";
import type { Stream } from "./random";
export type Mode = "Standard" | "Quick" | "Daily";
export const contracts = [
  "None",
  "Clean Hands",
  "High Roller",
  "Empty Pockets",
  "Purist",
  "The Collector",
] as const;
export type Contract = (typeof contracts)[number];
export const elites = ["Armored", "Enraged", "Vampiric", "Wealthy"] as const;
export type Elite = (typeof elites)[number];
/** Initialize statistics for one run or the known portion of a migrated run. */
export function statistics(chiefs = 0, partial = false) {
  return {
    chiefs,
    partial,
    best: 0,
    naturals: 0,
    combos: 0,
    busts: 0,
    ripostes: 0,
    wins: 0,
    losses: 0,
  };
}
export interface DungeonNode {
  kind: "Combat" | "Event" | "Chest" | "Shop";
  id: number;
  elite?: Elite;
}
export type Screen =
  | "intro"
  | "bet"
  | "pit"
  | "retire"
  | "swap"
  | "reward"
  | "sell"
  | "exchange"
  | "paths"
  | "reveal"
  | "ambush"
  | "encounter"
  | "fight"
  | "bag"
  | "round"
  | "result"
  | "shop"
  | "event"
  | "replace"
  | "end";
/** All mutable gameplay data, without host handles or callbacks. */
export interface GameState extends Player, Stream {
  mode: Mode;
  contract: Contract;
  cycle: number;
  daily?: string;
  stats: ReturnType<typeof statistics>;
  refreshed?: boolean;
  purchase?: number;
  queue?: Item[];
  gauntlet?: number;
  exchangeKind?: "altar" | "free" | "endless";
  retired?: boolean;
  opening?: boolean;
  candidate?: Relic;
  found?: Item;
  relics: Relic[];
  offers: Relic[];
  visited: number[];
  normalWin: boolean;
  bonusLoot?: boolean;
  seed: number;
  floor: number;
  step: number;
  paths: DungeonNode[];
  screen: Screen;
  cursor: number;
  combat?: CombatState;
  message: string[];
  stock: Item[];
  event: number;
  loot?: Item;
  won: boolean;
  kills: number;
  rounds: number;
  earned: number;
  spent: number;
}
/** Set a screen and focus its first or explicitly selected choice. */
export function show(s: GameState, screen: Screen, cursor = 0) {
  s.screen = screen;
  s.cursor = cursor;
}
