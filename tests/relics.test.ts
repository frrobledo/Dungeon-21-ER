import { test, expect } from "vitest";
import {
  start,
  encounter,
  finish,
  nextRound,
  routes,
} from "../src/engine/dungeon";
import { act } from "../src/engine/game";
import { effects, offer } from "../src/engine/relics";
import { hand } from "../src/engine/poker";
import { use } from "../src/engine/combat";
import { choose, trade, price } from "../src/engine/economy";
import { events } from "../src/content/events";
import { floors } from "../src/content/floors";
test("wild preserves totals and sleeve permits exactly two uses", () => {
  const s = start(3);
  s.relics = ["sleeve", "deck"];
  s.bag = ["wild", "cut", "shield"];
  encounter(s, 1);
  const c = s.combat!;
  expect(c.peek).toBeTruthy();
  c.hand = [3, 4, 19];
  use(s, c, 0);
  expect(hand(c)).toMatchObject({ total: 16, combo: "Str Flush" });
  const n = c.deck.length;
  use(s, c, 0);
  expect(c.deck.length).toBe(n - 1);
  expect(c.peek).toBeUndefined();
  expect(use(s, c, 0)).toBe(false);
});
test("rescue works once per fight, including after reload", () => {
  const s = start(10);
  s.relics = ["roulette"];
  encounter(s, 0);
  act(s, { type: "select", index: 0 });
  for (const expected of [21, 22]) {
    const c = s.combat!;
    c.hand = [9, 7];
    c.deck.push(3);
    act(s, { type: "select", index: 0 });
    expect(hand(structuredClone(c)).total).toBe(expected);
    nextRound(s);
  }
});
test("stack bonuses without multiplying other relics", () => {
  const s = start(4);
  s.relics = ["masks", "spade", "snake", "club", "contract"];
  s.hp = 30;
  encounter(s, 1);
  const c = s.combat!;
  c.hand = [39, 26];
  expect(effects(s, c, hand(c))).toEqual({ bonus: 16, block: 14 });
  expect(offer(s).every((k) => !s.relics.includes(k))).toBe(true);
});
test("back room loot and first-win reward survive a full bag", () => {
  const s = start(5);
  s.floor = 4;
  s.bag = ["ace", "coin", "cut", "large"];
  choose(s, events[14].choices[0]);
  Object.assign(s.combat!, { hp: 1, foe: [9, 9, 9], hand: [0, 9] });
  finish(s, true);
  const tap = { type: "select", index: 0 } as const;
  act(s, tap);
  expect(s.screen).toBe("replace");
  act(s, tap);
  act(s, tap);
  expect(s.screen).toBe("reward");
  const saved = structuredClone(s);
  expect(new Set(s.offers).size).toBe(3);
  act(saved, tap);
  expect(saved.relics).toEqual([s.offers[0]]);
  expect(saved.step).toBe(2);
});
test("each hall exhausts its own events and trades settle only on selection", () => {
  const s = start(5);
  for (const f of floors) {
    s.floor = floors.indexOf(f) + 1;
    s.visited = f.stories.slice(1);
    const nodes = Array.from({ length: 100 }, () => routes(s))
      .flat()
      .filter((r) => r.kind === "Event");
    expect(new Set(nodes.map((r) => r.id))).toEqual(new Set([f.stories[0]]));
  }
  s.relics = ["purse"];
  expect(price(s)).toBe(32);
  choose(s, events[9].choices[0]);
  expect(s.hp).toBe(120);
  trade(s, 0);
  expect(s.hp).toBe(110);
  expect(s.relics).not.toContain("purse");
  choose(s, events[2].choices[0]);
  trade(s, 0);
  expect(s.gold).toBe(7);
});
