import { test, expect } from "vitest";
import { Journal } from "../src/platform/storage";
import { shuffle } from "../src/engine/blackjack";
/** Return a fresh in-memory Even App store with fault injection. */
function memory() {
  const values = new Map<string, string>();
  return {
    values,
    fail: false,
    async getLocalStorage(k: string) {
      return values.get(k) ?? "";
    },
    async setLocalStorage(k: string, v: string) {
      if (this.fail) return false;
      values.set(k, v);
      return true;
    },
  };
}
test("reopens the exact hand and next card, even after a torn write", async () => {
  const store = memory(),
    journal = new Journal(store);
  const deck = shuffle({ rng: 42 }),
    hand = [deck.pop(), deck.pop()];
  const first = journal.save({ deck, hand });
  hand.push(deck.pop());
  await Promise.all([first, journal.save({ deck, hand })]);
  expect(await new Journal(store).load()).toEqual({ deck, hand });
  store.values.set("dungeon21.save.b", "{");
  expect(await new Journal(store).load()).toEqual({
    deck: [...deck, hand[2]],
    hand: hand.slice(0, 2),
  });
});
test("failed writes preserve the previous checkpoint and allow retry", async () => {
  const store = memory(),
    j = new Journal(store);
  await j.save({ hp: 10 });
  store.fail = true;
  await expect(j.save({ hp: 5 })).rejects.toThrow();
  expect(await j.load()).toEqual({ hp: 10 });
  store.fail = false;
  await j.save({ hp: 5 });
  expect(await j.load()).toEqual({ hp: 5 });
});
