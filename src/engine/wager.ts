import type { GameState } from "./state";
/** Stake ten chips once per encounter without locking the hand. */
export function raise(s: GameState) {
  const c = s.combat!;
  if (c.legacy || c.bet || s.gold < 10) return;
  s.gold -= 10;
  s.spent += 10;
  c.bet = "open";
}
/** Pay a pending stake once, treating player busts as losses. */
export function payout(a: number, b: number, house = false) {
  return a > 21 ? 0 : a > b || b > 21 ? 25 : a === b && !house ? 10 : 0;
}
