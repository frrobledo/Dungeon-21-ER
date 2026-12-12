import { catalog } from "../content/items";
import { roll } from "./random";
import { show, type GameState } from "./state";
import { floors } from "../content/floors";
import { reward } from "./economy";
import { encounter } from "./dungeon";
/** Reserve a seeded reward now so replacement cannot reroll the next item. */
export function enqueue(s: GameState) {
  (s.queue ??= []).push(catalog[roll(s, catalog.length)]);
}
/** Drain at most one pending reward or fight per confirmation. */
export function pending(s: GameState) {
  if (s.queue?.length) {
    s.message = ["House payout"];
    show(s, "result");
    reward(s, s.queue.shift()!);
    return true;
  }
  if (s.gauntlet) {
    if (--s.gauntlet) {
      const pool = floors[s.floor - 1].enemies;
      encounter(s, pool[roll(s, pool.length)]);
    } else if (s.relics.length) {
      s.exchangeKind = "free";
      show(s, "exchange");
    } else return false;
    return true;
  }
  return false;
}
