import { pending } from "./chains";
import { has, rescue } from "./relics";
import { floors } from "../content/floors";
import { catalog } from "../content/items";
import { roll } from "./random";
import { events } from "../content/events";
import { hit, use, needsCard, drawEnemy } from "./combat";
import { hand } from "./poker";
import { prepareChief } from "./services";
import { betReason, raise } from "./wager";
import { advance, encounter, finish, focusHand, nextRound } from "./dungeon";
import { buy, chest, choose, shop, trade, reward } from "./economy";
import { show, type GameState } from "./state";
export type GameAction =
  { type: "select"; index: number } | { type: "move"; delta: number };
import { count, fightActions } from "./actions";
export { count };
/** Consume all routes together so neither reloading nor a back gesture can reroll. */
function enter(s: GameState, index: number) {
  const path = s.paths[index];
  s.paths = [];
  switch (path.kind) {
    case "Combat":
      encounter(s, path.id, path.elite);
      break;
    case "Chest":
      chest(s);
      break;
    case "Shop":
      shop(s);
      break;
    case "Event":
      s.event = path.id;
      s.visited.push(path.id);
      if (
        floors[s.floor - 1].stories.every(
          (id) =>
            s.visited.includes(id) ||
            (s.contract === "Purist" && [9, 22, 23].includes(id)),
        )
      )
        s.visited = [];
      show(s, "event");
  }
}
/** Apply a selection to a mutable run. Only the simulator supplies a rest bonus. */
export function act(s: GameState, action: GameAction, rest = 0) {
  const n = count(s);
  if (!n) return;
  if (action.type === "move") {
    s.cursor = (s.cursor + action.delta + n) % n;
    return;
  }
  const i = action.index;
  if (!Number.isInteger(i) || i < 0 || i >= n) return;
  switch (s.screen) {
    case "retire":
      if (i === 1) {
        s.retired = true;
        show(s, "end");
        return;
      }
      if (s.offers.length) show(s, "reward");
      else advance(s);
      return;
    case "swap":
      if (i < s.relics.length) s.relics[i] = s.candidate!;
      delete s.candidate;
      s.offers = [];
      advance(s);
      return;
    case "pit":
      prepareChief(s, i);
      return;
    case "bet": {
      const c = s.combat!;
      if (i === 2) {
        show(s, "fight", fightActions.indexOf("Bet"));
        return;
      }
      if (!raise(s, i === 1)) return;
      if (i === 0) {
        focusHand(s);
        return;
      }
      hit(c);
      rescue(s, c);
      c.playerAttack = hand(c).valid;
      show(s, "reveal");
      return;
    }
    case "sell":
    case "exchange":
      trade(s, i);
      return;
    case "intro":
      show(s, s.opening ? "reward" : "paths");
      return;
    case "reward":
      if (s.relics.length >= 5) {
        s.candidate = s.offers[i];
        show(s, "swap");
        return;
      }
      s.relics.push(s.offers[i]);
      s.offers = [];
      if (s.opening) {
        delete s.opening;
        show(s, "paths");
        return;
      }
      advance(s);
      return;
    case "ambush":
    case "encounter":
      focusHand(s);
      return;
    case "reveal": {
      const enemy = s.combat!;
      if (needsCard(enemy)) drawEnemy(enemy);
      else finish(s, !!enemy.playerAttack, rest);
      return;
    }
    case "paths":
      enter(s, i);
      return;
    case "event":
      choose(s, events[s.event].choices[i]);
      return;
    case "shop":
      if (i === n - 1) advance(s);
      else buy(s, i);
      return;
    case "replace":
      if (s.purchase !== undefined) {
        const order = s.purchase;
        delete s.purchase;
        delete s.loot;
        show(s, "shop", order);
        if (i < s.bag.length) buy(s, order, i);
        return;
      }
      if (i < s.bag.length) s.bag[i] = s.loot!;
      else {
        delete s.found;
        s.message = ["Left the item behind"];
      }
      delete s.loot;
      show(s, "result");
      return;
    case "result":
      if (s.bonusLoot) {
        delete s.bonusLoot;
        s.message = ["Back room payout"];
        reward(s, catalog[roll(s, catalog.length)]);
        return;
      }
      if (pending(s)) return;
      if (s.cycle && s.combat?.id === floors[s.floor - 1].chief) {
        show(s, "retire");
        return;
      }
      if (s.offers.length) {
        show(s, "reward");
        return;
      }
      advance(s);
      return;
    case "round":
      nextRound(s);
      return;
  }
  const c = s.combat!;
  if (s.screen === "bag") {
    if (i === s.bag.length) {
      show(s, "fight", fightActions.indexOf("Bag"));
      return;
    }
    if (!use(s, c, i)) return;
  } else if (fightActions[i] === "Bet") {
    if (!betReason(s, c) || !betReason(s, c, true)) show(s, "bet");
    return;
  } else if (fightActions[i] === "Bag") {
    if (s.bag.length) show(s, "bag");
    return;
  } else if (fightActions[i] === "Hit") {
    if (hand(c).total >= 21) return;
    hit(c);
  } else {
    c.playerAttack = fightActions[i] === "Atk";
    show(s, "reveal");
    return;
  }
  rescue(s, c);
  if (
    hand(c).total > 21 &&
    s.screen === "fight" &&
    i === 0 &&
    !c.cheated &&
    has(s, "cheat")
  ) {
    c.hand.pop();
    c.cheatNow = c.cheated = true;
    c.playerAttack = false;
    show(s, "reveal");
  } else if (hand(c).total > 21) show(s, "reveal");
  else focusHand(s);
}
