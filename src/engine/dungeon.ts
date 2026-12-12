import { steps, quick, enterHall, endless } from "./modes";
import { fightActions } from "./actions";
import { raise, payout } from "./wager";
import { has, suit, offer } from "./relics";
import { rank, score, soft } from "./blackjack";
import { prepare } from "./powers";

import { floors } from "../content/floors";
import { monsters } from "../content/monsters";
import { roll } from "./random";
import { deal, resolve } from "./combat";
import { hand } from "./poker";

import { heal, maxHP } from "./inventory";
import { statistics, show, type GameState, type DungeonNode } from "./state";
import { routes, regularBoost } from "./routes";
export { routes };
import { enqueue } from "./chains";
/** Create a clean first floor and its persisted initial choice set. */
export function start(
  seed: number,
  mode: GameState["mode"] = "Standard",
  contract: GameState["contract"] = "None",
): GameState {
  const s: GameState = {
    mode,
    contract,
    cycle: 0,
    stats: statistics(),
    seed,
    visited: [],
    normalWin: false,
    relics: [],
    offers: [],
    rng: seed >>> 0 || 1,
    hp: maxHP,
    gold: 0,
    shield: false,
    bag: contract === "Empty Pockets" ? [] : ["small"],
    floor: 1,
    step: 1,
    paths: [],
    screen: "intro",
    cursor: 0,
    stock: [],
    message: [],
    event: 0,
    won: false,
    kills: 0,
    rounds: 0,
    earned: 0,
    spent: 0,
  };
  s.paths = routes(s);
  if (quick(s) && contract !== "Purist") {
    s.opening = true;
    s.offers = offer(s);
  }
  return s;
}
/** Suggest an action using only the visible hand and public preview. */
export function focusHand(s: GameState) {
  const c = s.combat!,
    h = hand(c);
  if (s.contract === "High Roller") raise(s);
  const bust = c.peek && score([...c.hand, c.deck.at(-1)!]) > 21;
  show(
    s,
    "fight",
    fightActions.indexOf(
      bust || h.total >= (soft(c.hand) ? 18 : 17) ? "Atk" : "Hit",
    ),
  );
}
/** Prepare the opening hand and show the rival's power before the first action. */
export function encounter(
  s: GameState,
  id: number,
  elite?: DungeonNode["elite"],
  prep?: number,
) {
  const f = floors[s.floor - 1];
  s.combat = deal(
    s,
    id,
    id === f.chief
      ? f.boss
      : f.min +
          (s.floor > 1 ? regularBoost : 0) +
          Math.floor(
            Math.pow(roll(s, 10000) / 10000, 1 / s.floor) * (f.max - f.min + 1),
          ),
  );
  const c = s.combat;
  c.max = c.hp = Math.round(
    c.hp * (quick(s) ? 0.75 : 1 + Math.max(0, s.cycle - 1) * 0.15),
  );
  c.elite = elite;
  c.plating = elite === "Armored" ? 8 : 0;
  if (elite === "Wealthy") c.hp = c.max += 10;
  if (prep === 4) c.hp -= 6;
  c.read = prep === 1;
  c.sleeve = prep === 2;
  prepare(s, c);
  if (c.read || has(s, "deck")) s.combat.peek = rank(s.combat.deck.at(-1)!);
  show(s, "encounter");
}
/** Start the next round without resetting enemy health or behavior. */
export function nextRound(s: GameState) {
  const c = s.combat!;
  s.combat = deal(s, c.id, c.hp, c.max, c.defenses, c.legacy);
  Object.assign(s.combat, {
    cheated: c.cheated,
    spoon: c.spoon,
    elite: c.elite,
    plating: c.plating,
    extraBlock: c.nextBlock,
    old: c.old,
  });
  s.combat.rescued = c.rescued;
  s.combat.bet = c.bet;
  s.combat.legacy = c.legacy;
  prepare(s, s.combat, c);
  if (
    c.nextPeek ||
    (!c.old && has(s, "deck") && s.combat.turn === 4) ||
    (c.read && s.combat.turn === 2)
  )
    s.combat.peek = rank(s.combat.deck.at(-1)!);
  focusHand(s);
}
/** Advance exactly once after a noncombat reward or a defeated monster. */
export function advance(s: GameState) {
  const boss = s.combat?.id === floors[s.floor - 1].chief;
  delete s.combat;
  delete s.found;
  s.stock = [];
  s.message = [];
  if (boss) {
    if (s.floor === 5) endless(s);
    else enterHall(s, s.floor + (quick(s) ? 2 : 1));
    return;
  }
  s.step++;
  if (s.step > steps(s)) {
    if (s.floor >= 4) show(s, "pit", 5);
    else encounter(s, floors[s.floor - 1].chief);
    return;
  }
  s.paths = routes(s);
  show(s, "paths");
}
/** Grant gold and track lifetime earnings separately from available funds. */
export function earn(s: GameState, gold: number) {
  s.gold += gold;
  s.earned += gold;
}
/** Resolve the locked action once and expose a receipt before advancing. */
export function finish(s: GameState, attack: boolean, rest = 0) {
  const c = s.combat!;
  s.rounds++;
  s.message = resolve(s, c, attack, rest);
  const result = c.receipt!,
    h = hand(c);
  s.stats.best = Math.max(s.stats.best, result.dealt);
  s.stats.busts += Number(!h.valid);
  s.stats.naturals += Number(h.combo === "Blackjack");
  s.stats.combos += Number(!!h.combo);
  s.stats.ripostes += Number(!attack && result.base > 0);
  if (!c.old && s.floor === 1 && h.combo === "Blackjack") {
    earn(s, 5);
    result.tags.push("Natural +5C");
  }
  if (
    !c.old &&
    has(s, "diamond") &&
    c.playerAttack &&
    result.base &&
    result.dealt > 0
  ) {
    const chips = 2 * suit(c, 1);
    earn(s, chips);
    if (chips) result.tags.push("Tooth +" + chips + "C");
  }
  if (c.bet === "open") {
    const stake = c.stake ?? 10,
      win = payout(hand(c).total, c.final!, c.phase === 1, stake, c.prize);
    if (win > stake) s.stats.wins++;
    else if (win < stake || !win) s.stats.losses++;
    earn(s, win);
    c.bet = "closed";
    s.message[0] += " C" + (win - stake >= 0 ? "+" : "") + (win - stake);
  }
  if (!s.hp) {
    show(s, "end");
    return;
  }
  if (c.hp) {
    show(s, "round");
    return;
  }
  s.kills++;
  const boss = c.id === floors[s.floor - 1].chief;
  if (boss) s.stats.chiefs++;
  let gold = boss
    ? 30 * s.floor
    : Math.round(10 * monsters[c.id].difficulty * floors[s.floor - 1].rate);
  const legal = hand(c).valid;
  if (c.old && has(s, "diamond") && legal) gold += 3 * suit(c, 1);
  if (c.elite) {
    gold = Math.round(gold * (c.elite === "Wealthy" ? 2 : 1.5));
    enqueue(s);
  }
  if (!boss && has(s, "shoe")) gold += 10;
  if (
    s.contract !== "Purist" &&
    ((boss && (s.floor < floors.length || s.cycle)) ||
      (!boss && !s.normalWin && !quick(s)))
  )
    s.offers = offer(s);
  if (!boss) s.normalWin = true;
  s.gold += c.stolen ?? 0;
  earn(s, gold);
  const restored = heal(
    s,
    boss
      ? maxHP
      : 12 + (legal && has(s, "heart") ? (c.old ? 3 : 4) * suit(c, 0) : 0),
  );
  s.message.push("Victory! +" + gold + " C   +" + restored + " HP");
  if (c.stolen) s.message.push("Reclaimed " + c.stolen + " C");
  s.won = !s.cycle && boss && s.floor === floors.length;
  show(s, s.won ? "end" : "result");
}
