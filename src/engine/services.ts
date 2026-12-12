import { heal, maxHP } from "./inventory";
import { has } from "./relics";
import { encounter } from "./dungeon";
import { floors } from "../content/floors";
import type { GameState } from "./state";
export const prices = [80, 60, 75, 90, 120, 0];
export const descriptions = [
  "Restore 10 HP.",
  "Preview the first draw of rounds 1 and 2.",
  "Two items in round 1.",
  "Block 10 on the next hit.",
  "Chief starts with 6 less HP.",
  "Face the chief without buying.",
];
/** Charge a confirmed purchase and carry the Ledger remainder across shops. */
export function pay(s: GameState, n: number) {
  s.gold -= n;
  s.spent += n;
  if (s.relics.some((k) => String(k) === "ledger")) {
    const paid = (s.ledger ?? 0) + n;
    heal(s, 3 * Math.floor(paid / 50));
    s.ledger = paid % 50;
  }
}
/** Return a short reason when a preparation would be redundant or too costly. */
export function pitReason(s: GameState, i: number) {
  if (s.gold < prices[i]) return "Need " + (prices[i] - s.gold) + " C";
  if (i === 0 && s.hp === maxHP) return "Full HP";
  if (i === 2 && has(s, "sleeve")) return "Already equipped";
  if (i === 3 && s.shield) return "Already insured";
  return "";
}
/** Buy at most one service and create the chief without consuming a fork. */
export function prepareChief(s: GameState, i: number) {
  if (pitReason(s, i)) return;
  pay(s, prices[i]);
  if (i === 0) heal(s, 10);
  if (i === 3) s.shield = true;
  encounter(s, floors[s.floor - 1].chief, undefined, i);
}
