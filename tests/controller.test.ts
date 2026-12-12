import { events } from "../src/content/events";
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
  await a.input("Tap");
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
  await a.input("Tap");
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
    if (screen === "bag") expect(page(s).lines[0]).toContain("4/4");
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
test("play an expedition with gestures only, reopening at every decision", async () => {
  const build = phone(),
    a = build();
  await a.input("Tap");
  await a.input("Tap");
  await a.input("Tap");
  for (let n = 0; n < 1000; n++) {
    const s = a.run!;
    if (a.revealing) {
      await a.tick();
      continue;
    }
    if (s.screen === "end") {
      const b = build();
      await b.load();
      expect(b.view().lines.join(" ")).not.toContain("Continue");
      expect(s.rounds).toBeGreaterThan(0);
      return;
    }
    const b = build();
    await b.load();
    await b.input("Tap");
    expect(b.view()).toEqual(a.view());
    let target = 0;
    if (s.screen === "fight") target = 1;
    if (s.screen === "shop") target = s.stock.length + (s.refreshed ? 1 : 2);
    if (s.screen === "pit") target = 5;
    if (s.screen === "event") target = events[s.event].choices.length - 1;
    if (s.screen === "replace") target = s.bag.length;
    for (let k = 0; k < 8 && a.run!.cursor !== target; k++)
      await a.input("Down");
    expect(a.run!.cursor).toBe(target);
    await a.input("Tap");
  }
  throw Error("Run did not reach a terminal state");
});

import { decide } from "../scripts/policies";
import { act } from "../src/engine/game";
import { floors } from "../src/content/floors";
/** Find a reproducible winning sequence through the engine, then replay through gestures. */
test("replay a five-hall victory with only ring inputs", async () => {
  let seed = 1;
  for (; seed <= 100; seed++) {
    const run = start(seed);
    for (let step = 0; run.screen !== "end" && step < 3000; step++)
      act(run, { type: "select", index: decide(run, "Adaptive") });
    if (run.won && run.relics.length === 5) break;
  }
  expect(seed).toBeLessThanOrEqual(100);
  const data = new Map<string, string>();
  const controller = new Controller(
    new Journal<GameState>({
      async getLocalStorage(k) {
        return data.get(k) ?? "";
      },
      async setLocalStorage(k, v) {
        data.set(k, v);
        return true;
      },
    }),
    () => seed,
    async () => {},
  );
  await controller.input("Tap");
  await controller.input("Tap");
  await controller.input("Tap");
  let choices = 0,
    chiefs = 0;
  for (let step = 0; controller.run!.screen !== "end" && step < 3000; step++) {
    const s = controller.run!;
    if (controller.revealing) {
      await controller.tick();
      continue;
    }
    if (s.screen === "paths") choices++;
    if (
      s.screen === "fight" &&
      s.combat!.id === floors[s.floor - 1].chief &&
      s.combat!.turn === 1 &&
      s.combat!.hand.length === 2 &&
      !s.combat!.used &&
      !s.combat!.bet
    ) {
      await controller.input("Double");
      await controller.input("Up");
      await controller.input("Tap");
      expect(controller.mode).toBe("guide");
      await controller.input("Double");
      await controller.input("Tap");
    }
    if (s.screen === "intro") chiefs++;
    const i = decide(s, "Adaptive");
    for (let j = 0; controller.run!.cursor !== i && j < 9; j++)
      await controller.input("Down");
    expect(controller.view().lines.join(" ")).toMatch(/>|\[/);
    await controller.input("Tap");
  }
  expect([choices, chiefs, controller.run!.relics.length]).toEqual([30, 5, 5]);
  expect(controller.view().lines[0]).toBe("YOU BROKE THE HOUSE");
});
