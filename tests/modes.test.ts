import { expect, test } from "vitest";
import { start, encounter, finish, advance } from "../src/engine/dungeon";
import { act } from "../src/engine/game";
import { dailySeed, endless, steps } from "../src/engine/modes";
import { Controller } from "../src/platform/input";
import { Journal } from "../src/platform/storage";
import type { GameState } from "../src/engine/state";
import { floors } from "../src/content/floors";
test("daily consumption follows the next Standard save and midnight unlocks", async () => {
  const data = new Map<string, string>();
  let day = "2026-12-12";
  const j = new Journal<GameState>({
    async getLocalStorage(k) {
      return data.get(k) ?? "";
    },
    async setLocalStorage(k, v) {
      data.set(k, v);
      return true;
    },
  });
  const a = new Controller(
    j,
    () => 2,
    async () => {},
    () => day,
  );
  for (const g of ["Tap", "Down", "Down", "Tap", "Down", "Tap"] as const)
    await a.input(g);
  expect(a.run!.seed).toBe(dailySeed(day));
  expect((await j.load())!.daily).toBe(day);
  a.mode = "home";
  a.index = 1;
  for (const g of ["Tap", "Down", "Tap", "Tap", "Tap"] as const)
    await a.input(g);
  expect(a.run!.mode).toBe("Standard");
  expect(a.run!.daily).toBe(day);
  a.mode = "mode";
  a.index = 2;
  await a.input("Tap");
  expect(a.mode).toBe("mode");
  day = "2026-12-13";
  await a.input("Tap");
  expect(a.mode).toBe("daily");
});
test("Quick opening, shortened halls and endless rotation", () => {
  const s = start(22, "Quick");
  const tap = { type: "select", index: 0 } as const;
  act(s, tap);
  act(s, tap);
  expect(s.relics).toHaveLength(1);
  for (const floor of [1, 3, 5]) {
    expect(s.floor).toBe(floor);
    expect(steps(s)).toBe(3);
    encounter(s, floors[floor - 1].chief);
    expect(s.combat!.max).toBe(Math.round(0.75 * floors[floor - 1].boss));
    Object.assign(s.combat!, { hp: 1, hand: [0, 9], foe: [9, 9, 9] });
    finish(s, true);
    if (floor !== 5) {
      act(s, tap);
      act(s, tap);
    }
  }
  expect(s.won).toBe(true);
  endless(s);
  expect(s.relics).toHaveLength(3);
  expect(steps(s)).toBe(4);
  s.floor = 5;
  encounter(s, 24);
  advance(s);
  expect(s.cycle).toBe(2);
  encounter(s, 4);
  expect(s.combat!.max).toBe(46);
});
test("contract starts and wager restrictions", () => {
  expect(start(1, "Standard", "Empty Pockets").bag).toEqual([]);
  expect(start(1, "Quick", "Purist").offers).toEqual([]);
  for (const name of ["Clean Hands", "High Roller"] as const) {
    const s = start(3, "Standard", name);
    s.gold = 30;
    encounter(s, 1);
    act(s, { type: "select", index: 0 });
    act(s, { type: "select", index: 4 });
    expect(s.screen).toBe("fight");
    expect(s.gold).toBe(name === "Clean Hands" ? 30 : 20);
  }
});
