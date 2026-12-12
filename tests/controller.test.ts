import { test, expect } from "vitest";
import { Controller } from "../src/platform/input";
import { Journal } from "../src/platform/storage";
import { encounter, start } from "../src/engine/dungeon";
import type { GameState } from "../src/engine/state";
import { rows } from "../src/ui/renderer";
import { page } from "../src/ui/screens";
/** Create independent controllers against one simulated phone. */
function phone() {
  const data = new Map<string, string>();
  const store = {
    async getLocalStorage(k: string) {
      return data.get(k) ?? "";
    },
    async setLocalStorage(k: string, v: string) {
      data.set(k, v);
      return true;
    },
  };
  return () =>
    new Controller(
      new Journal(store),
      () => 10,
      async () => {},
    );
}
test("tap, pause, home and resume survive a fresh controller", async () => {
  const build = phone(),
    a = build();
  await a.load();
  await a.input("Tap");
  const first = a.view();
  await a.input("Up");
  await a.input("Tap");
  expect(a.mode).toBe("pause");
  await a.input("Down");
  await a.input("Down");
  await a.input("Tap");
  expect(a.mode).toBe("home");
  const b = build();
  await b.load();
  await b.input("Tap");
  await b.input("Down");
  expect(b.view()).toEqual(first);
  await b.input("Double");
  await b.input("Double");
  expect(b.mode).toBe("play");
});
test("new run requires confirmation when there is a save", async () => {
  const build = phone(),
    a = build();
  await a.input("Tap");
  const b = build();
  await b.load();
  await b.input("Down");
  await b.input("Tap");
  expect(b.mode).toBe("confirm");
  await b.input("Tap");
  expect(b.mode).toBe("home");
});
test("all display rows fit the G2 canvas, including full inventory and shops", () => {
  const s = start(1);
  s.bag = ["coin", "ball", "smoke", "shield"];
  s.stock = ["large", "small", "coin"];
  s.loot = "feather";
  encounter(s, 9);
  for (const screen of [
    "paths",
    "bag",
    "replace",
    "shop",
    "fight",
    "event",
    "round",
  ] as const) {
    s.screen = screen;
    const p = page(s),
      lines = rows(p);
    expect(lines.length).toBeLessThanOrEqual(8);
    expect(p.lines.length).toBeLessThanOrEqual(lines.length - 1);
    for (const r of lines) {
      expect(r.x + r.width).toBeLessThanOrEqual(576);
      expect(r.y + 38).toBeLessThanOrEqual(288);
    }
  }
});
