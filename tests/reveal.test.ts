import { expect, test } from "vitest";
import { start, encounter } from "../src/engine/dungeon";
import { act } from "../src/engine/game";
import { page } from "../src/ui/screens";
import { choose } from "../src/engine/economy";
import { events } from "../src/content/events";
import { rows } from "../src/ui/renderer";
test("a bust shows the last card, then J + 8 counters for 18 even on defense", () => {
  const s = start(47);
  s.floor = 2;
  encounter(s, 6);
  Object.assign(s.combat!, {
    hand: [9, 7],
    foe: [10],
    attack: false,
    deck: [7, 12],
  });
  const tap = { type: "select", index: 0 } as const;
  act(s, tap);
  act(s, tap);
  expect(page(s).lines.join(" ")).toContain("BUST drew K");
  expect(s.hp).toBe(120);
  const restored = structuredClone(s);
  act(restored, tap);
  expect(page(restored).lines.join(" ")).toContain("J 8 = 18");
  expect(restored.hp).toBe(120);
  act(restored, tap);
  expect(restored.hp).toBe(102);
  act(restored, tap);
  expect(restored.hp).toBe(102);
});
test("enemy and difficulty are public before selecting a table", () => {
  const s = start(55);
  s.screen = "paths";
  s.paths = [
    { kind: "Combat", id: 6 },
    { kind: "Event", id: 3 },
    { kind: "Shop", id: 0 },
  ];
  const text = page(s).lines.join(" ");
  expect(text).toContain("Medium");
  expect(text).toContain("Iron Turtle");
});
test("the bouncer pays or announces an ambush", () => {
  for (const seed of [1, 10000]) {
    const s = start(8);
    s.hp = 60;
    s.rng = seed;
    choose(s, events[7].choices[0]);
    expect(s.bag).toEqual(["small"]);
    expect(s.screen).toBe(seed === 1 ? "result" : "ambush");
    expect(s.gold).toBe(seed === 1 ? 15 : 0);
    expect(s.message.join(" ")).toMatch(/pocket/i);
    if (s.screen === "ambush") {
      expect(page(s)).toMatchObject({
        layout: "encounter",
        art: s.combat!.id,
        detail: expect.any(String),
      });
      expect(page(s).lines[1]).toContain("The House calls your bluff.");
      act(s, { type: "select", index: 0 });
      expect(s.screen).toBe("fight");
    }
  }
});
test("every story has a right-hand paragraph separate from the actions", () => {
  const s = start(2);
  s.screen = "event";
  for (const [index, e] of events.entries()) {
    s.event = index;
    const layout = rows(page(s));
    expect(layout.at(-1)?.content).toBe(e.line);
    expect(layout[1].x + layout[1].width).toBeLessThan(layout.at(-1)!.x);
    expect(layout.length).toBeLessThanOrEqual(8);
  }
});
