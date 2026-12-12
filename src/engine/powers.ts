import { score } from "./blackjack";
import { monsters } from "../content/monsters";
import type { CombatState } from "./combat";
import type { Player } from "./inventory";
import type { hand } from "./poker";
import { roll, type Stream } from "./random";
/** Select the active trait, excluding encounters carried over from version one. */
export function power(c: CombatState) {
  return c.legacy ? "legacy" : monsters[c.id].power;
}
/** Roll public modifiers once and carry only persistent encounter counters. */
export function prepare(s: Stream, c: CombatState, old?: CombatState) {
  c.turn = (old?.turn ?? 0) + 1;
  c.armor = old?.armor ?? 0;
  c.stolen = old?.stolen ?? 0;
  c.taxed = old?.taxed;
  c.previous = old?.playerAttack ?? false;
  const low = c.hp * 2 < c.max;
  switch (power(c)) {
    case "dice":
      c.value = 1 + roll(s, 6);
      break;
    case "wheel":
      c.value = roll(s, 2);
      break;
    case "king":
      if (!old) c.armor = 3;
      else if (low && !c.taxed) {
        c.armor++;
        c.taxed = true;
      }
      break;
    case "guard":
      if (!old) c.armor = 10;
      break;
    case "brass":
    case "jack":
      c.attack = c.turn % 2 === 0;
      if (!c.old && power(c) === "brass" && !c.attack) c.armor += 2;
      break;
    case "queen":
      if (low) c.hp = Math.max(1, c.hp - 3);
      break;
    case "ace":
      c.value = old?.value === 1 ? 2 : low || old?.value === 0 ? 1 : 0;
      c.attack = c.value !== 1;
      c.cancelled = c.value === 2 && old?.cancelled;
      break;
    case "joker":
      c.attack = !old || (c.turn % 2 === 0 ? c.previous : !c.previous);
      break;
    case "croupier":
      c.value = (c.turn - 1) % 4;
      break;
    case "house":
      c.phase = c.hp * 3 > c.max * 2 ? 1 : c.hp * 3 > c.max ? 2 : 3;
      c.double = c.phase === 2 && old?.phase === 2 && !old.double;
      if (c.phase === 1) c.stand = 17;
      if (c.phase === 3) {
        c.attack = true;
        c.stand = 19;
      }
      break;
  }
}
/** Compute the advertised bonus from current health, chips and visible cards. */
function extra(p: Player, c: CombatState) {
  if (c.sand) return 0;
  switch (power(c)) {
    case "dice":
      return !c.old && c.hand.some((x) => (x % 13) + 1 === c.value)
        ? 0
        : c.value;
    case "brass":
      return c.attack ? 8 : 0;
    case "jack":
      return c.attack ? c.armor + (c.hp * 2 < c.max ? 5 : 0) : 0;
    case "widow":
      return p.hp < 60 &&
        (c.old ||
          !(
            (score(c.hand) <= 21 || (c.saved22 && score(c.hand) === 22)) &&
            c.hand.some((x) => x < 13)
          ))
        ? 6
        : 0;
    case "blood":
      return c.attack && c.hp > 3 ? 6 : 0;
    case "queen":
      return c.hp * 2 < c.max ? 5 : 0;
    case "blades":
      return c.hand.length === 2 ? 5 : 0;
    case "shark":
      return 2 * (c.hand.length - 2);
    case "executioner":
      return 10;
    case "ace":
      return c.value === 2 && !c.cancelled ? (c.old ? 20 : 12) : 0;
    case "collector":
      return c.old
        ? Math.min(10, 2 * Math.floor(p.gold / 25))
        : Math.min(8, 2 * Math.floor(p.gold / 50));
    default:
      return 0;
  }
}
/** Short live warning, also used in the paused rulebook. */
export function warning(p: Player, c: CombatState): string {
  const plus = "+" + extra(p, c);
  switch (power(c)) {
    case "legacy":
      return "Classic";
    case "mimic":
      return "Steal 5C";
    case "twins":
      return "No combo -5";
    case "dice":
      return "Die " + c.value + " " + plus;
    case "leech":
      return c.armor ? "Armor " + c.armor : "Item heals 3";
    case "king":
      return "Tax " + c.armor + " (-" + c.armor * 3 + ")";
    case "guard":
      return "Armor " + c.armor;
    case "turtle":
      return "Your two -6";
    case "counter":
      return c.previous ? "Atk again -8" : "Repeat -8";
    case "brass":
      return c.attack ? "Punch +8" : "Guard then +8";
    case "jack":
      return c.attack ? "Smash " + plus : "Guard > Smash";
    case "eater":
      return "Drain 5";
    case "widow":
      return "Mark " + plus;
    case "blood":
      return extra(p, c) ? "Pay 3 for +6" : "No sacrifice";
    case "surgeon":
      return !c.old && c.hand.length >= 3 ? "Full drinks" : "Heal x0.5";
    case "queen":
      return "H stops drain " + plus;
    case "blades":
      return "Your two +5";
    case "shark":
      return "Your draws " + plus;
    case "executioner":
      return "Bust +10";
    case "knight":
      return c.old ? "21 hits x2" : "Combo stops x2";
    case "ace":
      return c.value === 1
        ? "Combo stops +" + (c.old ? 20 : 12)
        : c.value === 2
          ? c.cancelled
            ? "Execute cancelled"
            : "Execute " + plus
          : "Mark next";
    case "joker":
      return c.turn === 1 ? "Opening" : c.turn % 2 ? "Invert" : "Copy";
    case "wheel":
      return (c.value ? "Odd" : "Even") + " -8";
    case "collector":
      return "Chips " + plus;
    case "croupier":
      return ["Face -4", "2 cards +6", "Both x1.5", "Suit pair DR8"][c.value];
    case "house":
      return c.phase === 1
        ? "Dealer wins ties"
        : c.phase === 2
          ? c.double
            ? "Both x2 now"
            : "Both x2 next"
          : "Devil combo +8";
  }
}
/** Apply enemy rules to positive hits. Armor and charge counters mutate once at settlement. */
export function modify(
  p: Player,
  c: CombatState,
  h: ReturnType<typeof hand>,
  dealt: number,
  taken: number,
) {
  const kind = power(c);
  if (taken && (kind !== "executioner" || !h.valid)) taken += extra(p, c);
  switch (kind) {
    case "twins":
      if (!h.combo) dealt -= 5;
      break;
    case "king":
      if (dealt) {
        dealt -= 3 * c.armor;
        c.armor = Math.max(0, c.armor - (h.combo ? 2 : 1));
      }
      break;
    case "leech":
    case "brass":
      if (!c.old) {
        if (kind === "brass" && c.playerAttack && h.combo && dealt) c.armor = 0;
        const loss = Math.min(c.armor, dealt);
        c.armor -= loss;
        dealt -= loss;
      }
      break;
    case "guard": {
      if (!c.old && c.playerAttack && c.hand.some((x) => x >= 26 && x < 39))
        c.armor = Math.max(0, c.armor - 5);
      const n = Math.min(c.armor, dealt);
      c.armor -= n;
      dealt -= n;
      break;
    }
    case "turtle":
      if (c.hand.length === 2) dealt -= 6;
      break;
    case "counter":
      if (c.previous) dealt -= 8;
      break;
    case "jack":
      c.armor =
        !c.attack && c.playerAttack && h.valid
          ? Math.min(10, Math.max(0, h.total - dealt))
          : 0;
      break;
    case "blood":
      if (extra(p, c)) c.hp -= 3;
      break;
    case "knight":
      if (c.final === 21 && (c.old || !h.combo)) taken *= 2;
      break;
    case "ace":
      if (c.value === 1) c.cancelled = !!h.combo;
      break;
    case "wheel":
      if (h.total % 2 === c.value) dealt -= 8;
      break;
    case "croupier":
      if (c.value === 0) dealt -= 4 * c.hand.filter((x) => x % 13 >= 10).length;
      if (c.value === 1 && !c.sand && taken && c.hand.length === 2) taken += 6;
      if (c.value === 2) {
        taken = Math.round(taken * 1.5);
        dealt = Math.round(dealt * 1.5);
      }
      if (
        c.value === 3 &&
        h.valid &&
        new Set(c.hand.map((x) => Math.floor(x / 13))).size < c.hand.length
      )
        taken -= 8;
      break;
    case "house":
      if (c.double) {
        taken *= 2;
        dealt *= 2;
      }
      if (c.phase === 3 && dealt && h.combo) dealt += 8;
  }
  if (taken > 0 && !c.sand)
    taken +=
      Math.min(10, Math.max(0, (p.cycle ?? 0) - 1)) +
      (c.elite === "Enraged" && c.hp * 2 < c.max ? 4 : 0);
  if (c.plating && dealt > 0) {
    const n = Math.min(dealt, c.plating);
    dealt -= n;
    c.plating -= n;
  }
  return { taken: Math.max(0, taken), dealt: Math.max(0, dealt) };
}
/** Apply theft and healing from actual damage, without resurrecting a defeated rival. */
export function drain(p: Player, c: CombatState, loss: number, valid: boolean) {
  if (!loss) return;
  if (power(c) === "mimic") {
    const n = Math.min(5, p.gold);
    p.gold -= n;
    c.stolen += n;
  }
  if (!c.hp) return;
  if (c.elite === "Vampiric") c.hp = Math.min(c.max, c.hp + 3);
  if (power(c) === "eater") c.hp = Math.min(c.max, c.hp + 5);
  if (power(c) === "queen" && !(valid && c.hand.some((x) => x < 13)))
    c.hp = Math.min(c.max, c.hp + Math.floor(loss / 2));
}
