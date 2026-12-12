import { type CombatState, hit } from "./combat";
import { betReason, terms } from "./wager";
import { power } from "./powers";
import { has } from "./relics";
import { hand } from "./poker";
import { rank } from "./blackjack";
import type { Item } from "../content/items";
import { type Player, maxHP, heal } from "./inventory";
/** Explain item eligibility using public information and the active round. */
export function reason(p: Player, c: CombatState, k: Item) {
  if (k === "feather") return "Automatic on death";
  if (c.used && (!(has(p, "sleeve") || c.sleeve) || c.second))
    return "Item limit reached";
  if (["small", "large", "elixir"].includes(k) && p.hp === maxHP)
    return "Full HP";
  if (k === "fake") return betReason(p, c, false, true);
  if (k === "ace" && c.hand.at(-1)! % 13 === 0) return "Already an ace";
  if (k === "queen" && c.hand.at(-1)! % 13 === 11) return "Already a queen";
  if (k === "ball" && c.peek) return "Already revealed";
  if (
    k === "wild" &&
    (c.wild !== undefined ||
      (!c.old &&
        hand({ ...c, wild: c.hand.length - 1 }).combo === hand(c).combo))
  )
    return "No better combo";
  if (k === "dice" && !c.deck.some((x) => x % 13 >= 1 && x % 13 <= 5))
    return "No low cards";
  if (
    (k === "sand" && c.sand) ||
    (k === "net" && p.net) ||
    (k === "shield" && p.shield) ||
    (k === "smoke" && c.forged)
  )
    return "Already active";
  return "";
}
/** True when this item can be applied to this player and deal. */
export function usable(p: Player, c: CombatState, k: Item) {
  return !reason(p, c, k);
}
/** Spend one eligible bag slot and apply its effect without ending the turn. */
export function use(p: Player, c: CombatState, index: number) {
  const item = p.bag[index];
  if (!item || !usable(p, c, item)) return false;
  p.bag.splice(index, 1);
  if (c.used) {
    c.second = item;
    if (!c.old && has(p, "sleeve")) heal(p, 3);
  } else c.used = item;
  if (power(c) === "leech") {
    if (!c.old && c.hp === c.max) c.armor = Math.min(6, c.armor + 3);
    else c.hp = Math.min(c.max, c.hp + 3);
  }
  const half =
    power(c) === "surgeon" && (c.old || c.hand.length < 3 || !hand(c).valid);
  switch (item) {
    case "dice": {
      let j = c.deck.length - 1;
      while (c.deck[j] % 13 < 1 || c.deck[j] % 13 > 5) j--;
      c.deck.push(c.deck.splice(j, 1)[0]);
      if (c.peek) c.peek = rank(c.deck.at(-1)!);
      break;
    }
    case "sand":
      c.sand = true;
      break;
    case "fake":
      c.stake = 0;
      c.prize = terms(p, c).prize;
      c.bet = "open";
      break;
    case "net":
      p.net = true;
      break;
    case "elixir": {
      heal(p, half ? 15 : 30);
      const fee = Math.ceil(p.gold / 10);
      p.gold -= fee;
      p.spent = (p.spent ?? 0) + fee;
      break;
    }
    case "queen":
    case "switch": {
      const j = c.hand.length - 1,
        old = c.hand[j];
      if (item === "switch") {
        c.hand[j] = c.foe[0];
        c.foe[0] = old;
      } else c.hand[j] = old - (old % 13) + 11;
      c.changed = true;
      delete c.saved22;
      break;
    }
    case "smoke":
      c.forged = true;
      break;
    case "ace":
      c.changed = true;
      c.hand[c.hand.length - 1] -= c.hand.at(-1)! % 13;
      delete c.saved22;
      break;
    case "cut":
      c.deck.pop();
      if (c.old) delete c.peek;
      else c.peek = rank(c.deck.at(-1)!);
      break;
    case "wild":
      c.wild = c.hand.length - 1;
      break;
    case "small":
      heal(p, half ? 10 : 20);
      break;
    case "large":
      heal(p, half ? 22 : 45);
      break;
    case "shield":
      p.shield = true;
      break;
    case "ball":
      c.peek = rank(c.deck.at(-1)!);
      break;
    case "coin":
      c.changed = true;
      c.hand.pop();
      delete c.saved22;
      if (c.old && c.wild === c.hand.length) delete c.wild;
      hit(c);
      break;
  }
  return true;
}
