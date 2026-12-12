import { expect, test } from "vitest";
import { score, shuffle } from "../src/engine/blackjack";
import { deal, duel, resolve, use } from "../src/engine/combat";
import { intent } from "../src/engine/enemy-ai";
import type { Player } from "../src/engine/inventory";
test("52 cards, soft aces and faces", () => {
  expect(new Set(shuffle({ rng: 10 })).size).toBe(52);
  expect(score([0, 13, 8])).toBe(21);
  expect(score([0, 13, 12])).toBe(12);
});
test.each([
  [19, 16, true, true, 29, 8],
  [16, 19, true, true, 8, 29],
  [17, 17, true, true, 17, 17],
  [19, 16, true, false, 5, 0],
  [16, 16, true, false, 0, 0],
  [16, 19, true, false, 0, 0],
  [16, 19, false, true, 0, 5],
  [19, 16, false, true, 0, 0],
  [19, 16, false, false, 0, 0],
  [25, 10, true, false, 0, 10],
  [26, 23, true, true, 0, 0],
  [19, 22, true, true, 19, 0],
  [19, 22, false, true, 0, 0],
] as const)("duel %i vs %i %s %s", (a, b, x, y, dealt, taken) => {
  expect(duel(a, b, x, y)).toEqual({ taken, dealt });
});
test("boss enrage and streak limit", () => {
  expect(intent({ rng: 2 }, 9, 22, 45, 2)).toMatchObject({
    attack: true,
    stand: 19,
  });
  expect(intent({ rng: 2 }, 9, 23, 45, 0).stand).toBe(16);
});
test("one item per turn, shield persists until hit, feather catches lethal damage", () => {
  const p: Player = {
    hp: 1,
    bag: ["shield", "feather", "small"],
    gold: 0,
    shield: false,
  };
  const c = deal({ rng: 1 }, 14, 60);
  expect(use(p, c, 0)).toBe(true);
  expect(use(p, c, 1)).toBe(false);
  c.hand = [9, 9, 9];
  c.foe = [10];
  c.deck = [8];
  resolve(p, c, true);
  expect(p.hp).toBe(25);
  expect(p.bag).toEqual(["small"]);
  expect(c.foe).toHaveLength(2);
});
test("smoke lowers only a legal final hand and leaves busted foes busted", () => {
  const p: Player = { hp: 120, bag: ["smoke"], gold: 0, shield: false };
  const c = deal({ rng: 10 }, 4, 35);
  Object.assign(c, { hand: [9, 7], foe: [9, 9], attack: true });
  use(p, c, 0);
  resolve(p, c, true);
  expect([p.hp, c.hp]).toEqual([112, 8]);
  c.foe = [9, 9, 1];
  resolve(p, c, true);
  expect(p.hp).toBe(112);
});
test("potions respect the cap, ball reveals and coin replaces exactly one card", () => {
  const p: Player = {
    hp: 115,
    bag: ["small", "large", "ball", "coin"],
    gold: 0,
    shield: false,
  };
  const c = deal({ rng: 31 }, 0, 20);
  use(p, c, 0);
  expect(p.hp).toBe(120);
  delete c.used;
  expect(use(p, c, 0)).toBe(false);
  p.hp = 35;
  use(p, c, 0);
  expect(p.hp).toBe(80);
  delete c.used;
  c.deck = [9, 0];
  use(p, c, 0);
  expect(c.peek).toBe("A");
  expect(c.deck.length).toBe(2);
  const next = deal({ rng: 91 }, 1, 15);
  next.deck = [9];
  const first = next.hand[0];
  use(p, next, 0);
  expect(next.hand).toEqual([first, 9]);
});
