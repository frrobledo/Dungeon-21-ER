import { test, expect } from "vitest";
import { hand } from "../src/engine/poker";
import { deal } from "../src/engine/combat";
import { raise, payout } from "../src/engine/wager";
import { start, encounter, finish, nextRound } from "../src/engine/dungeon";
test.each([
  [[4, 17], "Pair"],
  [[1, 14, 2, 15], "Two Pair"],
  [[1, 14, 27], "Trips"],
  [[1, 15, 3], "Straight"],
  [[0, 2, 6], "Flush"],
  [[4, 5, 6], "Str Flush"],
  [[0, 10], "Blackjack"],
  [[0, 13, 2, 15, 5], "Charlie"],
  [[9, 22, 35], ""],
  [[10, 24], ""],
] as const)("best legal combination %j", (cards, label) => {
  expect(hand({ ...deal({ rng: 10 }, 0, 20), hand: [...cards] }).combo).toBe(
    label,
  );
});
test("a stake pays once and survives the next deal as closed", () => {
  const s = start(2);
  encounter(s, 4);
  s.gold = 10;
  raise(s);
  raise(s);
  expect(s.gold).toBe(0);
  Object.assign(s.combat!, { hand: [9, 9], foe: [9, 8] });
  finish(s, false);
  nextRound(s);
  raise(s);
  expect(s.gold).toBe(25);
  expect([
    payout(19, 19),
    payout(22, 25),
    payout(18, 19),
    payout(10, 22),
  ]).toEqual([10, 0, 0, 25]);
});
