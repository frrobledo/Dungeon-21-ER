import type { GameState } from "./state";
import type { CombatState } from "./combat";
import type { Player } from "./inventory";
import { hand } from "./poker";
/** Price the selected bet for the active hall, including old fixed stakes. */
export function terms(p: Player, c: CombatState, double = false) {
  const scale = p.floor === 5 && !c.old ? 2 : 1;
  return double
    ? { stake: 25, prize: 50 }
    : { stake: 10 * scale, prize: 25 * scale };
}
/** Explain why a paid or free wager cannot be opened, without changing funds. */
export function betReason(
  p: Player,
  c: CombatState,
  double = false,
  free = false,
) {
  if (c.legacy || p.contract === "Clean Hands") return "Betting disabled";
  if (c.bet) return "Already bet";
  if (!c.old && (c.changed || c.hand.length !== 2 || c.wild !== undefined))
    return "Opening cards only";
  if (double && (c.old || hand(c).total >= 21)) return "Cannot double";
  if (!free && p.gold < terms(p, c, double).stake) return "Need more chips";
  return "";
}
/** Reserve the stake once. Caller locks a Double Down after drawing. */
export function raise(s: GameState, double = false, free = false) {
  const c = s.combat!;
  if (betReason(s, c, double, free)) return false;
  const { stake, prize } = terms(s, c, double);
  c.stake = free ? 0 : stake;
  c.prize = prize;
  c.doubleDown = double;
  s.gold -= c.stake;
  s.spent += c.stake;
  c.bet = "open";
  return true;
}
/** Return gross chips due, including ordinary refunds. */
export function payout(
  a: number,
  b: number,
  house = false,
  stake = 10,
  prize = 25,
) {
  return a > 21 ? 0 : a > b || b > 21 ? prize : a === b && !house ? stake : 0;
}
