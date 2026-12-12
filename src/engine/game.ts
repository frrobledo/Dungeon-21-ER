import { rescue } from "./relics";
import { floors } from "../content/floors";
import { catalog } from "../content/items";
import { roll } from "./random";
import { events } from "../content/events";
import { hit, use, needsCard, drawEnemy } from "./combat";
import { hand } from "./poker";
import { raise } from "./wager";
import { advance, encounter, finish, focusHand, nextRound } from "./dungeon";
import { buy, chest, choose, shop, trade, reward } from "./economy";
import { show, type GameState } from "./state";
export type GameAction =
  { type: "select"; index: number } | { type: "move"; delta: number };
/** Return the number of game options, excluding the host pause shortcut. */
export function count(s: GameState) {
  switch (s.screen) {
    case "reward":
      return s.offers.length;
    case "sell":
      return s.bag.length + 1;
    case "exchange":
      return s.relics.length + 1;
    case "paths":
      return 3;
    case "fight":
      return 5;
    case "shop":
      return s.stock.length + 2;
    case "bag":
    case "replace":
      return s.bag.length + 1;
    case "event":
      return events[s.event].choices.length;
    case "end":
      return 0;
    default:
      return 1;
  }
}
/** Consume all routes together so neither reloading nor a back gesture can reroll. */
function enter(s: GameState, index: number) {
  const path = s.paths[index];
  s.paths = [];
  switch (path.kind) {
    case "Combat":
      encounter(s, path.id);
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
      if (s.visited.length >= floors[s.floor - 1].stories.length)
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
    case "sell":
    case "exchange":
      trade(s, i);
      return;
    case "intro":
      show(s, "paths");
      return;
    case "reward":
      s.relics.push(s.offers[i]);
      s.offers = [];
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
      if (i < s.bag.length) s.bag[i] = s.loot!;
      else s.message = ["Left the item behind"];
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
      show(s, "fight", 3);
      return;
    }
    if (!use(s, c, i)) return;
  } else if (i === 4) {
    raise(s);
    return;
  } else if (i === 3) {
    show(s, "bag");
    return;
  } else if (i === 0) {
    if (hand(c).total >= 21) return;
    hit(c);
  } else {
    c.playerAttack = i === 1;
    drawEnemy(c);
    show(s, "reveal");
    return;
  }
  rescue(s, c);
  if (hand(c).total > 21) show(s, "reveal");
  else focusHand(s);
}
