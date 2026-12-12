import { expect, test } from "vitest";
import { start, encounter } from "../src/engine/dungeon";
import { act } from "../src/engine/game";
import { buy, shop, choose, chest } from "../src/engine/economy";
import { events } from "../src/content/events";
import { Journal } from "../src/platform/storage";
import type { GameState } from "../src/engine/state";
test("shop stock, healing cap and funds", () => {
  const s = start(30);
  shop(s);
  expect(new Set(s.stock).size).toBe(3);
  buy(s, 0);
  expect(s.stock.length).toBe(3);
  s.gold = 100;
  s.hp = 3;
  buy(s, 3);
  buy(s, 3);
  expect(s.hp).toBe(120);
  expect(s.gold).toBe(60);
  buy(s, 0);
  expect(s.stock.length).toBe(2);
  expect(s.spent + s.gold).toBe(100);
});
test("sacrifices cannot kill and rewards require payment", () => {
  const s = start(3);
  s.hp = 15;
  choose(s, events[1].choices[0]);
  expect(s.gold).toBe(0);
  s.hp = 16;
  choose(s, events[1].choices[0]);
  expect([s.hp, s.gold]).toEqual([1, 40]);
});
test("full bag chest survives reload and replacement does not duplicate gold", () => {
  const s = start(5);
  s.bag = ["small", "small", "coin", "large"];
  for (let i = 0; i < 20 && !s.loot; i++) chest(s);
  expect(s.loot).toBeTruthy();
  const copy = structuredClone(s);
  act(copy, { type: "select", index: 0 });
  expect(copy.bag[0]).toBe(s.loot);
  expect(copy.gold).toBe(s.gold);
  expect(copy.bag.length).toBe(4);
});
test("serialized mid-fight resumes into exactly the same round and draw", async () => {
  const data = new Map<string, string>(),
    store = {
      async getLocalStorage(k: string) {
        return data.get(k) ?? "";
      },
      async setLocalStorage(k: string, v: string) {
        data.set(k, v);
        return true;
      },
    };
  const s = start(99);
  encounter(s, 4);
  s.combat!.hand = [1, 2];
  act(s, { type: "select", index: 0 });
  await new Journal<GameState>(store).save(s);
  const restored = (await new Journal<GameState>(store).load())!;
  for (const run of [s, restored]) {
    act(run, { type: "select", index: 1 });
    act(run, { type: "select", index: 0 });
  }
  expect(restored).toEqual(s);
});
