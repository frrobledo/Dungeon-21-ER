import { expect, test } from "vitest";
import { start, encounter } from "../src/engine/dungeon";
import { act } from "../src/engine/game";
import { use } from "../src/engine/consumables";
import { shop, buy } from "../src/engine/economy";
import { prepareChief } from "../src/engine/services";
import { raise } from "../src/engine/wager";
import type { Item } from "../src/content/items";
/** Confirm a single command through the same reducer as the ring. */
function select(s: ReturnType<typeof start>, index: number) {
  act(s, { type: "select", index });
}
test("a full bag purchase can cancel, resume and debit only once", () => {
  const s = start(1);
  s.gold = 120;
  s.bag = ["large", "cut", "wild", "fake"];
  shop(s);
  buy(s, 0);
  expect(s.gold).toBe(120);
  select(s, 4);
  expect(s.gold).toBe(120);
  buy(s, 0);
  const copy = structuredClone(s);
  select(copy, 1);
  expect(copy.bag[1]).toBe(s.stock[0]);
  expect(copy.gold + copy.spent).toBe(120);
  expect(copy.stock).toHaveLength(2);
});
test.each([
  "dice",
  "sand",
  "fake",
  "queen",
  "net",
  "switch",
  "elixir",
] as Item[])("use %s on a live hand", (k) => {
  const s = start(5);
  encounter(s, 4);
  const c = s.combat!;
  s.gold = 21;
  s.hp = 80;
  c.hand = [1, 2];
  c.foe = [6];
  c.deck = [1, 5, 10];
  s.bag = [k];
  expect(use(s, c, 0)).toBe(true);
  expect(
    {
      dice: c.deck.at(-1),
      sand: c.sand,
      fake: c.bet,
      queen: c.hand.at(-1),
      net: s.net,
      switch: c.foe[0],
      elixir: s.gold,
    }[k as "dice"],
  ).toEqual(
    {
      dice: 5,
      sand: true,
      fake: "open",
      queen: 11,
      net: true,
      switch: 2,
      elixir: 18,
    }[k as "dice"],
  );
});
test("Double Down locks exactly one card and pays once", () => {
  const s = start(4);
  s.gold = 25;
  encounter(s, 4);
  select(s, 0);
  const c = s.combat!;
  Object.assign(c, {
    hand: [4, 18],
    foe: [9],
    deck: [7, 9],
    attack: true,
    hp: 100,
  });
  select(s, 4);
  select(s, 1);
  expect(c.hand).toHaveLength(3);
  expect(s.screen).toBe("reveal");
  while (s.screen === "reveal") select(s, 0);
  expect(s.gold).toBe(50);
  expect(c.receipt!.base).toBe(52);
  expect(raise(s)).toBe(false);
});
test("Vault stakes double and preparation consumes no step", () => {
  const s = start(7);
  s.floor = 5;
  s.gold = 100;
  prepareChief(s, 1);
  expect(s.combat!.peek).toBeTruthy();
  expect(s.step).toBe(1);
  raise(s);
  expect(s.gold).toBe(20);
  expect(s.combat!.prize).toBe(50);
});
