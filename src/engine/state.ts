import type { Relic } from "./relics";
import type { Item } from "../content/items";
import type { CombatState } from "./combat";
import type { Player } from "./inventory";
import type { Stream } from "./random";
export interface DungeonNode {
  kind: "Combat" | "Event" | "Chest" | "Shop";
  id: number;
}
export type Screen =
  | "intro"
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
