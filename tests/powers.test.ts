import { test, expect } from "vitest";
import { start, encounter, nextRound } from "../src/engine/dungeon";
import { modify, warning, drain } from "../src/engine/powers";
import { hand } from "../src/engine/poker";
import { use, duel } from "../src/engine/combat";
import { floors } from "../src/content/floors";
/** Open an encounter with a fixed unpaired 18. */
function table(id: number) {
  const s = start(47);
  s.floor =
    floors.findIndex((f) => f.enemies.includes(id) || f.chief === id) + 1;
  encounter(s, id);
  const c = s.combat!;
  c.hand = [9, 20];
  c.hp = c.max - 5;
  expect(warning(s, c)).toBeTruthy();
  return { s, c };
}
test.each([
  [1, 15, 10],
  [4, 11, 10],
  [5, 10, 10],
  [6, 14, 10],
  [7, 12, 10],
  [8, 18, 18],
  [11, 20, 10],
  [12, 20, 16],
  [15, 20, 15],
  [18, 20, 20],
  [21, 12, 10],
  [22, 20, 20],
  [23, 16, 10],
])("modifier %i", (id, dealt, taken) => {
  const { s, c } = table(id);
  s.hp = 40;
  s.gold = 200;
  c.final = 21;
  c.attack = true;
  c.previous = true;
  c.value = 0;
  c.hand = [10, 20];
  expect(modify(s, c, hand(c), 20, 10)).toEqual({ dealt, taken });
});
test("advertised die, extra draws, bust counter, joker and blood loss", () => {
  for (const id of [2, 16, 17]) {
    const { s, c } = table(id);
    c.hand.push(id === 17 ? 8 : 1);
    expect(modify(s, c, hand(c), 0, 10).taken).toBe(
      10 +
        (id === 2
          ? c.hand.some((x) => (x % 13) + 1 === c.value)
            ? 0
            : c.value
          : id === 16
            ? 2
            : 10),
    );
  }
  const { s, c } = table(20);
  c.playerAttack = false;
  nextRound(s);
  expect(s.combat!.attack).toBe(false);
  nextRound(s);
  expect(s.combat!.attack).toBe(true);
});
test("theft, life drain and healing items", () => {
  for (const id of [0, 3, 10, 13, 14]) {
    const { s, c } = table(id);
    s.gold = 8;
    s.hp = 40;
    const before = c.hp;
    if (id === 3 || id === 13) {
      use(s, c, 0);
      expect(s.hp).toBe(id === 13 ? 50 : 60);
      expect(c.hp - before).toBe(id === 3 ? 3 : 0);
    } else {
      drain(s, c, 8, true);
      if (id === 0) expect([s.gold, c.stolen]).toEqual([3, 5]);
      else if (id === 14) {
        expect(c.hp).toBe(before);
        c.hand = [14, 16];
        drain(s, c, 8, true);
        expect(c.hp - before).toBe(4);
      } else expect(c.hp - before).toBe(5);
    }
  }
});
test("Fortress stores prevented damage and releases once", () => {
  const { s, c } = table(9);
  expect(c.attack).toBe(false);
  c.playerAttack = true;
  modify(s, c, hand(c), 0, 0);
  nextRound(s);
  expect(warning(s, s.combat!)).toBe("Smash +10");
});
test("a pair cancels execution and the low-health cycle skips normal attacks", () => {
  const { s } = table(19);
  nextRound(s);
  const c = s.combat!;
  c.hand = [7, 20];
  c.hp = 30;
  modify(s, c, hand(c), 10, 0);
  nextRound(s);
  expect(warning(s, s.combat!)).toBe("Execute cancelled");
  nextRound(s);
  expect(s.combat!.value).toBe(1);
});
test("Dealer wins tied hands and Gambler cycles until Devil", () => {
  const { s, c } = table(24);
  expect(duel(18, 18, true, true, c.phase === 1)).toEqual({
    taken: 23,
    dealt: 9,
  });
  c.hp = 80;
  nextRound(s);
  expect(s.combat!.double).toBe(false);
  nextRound(s);
  expect(s.combat!.double).toBe(true);
  s.combat!.hp = 40;
  nextRound(s);
  expect(s.combat).toMatchObject({ phase: 3, attack: true, stand: 19 });
});
