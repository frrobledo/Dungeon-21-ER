import { has, effects } from "./relics";
import { power, modify, drain } from "./powers";
import { hand } from "./poker";
import { shuffle, score, rank } from "./blackjack";
import { intent } from "./enemy-ai";
import { harm, heal, maxHP, type Player } from "./inventory";
import type { Stream } from "./random";
import type { Item } from "../content/items";
export interface CombatState {
  id: number;
  receipt?: import("./receipt").Receipt;
  old?: boolean;
  elite?: import("./state").Elite;
  plating?: number;
  extraBlock?: number;
  nextBlock?: number;
  read?: boolean;
  spoon?: boolean;
  nextPeek?: boolean;
  sleeve?: boolean;
  cheated?: boolean;
  sand?: boolean;
  doubleDown?: boolean;
  stake?: number;
  prize?: number;

  turn: number;
  armor: number;
  stolen: number;
  value: number;
  phase?: number;
  double?: boolean;
  previous?: boolean;
  taxed?: boolean;
  cancelled?: boolean;
  bet?: "open" | "closed";
  legacy?: boolean;
  saved22?: boolean;
  changed?: boolean;
  wild?: number;
  final?: number;
  hp: number;
  max: number;
  deck: number[];
  hand: number[];
  foe: number[];
  attack: boolean;
  stand: number;
  defenses: number;
  rescued?: boolean;
  second?: Item;
  forged?: boolean;
  used?: Item;
  peek?: string;
  playerAttack?: boolean;
}
/** Start another round, carrying forward only enemy health and defense streak. */
export function deal(
  s: Stream,
  id: number,
  hp: number,
  max = hp,
  defenses = 0,
  legacy = false,
): CombatState {
  const deck = shuffle(s);
  return {
    id,
    turn: 1,
    armor: 0,
    stolen: 0,
    value: 0,
    hp,
    max,
    deck,
    hand: [deck.pop()!, deck.pop()!],
    foe: [deck.pop()!],
    ...intent(s, id, hp, max, defenses, legacy),
  };
}
/** Draw one card and clear any preview of the top card. */
export function hit(c: CombatState) {
  c.hand.push(c.deck.pop()!);
  delete c.peek;
}
/** Check turn limits, passive items and effects that would have no benefit. */
export function usable(p: Player, c: CombatState, item: Item) {
  return (
    (!c.used || (has(p, "sleeve") && !c.second)) &&
    !(item === "smoke" && c.forged) &&
    !(item === "wild" && c.wild !== undefined) &&
    !(item === "ace" && c.hand.at(-1)! % 13 === 0) &&
    !(item === "ball" && c.peek) &&
    item !== "feather" &&
    !(item === "shield" && p.shield) &&
    !((item === "small" || item === "large") && p.hp === maxHP)
  );
}
/** Spend one eligible bag slot and apply its effect without ending the turn. */
export function use(p: Player, c: CombatState, index: number) {
  const item = p.bag[index];
  if (!item || !usable(p, c, item)) return false;
  p.bag.splice(index, 1);
  if (c.used) c.second = item;
  else c.used = item;
  if (power(c) === "leech") {
    if (!c.old && c.hp === c.max) c.armor = Math.min(6, c.armor + 3);
    else c.hp = Math.min(c.max, c.hp + 3);
  }
  const half =
    power(c) === "surgeon" && (c.old || c.hand.length < 3 || !hand(c).valid);
  switch (item) {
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
      delete c.peek;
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
      if (c.wild === c.hand.length) delete c.wild;
      hit(c);
      break;
  }
  return true;
}
/** Evaluate outgoing damage from a valid hand against the opposing action. */
function damage(
  a: number,
  b: number,
  attack: boolean,
  opposes: boolean,
  old: boolean,
) {
  if (!attack)
    return !old && opposes && a > b && b <= 21 ? Math.round(a / 4) : 0;
  if (b > 21) return a;
  if (!opposes) return a > b ? Math.round(a / 4) : 0;
  return Math.round(a * (a === b ? 1 : a > b ? (old ? 1.5 : 1.25) : 0.5));
}
/** Compute simultaneous damage, with a single compulsory counter on player bust. */
export function duel(
  a: number,
  b: number,
  attack: boolean,
  enemyAttack: boolean,
  houseTie = false,
  old = false,
) {
  if (a > 21) return { taken: b > 21 ? 0 : b, dealt: 0 };
  if (houseTie && a === b)
    return {
      taken: enemyAttack
        ? Math.round(b * (attack ? (old ? 1.5 : 1.25) : 0.25))
        : 0,
      dealt: attack && enemyAttack ? Math.round(a / 2) : 0,
    };
  return {
    taken: b > 21 ? 0 : damage(b, a, enemyAttack, attack, old),
    dealt: damage(a, b, attack, enemyAttack, old),
  };
}
/** Read the profile threshold using the raw total before smoke. */
export function needsCard(c: CombatState) {
  return c.foe.length < 2 || score(c.foe) < c.stand;
}
/** Reveal the next saved card without applying damage or rolling randomness. */
export function drawEnemy(c: CombatState) {
  if (needsCard(c)) c.foe.push(c.deck.pop()!);
}
/** Finish the enemy hand and update both participants. Return a readable receipt. */
export function resolve(p: Player, c: CombatState, attack: boolean, rest = 0) {
  const enemy = c.hp;
  const h = hand(c),
    a = h.total;
  while (needsCard(c)) drawEnemy(c);
  let b = score(c.foe);
  if ((c.forged || c.used === "smoke") && b <= 21) b = Math.max(0, b - 5);
  c.final = b;
  let { taken, dealt } = duel(a, b, attack, c.attack, c.phase === 1, c.old);
  const base = dealt,
    incoming = taken,
    tags: string[] = [];
  c.playerAttack = attack && h.valid;
  const { bonus, block } = effects(p, c, h);
  const wins = h.valid && (a > b || b > 21);
  if (dealt) dealt += bonus;
  if (!c.old && p.floor === 4 && attack && a === 21 && wins && dealt) {
    dealt += 4;
    tags.push("21 +4");
  }
  ({ taken, dealt } = modify(p, c, h, dealt, taken));
  taken = Math.max(0, taken - block - (c.extraBlock ?? 0));
  const before = p.hp;
  if (
    !c.old &&
    c.playerAttack &&
    (a > b || b > 21) &&
    dealt >= c.hp &&
    taken - (p.shield ? 10 : 0) >= before
  ) {
    tags.push("Last Stand: 1 HP");
    taken = before - 1 + (p.shield ? 10 : 0);
  }
  const loss = Math.min(before, Math.max(0, taken - (p.shield ? 10 : 0)));
  if (p.shield && taken) tags.push("Insurance");
  const revived = harm(p, taken);
  if (has(p, "mirror") && !attack && h.valid && c.attack && b <= 21 && !loss)
    dealt += 4;
  if (has(p, "seven") && a === 17 && (b > 21 || a > b) && dealt && p.hp)
    heal(p, 4);
  if (
    !c.old &&
    p.floor === 2 &&
    !attack &&
    h.valid &&
    c.attack &&
    b <= 21 &&
    !loss
  ) {
    c.nextBlock = 3;
    tags.push("Guard +3");
  }
  if (
    !c.old &&
    p.floor === 3 &&
    attack &&
    wins &&
    h.combo &&
    c.hand.some((x) => x < 13) &&
    p.hp
  ) {
    tags.push("Heart +" + heal(p, 2));
  }
  c.hp = Math.max(0, c.hp - dealt);
  drain(p, c, loss, h.valid);
  // Optional recovery is used only by the balance experiment.
  if (rest && a <= 21 && b <= 21 && !attack && !c.attack) {
    heal(p, rest);
    c.hp = Math.min(c.max, c.hp + rest);
  }
  const title =
    (a > 21 ? "Bust" : attack ? "Atk" : "Def") +
    " " +
    a +
    " vs " +
    (b > 21 ? "Bust" : c.attack ? "Atk" : "Def") +
    " " +
    b;
  const delta = before - p.hp,
    foeLoss = enemy - c.hp;
  if (revived) tags.unshift("Second Chance");
  c.receipt = {
    before,
    after: p.hp,
    taken: loss,
    dealt: foeLoss,
    base,
    incoming,
    bonus: base ? bonus : 0,
    block,
    modifier: dealt - base - (base ? bonus : 0),
    combo: h.combo,
    tags,
    reason: !h.valid
      ? "Bust"
      : !attack && !c.attack
        ? "Stalemate"
        : !attack && base
          ? "Riposte"
          : !dealt
            ? base || !attack
              ? "Blocked"
              : "Miss"
            : "Attack",
  };
  return [
    title,
    (revived
      ? "Second Chance"
      : "You " + (delta > 0 ? "-" : "+") + Math.abs(delta)) +
      "  Foe " +
      (foeLoss > 0 ? "-" : "+") +
      Math.abs(foeLoss),
  ];
}
