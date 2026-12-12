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
test("15 choices lead to exactly three mandatory bosses and a terminal win", () => {
  const s = start(9);
  let choices = 0;
  for (let floor = 1; floor <= 3; floor++) {
    while (s.screen === "paths") {
      advance(s);
      choices++;
    }
    expect(s.combat?.id).toBe(floor * 5 - 1);
    Object.assign(s.combat!, { hand: [0, 9], foe: [9, 9, 9], hp: 1 });
    finish(s, true);
    if (!s.won) advance(s);
  }
  expect(choices).toBe(15);
  expect(s.won).toBe(true);
  expect(s.gold).toBe(180);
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
