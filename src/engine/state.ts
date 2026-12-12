import type { Item } from "../content/items";
import type { CombatState } from "./combat";
import type { Player } from "./inventory";
import type { Stream } from "./random";
export interface DungeonNode {
  kind: "Combat" | "Event" | "Chest" | "Shop";
  id: number;
}
export type Screen =
  | "paths"
  | "reveal"
  | "ambush"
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
