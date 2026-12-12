import { rank, score } from "./blackjack";
import type { CombatState } from "./combat";
/** Suit initials work on both monochrome displays. */
export function card(id: number) {
  return rank(id) + "HDCS"[Math.floor(id / 13)];
}
export const combos = [
  "",
  "Pair",
  "Two Pair",
  "Straight",
  "Flush",
  "Blackjack",
  "Charlie",
  "Trips",
  "Str Flush",
] as const;
export type Combo = (typeof combos)[number];
/** Return the strongest subset by priority. Aces close either end of a run. */
function evaluate(cards: number[], natural: boolean) {
  let ranks = 0,
    pairs = 0,
    trips = false,
    repeated = 0;
  const suits = [0, 0, 0, 0],
    counts = [0, 0, 0, 0];
  for (const id of cards) {
    const bit = 1 << (id % 13),
      suit = Math.floor(id / 13);
    if (repeated & bit) trips = true;
    else if (ranks & bit) {
      pairs++;
      repeated |= bit;
    }
    ranks |= bit;
    suits[suit] |= bit;
    counts[suit]++;
  }
  if (suits.some(straight)) return 8;
  if (trips) return 7;
  if (cards.length >= 5) return 6;
  if (natural) return 5;
  if (Math.max(...counts) >= 3) return 4;
  if (straight(ranks)) return 3;
  return pairs >= 2 ? 2 : pairs;
}
/** Detect three adjacent bits, duplicating ace above king. */
function straight(bits: number) {
  bits |= (bits & 1) << 13;
  return !!(bits & (bits >> 1) & (bits >> 2));
}
/** Compute legal total and best combination without consuming randomness or changing cards. */
export function hand(c: CombatState) {
  const raw = score(c.hand),
    total = raw === 22 && c.saved22 ? (c.old ? 21 : 20) : raw;
  const valid = total <= 21;
  const natural = raw === 21 && c.hand.length === 2 && !c.changed;
  let i = valid && !c.legacy ? evaluate(c.hand, natural) : 0;
  if (valid && c.wild !== undefined) {
    const copy = c.hand.slice();
    for (let id = 0; id < 52 && i < 8; id++) {
      copy[c.wild] = id;
      i = Math.max(i, evaluate(copy, natural));
    }
  }
  return {
    total,
    valid,
    combo: combos[i],
    bonus: [0, 4, 8, 6, 0, 8, 10, 12, 10][i],
    block: i === 4 || i === 8 ? 6 : 0,
  };
}
