import { test, expect, vi } from "vitest";
import type { EvenAppBridge } from "@evenrealities/even_hub_sdk";
import { Display } from "../src/platform/bridge";
import { migrate } from "../src/platform/migration";
import { Journal } from "../src/platform/storage";
import { start, encounter, nextRound } from "../src/engine/dungeon";
import { floors } from "../src/content/floors";
import { monsters } from "../src/content/monsters";
import { page, overlay } from "../src/ui/screens";
import { portrait, keep } from "../src/assets/monsters/sprites";
import { drawRelic } from "../src/assets/relics/sprites";
import { imageBounds, rows } from "../src/ui/renderer";
import { raise } from "../src/engine/wager";
import { offer, relics, type Relic } from "../src/engine/relics";
import { power } from "../src/engine/powers";
import { act } from "../src/engine/game";
import type { GameState } from "../src/engine/state";
test("render every sprite inside the G2 bitmap and every warning on one line", () => {
  const images = new Set<string>();
  for (let id = -6; id <= 27; id++) {
    const pixels: number[][] = [];
    const ctx = {
      fillRect(x: number, y: number, w: number, h: number) {
        pixels.push([x, y, w, h]);
      },
    } as CanvasRenderingContext2D;
    if (id === -1) keep(ctx);
    else portrait(ctx, id);
    expect(
      pixels.every(
        ([x, y, w, h]) => x >= 0 && y >= 0 && x + w <= 240 && y + h <= 96,
      ),
    ).toBe(true);
    images.add(JSON.stringify(pixels));
  }
  expect(images.size).toBe(34);
  const s = start(3);
  for (const [id, m] of monsters.entries()) {
    s.floor =
      floors.findIndex((f) => f.enemies.includes(id) || f.chief === id) + 1;
    encounter(s, id);
    const intro = page(s);
    expect(intro).toMatchObject({ art: id, layout: "encounter" });
    expect(intro.lines[0]).toBe(m.name);
    expect(intro.detail).toBeTruthy();
    const image = imageBounds(id, intro.layout);
    const description = rows(intro).at(-1)!;
    expect(image.x + image.width).toBeLessThan(description.x);
    expect(description.x + description.width).toBeLessThanOrEqual(576);
    expect(description.y + description.height).toBeLessThanOrEqual(288);
    act(s, { type: "select", index: 0 });
    const p = page(s);
    expect(p.lines[1]).toContain(m.name);
    expect(p.lines[2].length).toBeLessThan(38);
    expect(rows(p)).toHaveLength(7);
    expect(overlay("guide", 0, s).lines.length).toBeLessThanOrEqual(7);
  }
});
test("relic drafts pair each original description with distinct art above it", () => {
  const keys = Object.keys(relics) as Relic[];
  const s = start(3);
  s.screen = "reward";
  const images = new Set<string>();
  for (const key of keys) {
    s.offers = ["heart", key];
    s.cursor = 1;
    const reward = page(s);
    expect(reward.art).toBe(key);
    const description = rows(reward).at(-1)!;
    expect(description.content).toBe(relics[key][1]);
    const image = imageBounds(key);
    expect(image.x).toBeGreaterThan(description.x);
    expect(image.x + image.width).toBeLessThan(
      description.x + description.width,
    );
    expect(image.y + image.height).toBeLessThan(description.y);
    expect(description.y + description.height).toBeLessThanOrEqual(288);
    const fillRect = vi.fn();
    drawRelic(
      { fillRect } as unknown as CanvasRenderingContext2D,
      key,
      image.width,
      image.height,
    );
    expect(fillRect.mock.calls.length).toBeGreaterThan(0);
    for (const [x, y, w, h] of fillRect.mock.calls) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(x + w).toBeLessThanOrEqual(image.width);
      expect(y + h).toBeLessThanOrEqual(image.height);
    }
    images.add(JSON.stringify(fillRect.mock.calls));
  }
  expect(images.size).toBe(keys.length);
  s.cursor = s.offers.length;
  expect(page(s)).toMatchObject({ art: "heart", detail: relics.heart[1] });
});

test("the wearable changes the relic preview within the existing container", async () => {
  const canvas = {
    getContext: () => ({ fillRect: vi.fn() }),
    toDataURL: () => "data:image/png;base64,AA==",
  };
  vi.stubGlobal("document", { createElement: () => canvas });
  try {
    const bridge = {
      createStartUpPageContainer: vi.fn(async () => 0),
      rebuildPageContainer: vi.fn(async () => true),
      textContainerUpgrade: vi.fn(async () => true),
      updateImageRawData: vi.fn(async () => "success"),
    };
    const display = new Display(bridge as unknown as EvenAppBridge);
    const s = start(3);
    s.screen = "reward";
    s.offers = ["heart", "shoe"];

    await display.render(page(s));
    expect(bridge.createStartUpPageContainer).toHaveBeenCalledWith(
      expect.objectContaining({
        imageObject: [expect.objectContaining({ width: 104, height: 104 })],
      }),
    );
    expect(bridge.updateImageRawData).toHaveBeenCalledTimes(1);
    s.cursor = 1;
    await display.render(page(s));
    expect(bridge.rebuildPageContainer).not.toHaveBeenCalled();
    expect(bridge.updateImageRawData).toHaveBeenCalledTimes(2);
    expect(bridge.textContainerUpgrade).toHaveBeenCalledWith(
      expect.objectContaining({ content: relics.shoe[1] }),
    );
    await display.render(page(s));
    expect(bridge.updateImageRawData).toHaveBeenCalledTimes(2);
    await display.render(overlay("home", 0, s));
    expect(bridge.rebuildPageContainer).toHaveBeenCalledWith(
      expect.objectContaining({
        imageObject: [expect.objectContaining({ width: 240, height: 96 })],
      }),
    );
    expect(bridge.updateImageRawData).toHaveBeenCalledTimes(3);
  } finally {
    vi.unstubAllGlobals();
  }
});

test("version one checksums load and a classic fight retains its deck and profile", async () => {
  const s = start(42);
  s.floor = 2;
  encounter(s, 9);
  s.gold = 55;
  s.combat!.hp = 12;
  const raw = JSON.parse(JSON.stringify(s));
  for (const key of ["relics", "offers", "visited", "normalWin"])
    delete raw[key];
  const body = { version: 1, revision: 1, state: raw };
  let hash = 2166136261;
  for (const ch of JSON.stringify(body))
    hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619);
  const slot = JSON.stringify({ ...body, checksum: hash >>> 0 });
  const j = new Journal<GameState>({
    async getLocalStorage() {
      return slot;
    },
    async setLocalStorage() {
      return true;
    },
  });
  const run = migrate((await j.load())!);
  expect(run.combat!.deck).toEqual(s.combat!.deck);
  expect(run.gold).toBe(55);
  nextRound(run);
  expect(run.combat!.stand).toBe(19);
  expect(power(run.combat!)).toBe("legacy");
  encounter(run, 9);
  expect(power(run.combat!)).toBe("jack");
});
test("phase, stake and pending draft survive real journal round trips", async () => {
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
  const j = new Journal<GameState>(store);
  const s = start(22);
  s.floor = 5;
  s.gold = 50;
  encounter(s, 24);
  for (const hp of [115, 75, 32, 0]) {
    s.combat!.hp = hp;
    if (hp) {
      nextRound(s);
      raise(s);
    } else {
      s.offers = offer(s);
      s.screen = "reward";
    }
    await j.save(s);
    const saved = (await new Journal<GameState>(store).load())!;
    expect(saved).toEqual(s);
    expect(page(saved)).toEqual(page(s));
  }
});
