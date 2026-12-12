import { floors } from "../src/content/floors";
import { test, expect, vi } from "vitest";
import { InputGate, nativeCall } from "../src/platform/recovery";
import { Controller } from "../src/platform/input";
import { Journal } from "../src/platform/storage";
import { start, encounter } from "../src/engine/dungeon";
import { rows } from "../src/ui/renderer";
import type { GameState } from "../src/engine/state";

test("missing foreground event consumes one tap without spending a card", () => {
  const gate = new InputGate();
  const pending = gate.accept("Tap")!;
  gate.lifecycle(false);
  expect(pending.stamp).not.toBe(gate.generation);
  expect(gate.accept("Tap")?.gesture).toBeUndefined();
  expect(gate.accept("Down")?.gesture).toBe("Down");
  gate.close();
  expect(gate.accept("Tap")).toBeUndefined();
});
test("a missing native reply cannot block the queue indefinitely", async () => {
  vi.useFakeTimers();
  try {
    const pending = expect(nativeCall(new Promise(() => {}))).rejects.toThrow(
      "timed out",
    );
    await vi.advanceTimersByTimeAsync(8000);
    await pending;
    expect(await nativeCall(Promise.resolve(1))).toBe(1);
  } finally {
    vi.useRealTimers();
  }
});
test.each(floors.map((f) => f.chief))(
  "boss %i keeps hand, focus geometry and actions on double tap",
  async (id) => {
    const data = new Map<string, string>();
    const journal = new Journal<GameState>({
      async getLocalStorage(k) {
        return data.get(k) ?? "";
      },
      async setLocalStorage(k, v) {
        data.set(k, v);
        return true;
      },
    });
    const s = start(47);
    s.floor = floors.findIndex((f) => f.chief === id) + 1;
    encounter(s, id);
    const a = new Controller(
      journal,
      () => 1,
      async () => {},
    );
    await journal.save(s);
    await a.load();
    await a.input("Tap");
    const intro = a.view();
    expect(intro.layout).toBe("encounter");
    await a.input("Double");
    expect(a.mode).toBe("pause");
    await a.input("Tap");
    expect(a.run).toEqual(s);
    expect(a.view()).toEqual(intro);
    await a.input("Tap");
    expect(a.run!.screen).toBe("fight");
    for (const screen of ["fight", "reveal", "round"] as const) {
      a.run!.screen = screen;
      const before = a.view(),
        snapshot = structuredClone(a.run);
      await a.input("Double");
      expect(a.view().lines[0]).toBe("PAUSED");
      expect(a.view().art).toBe(before.art);
      expect(rows(a.view()).map(({ content, ...r }) => r)).toEqual(
        rows(before).map(({ content, ...r }) => r),
      );
      await a.input("Down");
      expect(a.view().lines.join(" ")).toContain("> How to Play");
      await a.input("Up");
      await a.input("Tap");
      expect(a.run).toEqual(snapshot);
      await a.input("Down");
      if (screen === "reveal") expect(a.run).toEqual(snapshot);
      else expect(a.run!.cursor).not.toBe(snapshot!.cursor);
      await a.input("Up");
    }
  },
);
