import { roll } from "./random";
import type { Player } from "./inventory";
import type { GameState } from "./state";
import type { CombatState } from "./combat";
import { score } from "./blackjack";
import type { hand } from "./poker";
export const relics = {
  heart: ["Bleeding Heart", "Win with a valid hand to heal 4 HP per heart."],
  diamond: ["Diamond Tooth", "Attack hit: +1 damage and 2 chips per diamond."],
  club: ["Iron Club", "Block 2 per club in a valid hand."],
  spade: ["Spade Crown", "Deal 2 extra per spade on a hit."],
  deck: ["Marked Deck", "Peek on rounds 1 and 4."],
  masks: ["Twin Masks", "Double Pair and Two Pair damage bonuses."],
  roulette: ["Broken Roulette", "Your first 22 in each fight becomes 20."],
  shoe: ["Golden Horseshoe", "Earn 10 extra chips per regular win."],
  mirror: ["Black Mirror", "Fully block an attack to reflect 5 damage."],
  finger: ["Fifth Finger", "4 cards: +4, block 2. 5+: +10, block 5."],
  sleeve: ["Dealer's Sleeve", "Two items per round. Second heals 3."],
  contract: ["Blood Contract", "Below 40 HP your hits deal 6 extra."],
  seal: ["Royal Seal", "Deal 2 extra per J, Q or K on a hit."],
  snake: ["Snake Eyes", "One ace blocks 3. Two or more block 12."],
  purse: ["Velvet Purse", "Cashier prices drop 20%."],
  seven: ["Lucky Seven", "Win with 17 and deal damage to heal 7."],
  undertaker: ["The Undertaker", "Attack hits execute foes at 8 HP or less."],
  spoon: ["Bent Spoon", "First full defense reveals next round’s draw."],
  ledger: ["Red Ledger", "Heal 3 per 50 chips spent on purchases."],
  cigarette: ["Last Cigarette", "Below 20 HP, block 5 on valid hands."],
  cheat: ["The Cheat", "First busting Hit per fight is undone. Defend."],
  glass: ["Glass Heart", "Above 90 HP, hits deal 5 extra."],
  debt: ["The Gambler's Debt", "Enter later halls for +40 chips and -5 HP."],
  dead: ["Dead Man's Hand", "Two aces in a valid hand add 10 damage."],
  casualty: ["Casualty Insurance", "Lose an attack clash: block 4 next round."],
  high: ["The High Roller", "Winning a wager deals 5 damage."],
} as const;
export type Relic = keyof typeof relics;
/** Check a passive without requiring standalone combat fixtures to own relics. */
export function has(p: Player, key: Relic) {
  return !!p.relics?.includes(key);
}
export const suits = {
  heart: "H",
  seven: "H",
  contract: "H",
  glass: "H",
  cigarette: "H",
  ledger: "H",
  club: "C",
  mirror: "C",
  sleeve: "C",
  finger: "C",
  spoon: "C",
  casualty: "C",
  spade: "S",
  seal: "S",
  masks: "S",
  snake: "S",
  undertaker: "S",
  dead: "S",
  cheat: "S",
  diamond: "D",
  shoe: "D",
  purse: "D",
  deck: "D",
  roulette: "D",
  debt: "D",
  high: "D",
} as const satisfies Record<Relic, string>;
export const synergy = {
  H: "Natural heals 3",
  C: "Full defense: block 3 next",
  S: "+4 below 25% foe HP",
  D: "Win bet: block 5 next",
};
/** Count owned passives with the given suit. */
export function matching(p: Player, key: string) {
  let n = 0;
  for (const k of p.relics ?? []) if (suits[k] === key) n++;
  return n;
}
/** Seed distinct opening suits and prioritize one incomplete synergy in later drafts. */
export function offer(s: GameState, n = 3) {
  const pool = (Object.keys(relics) as Relic[]).filter((k) => !has(s, k)),
    picked: Relic[] = [];
  while (picked.length < n && pool.length) {
    const shortlist =
      n === 1 || (picked.length === 2 && s.relics.length)
        ? pool
        : !picked.length
          ? pool.filter((k) => matching(s, suits[k]) === 1)
          : pool.filter((k) => !picked.some((x) => suits[x] === suits[k]));
    const choices = shortlist.length ? shortlist : pool,
      k = choices[roll(s, choices.length)];
    picked.push(k);
    pool.splice(pool.indexOf(k), 1);
  }
  return picked;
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
    if (
      has(p, "finger") &&
      (c.old ? h.combo === "Charlie" : c.hand.length >= 5)
    ) {
      bonus += 10;
      block += 5;
    }
    if (!c.old) {
      const aces = c.hand.filter((x) => x % 13 === 0).length;
      if (aces === 1 && has(p, "snake")) block += 3;
      if (aces >= 2 && has(p, "dead")) bonus += 10;
      if (has(p, "finger") && c.hand.length === 4) {
        bonus += 4;
        block += 2;
      }
      if (has(p, "cigarette") && p.hp < 20) block += 5;
      if (has(p, "glass") && p.hp > 90) bonus += 5;
      if (c.hp * 4 < c.max && matching(p, "S") >= 2) bonus += 4;
      if (has(p, "diamond") && c.playerAttack !== false) bonus += suit(c, 1);
    }
    if (has(p, "contract") && p.hp < 40) bonus += 6;
    if (has(p, "seal")) bonus += 2 * c.hand.filter((x) => x % 13 >= 10).length;
    if (has(p, "snake") && c.hand.filter((x) => x % 13 === 0).length >= 2)
      block += 12;
  }
  return { bonus, block };
}
