import { roll } from "./random";
import type { Player } from "./inventory";
import type { GameState } from "./state";
import type { CombatState } from "./combat";
import { score } from "./blackjack";
import type { hand } from "./poker";
export const relics = {
  heart: ["Bleeding Heart", "Win with a valid hand to heal 3 HP per heart."],
  diamond: [
    "Diamond Tooth",
    "Win with a valid hand to earn 3 chips per diamond.",
  ],
  club: ["Iron Club", "Block 2 per club in a valid hand."],
  spade: ["Spade Crown", "Deal 2 extra per spade on a hit."],
  deck: ["Marked Deck", "See the next card at the start of each fight."],
  masks: ["Twin Masks", "Double Pair and Two Pair damage bonuses."],
  roulette: ["Broken Roulette", "Your first 22 in each fight becomes 21."],
  shoe: ["Golden Horseshoe", "Earn 10 extra chips per regular win."],
  mirror: ["Black Mirror", "Fully block an attack to reflect 4 damage."],
  finger: ["Fifth Finger", "Charlie adds another 10 damage and blocks 5."],
  sleeve: ["Dealer's Sleeve", "Play two items each round."],
  contract: ["Blood Contract", "Below 40 HP your hits deal 6 extra."],
  seal: ["Royal Seal", "Deal 2 extra per J, Q or K on a hit."],
  snake: ["Snake Eyes", "Two aces in a valid hand block 12."],
  purse: ["Velvet Purse", "Cashier prices drop 20%."],
  seven: ["Lucky Seven", "Win with 17 and deal damage to heal 4."],
} as const;
export type Relic = keyof typeof relics;
/** Check a passive without requiring standalone combat fixtures to own relics. */
export function has(p: Player, key: Relic) {
  return !!p.relics?.includes(key);
}
/** Draw distinct offers from unowned passives using only the run stream. */
export function offer(s: GameState, n = 3) {
  const pool = (Object.keys(relics) as Relic[]).filter((k) => !has(s, k));
  return Array.from(
    { length: n },
    () => pool.splice(roll(s, pool.length), 1)[0],
  );
}
/** Count cards matching a suit index in HDCS order. */
export function suit(c: CombatState, index: number) {
  return c.hand.filter((x) => Math.floor(x / 13) === index).length;
}
/** Consume the first saved 22 immediately, retaining the rescue only for this hand. */
export function rescue(p: Player, c: CombatState) {
  if (!c.rescued && has(p, "roulette") && score(c.hand) === 22)
    c.saved22 = c.rescued = true;
}
/** Return additive effects only for legal totals. */
export function effects(p: Player, c: CombatState, h: ReturnType<typeof hand>) {
  let { bonus, block } = h;
  if (h.valid && !c.legacy) {
    if (has(p, "club")) block += 2 * suit(c, 2);
    if (has(p, "spade")) bonus += 2 * suit(c, 3);
    if (has(p, "masks") && (h.combo === "Pair" || h.combo === "Two Pair"))
      bonus += h.bonus;
    if (has(p, "finger") && h.combo === "Charlie") {
      bonus += 10;
      block += 5;
    }
    if (has(p, "contract") && p.hp < 40) bonus += 6;
    if (has(p, "seal")) bonus += 2 * c.hand.filter((x) => x % 13 >= 10).length;
    if (has(p, "snake") && c.hand.filter((x) => x % 13 === 0).length >= 2)
      block += 12;
  }
  return { bonus, block };
}
