import { act } from "../src/engine/game";
import { floors } from "../src/content/floors";
import { test, expect } from "vitest";
import {
  routes,
  start,
  advance,
  encounter,
  finish,
} from "../src/engine/dungeon";
test("seeded routes repeat and permit three encounters of a kind", () => {
  const s = start(101),
    t = start(101),
    seen = new Set();
  for (let n = 0; n < 100; n++) {
    const a = routes(s);
    expect(a).toEqual(routes(t));
    if (a.every((r) => r.kind === a[0].kind)) seen.add(a[0].kind);
  }
  expect(seen.has("Combat")).toBe(true);
});
test("30 choices lead to exactly five mandatory bosses and a terminal win", () => {
  const s = start(9);
  let choices = 0;
  for (let floor = 1; floor <= floors.length; floor++) {
    expect(s.screen).toBe("intro");
    act(s, { type: "select", index: 0 });
    while (s.screen === "paths") {
      advance(s);
      choices++;
    }
    if (s.screen === "pit") act(s, { type: "select", index: 5 });
    expect(s.combat?.id).toBe(floors[floor - 1].chief);
    expect(s.screen).toBe("encounter");
    Object.assign(s.combat!, { hand: [0, 9], foe: [9, 9, 9], hp: 1 });
    const before = structuredClone(s);
    act(s, { type: "select", index: 0 });
    expect(s).toEqual({ ...before, screen: "fight", cursor: 1 });
    finish(s, true);
    if (!s.won) advance(s);
  }
  expect(choices).toBe(30);
  expect(s.won).toBe(true);
  expect(s.gold).toBe(455);
});
test("simultaneous death loses without paying gold", () => {
  const s = start(42);
  encounter(s, 1);
  s.hp = 1;
  Object.assign(s.combat!, { hand: [9, 9], foe: [9, 9], hp: 1, attack: true });
  finish(s, true);
  expect(s.screen).toBe("end");
  expect(s.gold).toBe(0);
});
test("route weights and HP intervals hold across all floors", () => {
  const s = start(12345);
  s.gold = 100;
  for (s.floor = 1; s.floor <= floors.length; s.floor++) {
    const f = floors[s.floor - 1];
    const tally = { Combat: 0, Chest: 0, Shop: 0, Event: 0 };
    for (let i = 0; i < 10000; i++) {
      for (const r of routes(s)) tally[r.kind]++;
      if (i < 100) {
        encounter(s, f.enemies[0]);
        expect(s.combat!.hp).toBeGreaterThanOrEqual(f.min);
        expect(s.combat!.hp).toBeLessThanOrEqual(
          f.max + (s.floor === 1 ? 0 : 4),
        );
      }
    }
    const [a, b, c] = f.cut;
    for (const [actual, weight] of [
      [tally.Combat, a],
      [tally.Event, b - a],
      [tally.Chest, c - b],
      [tally.Shop, 100 - c],
    ])
      expect(Math.abs(actual / 300 - weight)).toBeLessThan(3);
  }
});
test("strictly winning lethal attacks preserve a feather before victory recovery", () => {
  const s = start(4);
  encounter(s, 1);
  s.hp = 2;
  s.bag = ["feather"];
  Object.assign(s.combat!, { hand: [0, 9], foe: [9, 7], attack: true, hp: 3 });
  finish(s, true);
  expect(s.hp).toBe(13);
  expect(s.bag).toEqual(["feather"]);
  expect(s.combat!.receipt!.tags).toContain("Last Stand: 1 HP");
});
