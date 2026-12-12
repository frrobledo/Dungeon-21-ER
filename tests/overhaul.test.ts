import { test, expect } from "vitest";
import {
  start,
  encounter,
  nextRound,
  finish,
  focusHand,
  routes,
} from "../src/engine/dungeon";
import { act } from "../src/engine/game";
import { use, resolve } from "../src/engine/combat";
import {
  offer,
  effects,
  suits,
  relics,
  type Relic,
} from "../src/engine/relics";
import { hand } from "../src/engine/poker";
import { raise } from "../src/engine/wager";
import { pay } from "../src/engine/services";
import { choose, trade } from "../src/engine/economy";
import { events } from "../src/content/events";
import { powerRules } from "../src/ui/guide";
import { page } from "../src/ui/screens";
import { nativeRows } from "../src/platform/bridge";
import { enterHall } from "../src/engine/modes";
import { migrate } from "../src/platform/migration";
import { Journal } from "../src/platform/storage";
import type { GameState } from "../src/engine/state";
/** Return a deterministic unarmored encounter with a valid attacking opponent. */
function table(...keys: Relic[]) {
  const s = start(47);
  s.relics = keys;
  s.gold = 100;
  encounter(s, 0);
  const c = s.combat!;
  Object.assign(c, {
    hand: [9, 20],
    foe: [9, 6],
    attack: true,
    hp: 100,
    max: 100,
  });
  focusHand(s);
  return { s, c };
}
const tap = { type: "select", index: 0 } as const;
test("every first draft has three suits and a second draft supports the build", () => {
  const s = start(72);
  for (let j = 0; j < 100; j++) {
    s.relics = [];
    const first = offer(s);
    expect(new Set(first.map((k) => suits[k])).size).toBe(3);
    s.relics = [first[0]];
    const next = offer(s);
    expect(suits[next[0]]).toBe(suits[first[0]]);
    expect(suits[next[1]]).not.toBe(suits[first[0]]);
  }
  expect(Object.keys(relics)).toHaveLength(26);
});
test("Clubs, Bent Spoon and Mirror trigger on a full defense, then carry once", () => {
  const { s, c } = table("mirror", "spoon");
  resolve(s, c, false);
  expect(c.hp).toBe(90);
  nextRound(s);
  expect(s.combat!.extraBlock).toBe(3);
  expect(s.combat!.peek).toBeTruthy();
  nextRound(s);
  expect(s.combat!.peek).toBeUndefined();
});
test("Heart synergy and purchase remainder are separate", () => {
  const { s, c } = table("ledger", "heart");
  s.hp = 60;
  pay(s, 30);
  pay(s, 30);
  expect(s.ledger).toBe(10);
  expect(s.hp).toBe(63);
  c.hand = [0, 9];
  c.foe = [9, 9, 9];
  resolve(s, c, true);
  expect(s.hp).toBe(66);
});
test("Spades add four below quarter and Undertaker executes a blocked-lethal target", () => {
  const { s, c } = table("dead", "undertaker");
  c.hp = 8;
  c.attack = false;
  c.hand = [0, 13];
  expect(effects(s, c, hand(c)).bonus).toBe(18);
  c.hand = [9, 20];
  resolve(s, c, true);
  expect(c.hp).toBe(0);
});
test("Diamonds pay two each, boost wager damage and carry five block", () => {
  const { s, c } = table("diamond", "high");
  c.hand = [22, 20];
  raise(s);
  finish(s, true);
  expect(c.hp).toBe(70);
  expect(s.gold).toBe(114);
  expect(c.nextBlock).toBe(5);
});
test("Casualty, Glass Heart, Last Cigarette, Snake Eyes and Fifth Finger", () => {
  const { s, c } = table("casualty", "glass", "cigarette", "snake", "finger");
  expect(effects(s, c, hand(c)).bonus).toBe(5);
  c.foe = [9, 8];
  resolve(s, c, true);
  expect(c.nextBlock).toBe(4);
  s.hp = 19;
  c.hand = [0, 14, 30, 44];
  expect(effects(s, c, hand(c)).block).toBeGreaterThanOrEqual(10);
});
test("Debt cannot kill, and Cheat forces defense only once", () => {
  const { s, c } = table("cheat", "debt");
  c.deck.push(9);
  act(s, tap);
  expect(c.hand).toHaveLength(2);
  expect(c.playerAttack).toBe(false);
  nextRound(s);
  s.combat!.hand = [9, 8];
  s.combat!.deck.push(9);
  act(s, tap);
  expect(hand(s.combat!).valid).toBe(false);
  s.hp = 2;
  enterHall(s, 2);
  expect([s.hp, s.gold]).toEqual([1, 140]);
});
test("Mulligan preserves wild, second item heals and the fourth round peeks", () => {
  const { s, c } = table("sleeve", "deck");
  s.hp = 30;
  s.bag = ["wild", "coin"];
  expect(use(s, c, 0)).toBe(true);
  use(s, c, 0);
  expect(c.wild).toBe(1);
  expect(s.hp).toBe(33);
  for (let i = 0; i < 3; i++) nextRound(s);
  expect(s.combat!.peek).toBeTruthy();
});
test("Midnight 21 adds exactly four and Net precedes Insurance", () => {
  const { s, c } = table();
  s.floor = 4;
  c.hand = [0, 9];
  s.net = s.shield = true;
  resolve(s, c, true);
  expect(c.hp).toBe(62);
  expect(s.hp).toBe(120);
  const t = table();
  t.c.foe = [9, 9];
  t.s.net = t.s.shield = true;
  resolve(t.s, t.c, true);
  expect(t.s.hp).toBe(115);
});
test("focus handles soft 17, hard 17 and a known bust without autoplay", () => {
  const { s, c } = table();
  c.hand = [0, 5];
  focusHand(s);
  expect(s.cursor).toBe(0);
  c.hand.push(9);
  focusHand(s);
  expect(s.cursor).toBe(1);
  c.hand = [9, 2];
  c.peek = "K";
  c.deck.push(12);
  focusHand(s);
  expect(s.cursor).toBe(1);
  const lines = nativeRows(page(s));
  expect(lines).toHaveLength(8);
  expect(lines[4].textColor).toBe(4);
});
test("rule copy names the player; forks are distinct with no dead Cashier", () => {
  for (const key of ["shark", "queen", "blades", "turtle"] as const)
    expect(powerRules[key].join(" ")).toMatch(/you/i);
  const s = start(42);
  for (let i = 0; i < 500; i++) {
    s.floor = 1 + (i % 5);
    const nodes = routes(s);
    expect(new Set(nodes.map((x) => x.kind + x.id)).size).toBe(3);
    expect(nodes.some((x) => x.kind === "Shop")).toBe(false);
    expect(nodes.filter((x) => x.elite).length).toBeLessThanOrEqual(1);
  }
});
test("altar pending items survive disposal and never repeat", () => {
  const s = start(2);
  s.relics = ["club"];
  s.bag = ["ace", "ace", "coin", "cut"];
  choose(s, events[22].choices[0]);
  trade(s, 0);
  for (let n = 1; n >= 0; n--) {
    act(s, tap);
    expect(s.queue).toHaveLength(n);
    expect(s.screen).toBe("replace");
    act(s, { type: "select", index: 4 });
  }
  act(s, tap);
  expect(s.step).toBe(2);
});
test("version two checksums retain a live deal, then end its old rules", async () => {
  const { s } = table();
  const state = JSON.parse(JSON.stringify(s));
  delete state.stats;
  delete state.mode;
  delete state.contract;
  const body = { version: 2, revision: 1, state };
  let checksum = 2166136261;
  for (const x of JSON.stringify(body))
    checksum = Math.imul(checksum ^ x.charCodeAt(0), 16777619) >>> 0;
  const j = new Journal<GameState>({
    async getLocalStorage() {
      return JSON.stringify({ ...body, checksum });
    },
    async setLocalStorage() {
      return false;
    },
  });
  const copy = migrate((await j.load())!);
  expect(copy.rng).toBe(s.rng);
  expect(copy.stats.partial).toBe(true);
  resolve(copy, copy.combat!, true);
  expect(copy.combat!.receipt!.base).toBe(27);
  encounter(copy, 0);
  expect(copy.combat!.old).toBeFalsy();
});
test("Gauntlet survives reload and ends after the second table and a free exchange", () => {
  let s = start(7);
  s.floor = 4;
  s.normalWin = true;
  s.relics = ["shoe"];
  choose(s, events[23].choices[0]);
  for (let i = 0; i < 2; i++) {
    s = structuredClone(s);
    Object.assign(s.combat!, { hp: 1, hand: [0, 9], foe: [9, 9, 9] });
    finish(s, true);
    act(s, tap);
  }
  expect(s.screen).toBe("exchange");
  expect(s.hp).toBe(120);
  act(s, tap);
  expect(s.hp).toBe(120);
  expect(s.relics).not.toContain("shoe");
  act(s, tap);
  expect(s.step).toBe(2);
});
test("elite armor, rage, theft and rewards apply once", () => {
  const s = start(35);
  s.floor = 2;
  encounter(s, 5, "Armored");
  const c = s.combat!;
  Object.assign(c, { hand: [26, 9], foe: [9, 9, 9], hp: 1 });
  finish(s, true);
  expect(c.plating).toBe(0);
  expect(c.armor).toBe(0);
  expect(s.queue).toHaveLength(1);
  act(s, tap);
  expect(s.queue).toHaveLength(0);
  encounter(s, 7, "Enraged");
  Object.assign(s.combat!, { hp: 5, hand: [9, 7], foe: [9, 8], attack: true });
  finish(s, true);
  expect(s.combat!.receipt!.taken).toBe(28);
});
test("Blood Contract, Seal, Spade Crown, and Lucky Seven stack independently", () => {
  const { s, c } = table("contract", "seal", "spade", "seven");
  s.hp = 30;
  c.hand = [50, 6];
  c.foe = [9, 9, 9];
  expect(effects(s, c, hand(c)).bonus).toBe(10);
  resolve(s, c, true);
  expect(s.hp).toBe(37);
});
test("Shoe and Heart pay on the finishing hand only", () => {
  const { s, c } = table("shoe", "heart");
  s.hp = 40;
  Object.assign(c, { hp: 1, hand: [9, 7], foe: [9, 9, 9] });
  finish(s, true);
  expect(s.earned).toBe(20);
  expect(s.hp).toBe(60);
});
test("automatic dealing suspends cleanly at each saved card", async () => {
  const { Controller } = await import("../src/platform/input");
  const { s, c } = table();
  c.foe = [2];
  c.deck = [9, 3];
  act(s, { type: "select", index: 1 });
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
  await j.save(s);
  for (const n of [2, 3, 3]) {
    const a = new Controller(
      new Journal(store),
      () => 1,
      async () => {},
    );
    await a.load();
    await a.input("Tap");
    const before = structuredClone(a.run);
    await a.input("Tap");
    await a.input("Double");
    await a.tick();
    expect(a.run).toEqual(before);
    await a.input("Tap");
    await a.tick();
    expect(a.run!.combat!.foe).toHaveLength(n);
  }
  const settled = await j.load();
  expect(settled!.rounds).toBe(1);
  expect(settled!.screen).toBe("round");
});
