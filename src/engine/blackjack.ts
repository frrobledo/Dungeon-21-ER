import { roll, type Stream } from "./random";
/** Return whether an ace supplies ten extra points to the total. */
export function soft(cards: number[]) {
  return (
    score(cards) >
    cards.reduce((sum, id) => sum + Math.min(10, (id % 13) + 1), 0)
  );
}
/** Shuffle unique card IDs with the supplied run stream. Draw from the end. */
export function shuffle(s: Stream) {
  const deck = Array.from({ length: 52 }, (_, i) => i);
  for (let i = 51; i > 0; i--) {
    const j = roll(s, i + 1);
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
/** Convert a card ID to its visible rank, independent of suit. */
export function rank(id: number) {
  return ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"][
    id % 13
  ];
}
/** Return the strongest legal ace valuation, or the smallest bust total. */
export function score(cards: number[]) {
  let total = 0,
    ace = false;
  for (const c of cards) {
    total += Math.min(10, (c % 13) + 1);
    ace ||= c % 13 === 0;
  }
  return total + (ace && total <= 11 ? 10 : 0);
}
