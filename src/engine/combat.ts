import { matching, has, effects } from "./relics";
import { modify, drain } from "./powers";
import { hand } from "./poker";
import { shuffle, score } from "./blackjack";
import { intent } from "./enemy-ai";
import { harm, heal, type Player } from "./inventory";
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
  cheatNow?: boolean;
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
export { use, usable } from "./consumables";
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
  if (c.doubleDown && h.valid && (a > b || b > 21)) dealt *= 2;
  const base = dealt,
    incoming = taken,
    tags: string[] = [];
  c.playerAttack = attack && h.valid;
  const { bonus, block } = effects(p, c, h);
  if (c.saved22) tags.push("Roulette");
  if (c.doubleDown) tags.push("Double");
  if (c.cheatNow) tags.push("Cheat: Def");
  if (!attack && base) tags.push("Riposte");
  if (!c.attack && attack && incoming && h.valid) tags.push("Foe riposte");
  if (c.id === 4 && dealt && c.armor) tags.push("Tax -" + c.armor * 3);
  if (c.id === 19 && c.value === 2)
    tags.push(c.cancelled ? "Mark broken" : "Execute");
  if (c.id === 9 && c.attack && incoming) tags.push("Smash");
  if (c.double) tags.push("Both x2");
  if (c.phase === 1 && a === b) tags.push("Dealer wins tie");
  const wins = h.valid && (a > b || b > 21);
  if (dealt) dealt += bonus;
  if (!c.old && p.floor === 4 && attack && a === 21 && wins && dealt) {
    dealt += 4;
    tags.push("21 +4");
  }
  ({ taken, dealt } = modify(p, c, h, dealt, taken));
  if (!c.old && c.playerAttack && dealt && enemy <= 8 && has(p, "undertaker")) {
    dealt = Math.max(dealt, c.hp);
    tags.push("Execute");
  }
  if (!c.old && c.bet === "open" && wins) {
    if (has(p, "high")) {
      dealt += 5;
      tags.push("Wager +5");
    }
    if (matching(p, "D") >= 2) c.nextBlock = 5;
  }
  taken = Math.max(0, taken - block - (c.extraBlock ?? 0));
  if (taken && p.net) {
    taken = Math.min(15, taken);
    p.net = false;
    tags.push("Net");
  }
  const before = p.hp;
  if (
    !c.old &&
    c.playerAttack &&
    (a > b || b > 21) &&
    dealt >= c.hp &&
    taken - (p.shield ? 10 : 0) >= before
  ) {
    tags.unshift("Last Stand: 1 HP");
    taken = before - 1 + (p.shield ? 10 : 0);
  }
  const loss = Math.min(before, Math.max(0, taken - (p.shield ? 10 : 0)));
  if (p.shield && taken) tags.push("Insurance");
  const revived = harm(p, taken);
  if (has(p, "mirror") && !attack && h.valid && c.attack && b <= 21 && !loss)
    dealt += c.old ? 4 : 5;
  if (has(p, "seven") && a === 17 && (b > 21 || a > b) && dealt && p.hp)
    tags.push("Seven +" + heal(p, c.old ? 4 : 7));
  if (!c.old) {
    if (h.combo === "Blackjack" && matching(p, "H") >= 2 && p.hp)
      tags.push("H +" + heal(p, 3));
    if (
      attack &&
      c.attack &&
      h.valid &&
      b <= 21 &&
      (a < b || (a === b && c.phase === 1)) &&
      has(p, "casualty")
    )
      c.nextBlock = (c.nextBlock ?? 0) + 4;
    if (!attack && c.attack && h.valid && b <= 21 && !loss) {
      if (has(p, "spoon") && !c.spoon) c.spoon = c.nextPeek = true;
      if (matching(p, "C") >= 2) c.nextBlock = (c.nextBlock ?? 0) + 3;
    }
  }
  if (
    !c.old &&
    p.floor === 2 &&
    !attack &&
    h.valid &&
    c.attack &&
    b <= 21 &&
    !loss
  ) {
    c.nextBlock = (c.nextBlock ?? 0) + 3;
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
  if (attack && c.attack && h.valid && b <= 21 && !tags.length) {
    const mult = c.old ? "1.5" : "1.25";
    tags.push(
      a === b && c.phase !== 1
        ? "Tie: both x1"
        : wins
          ? "You x" + mult + "   Foe x0.5"
          : "You x0.5   Foe x" + mult,
    );
  }
  if (c.nextBlock) tags.push("Block " + c.nextBlock + " next");
  if (c.nextPeek) tags.push("Spoon");
  if (c.stolen) tags.push(c.stolen + " C stolen");
  if (foeLoss < 0) tags.push("Foe heals " + -foeLoss);
  if (revived) tags.unshift("Second Chance");
  c.receipt = {
    before,
    after: p.hp,
    taken: loss,
    dealt: Math.max(0, foeLoss),
    base,
    incoming,
    bonus: base ? bonus : 0,
    block: block + (c.extraBlock ?? 0),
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
